import { classifyIp, isSameIp, normalizeIp } from "./address";
import type {
	IpGeoSource,
	IpLookupDetails,
	RdapEntity,
	RdapEvent,
	RdapInfo,
} from "./types";

const MAX_RESPONSE_BYTES = 320_000;
const DEFAULT_TIMEOUT_MS = 5_500;

async function readJson<T>(
	url: string,
	options: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
	const { timeoutMs = DEFAULT_TIMEOUT_MS, headers, ...init } = options;
	const response = await fetch(url, {
		...init,
		headers: {
			Accept: "application/json",
			"User-Agent": "GoNav-IP-Diagnostics/1.0",
			...(headers ?? {}),
		},
		redirect: "follow",
		cache: "no-store",
		signal: AbortSignal.timeout(timeoutMs),
	});
	if (!response.ok) throw new Error(`HTTP ${response.status}`);
	const declaredLength = Number(response.headers.get("content-length"));
	if (declaredLength > MAX_RESPONSE_BYTES) throw new Error("响应过大");
	const text = await response.text();
	if (text.length > MAX_RESPONSE_BYTES) throw new Error("响应过大");
	try {
		return JSON.parse(text) as T;
	} catch {
		throw new Error("返回了无效 JSON");
	}
}

function text(value: unknown, max = 160): string | undefined {
	if (typeof value !== "string") return undefined;
	const result = value.trim().slice(0, max);
	return result || undefined;
}

function finite(value: unknown, limit: number): number | undefined {
	const number = Number(value);
	return Number.isFinite(number) && Math.abs(number) <= limit ? number : undefined;
}

export async function lookupIpwho(ip: string): Promise<IpGeoSource> {
	const data = await readJson<{
		success?: boolean;
		ip?: string;
		country?: string;
		country_code?: string;
		region?: string;
		city?: string;
		latitude?: number;
		longitude?: number;
		timezone?: { id?: string } | string;
		connection?: {
			asn?: number;
			isp?: string;
			org?: string;
			domain?: string;
		};
	}>(
		`https://ipwho.is/${encodeURIComponent(ip)}`,
		{ headers: { Accept: "application/json" } },
	);
	if (data.success === false || !isSameIp(data.ip, ip)) {
		throw new Error("返回地址不匹配");
	}
	const timezone =
		typeof data.timezone === "string" ? data.timezone : text(data.timezone?.id);
	return {
		provider: "ipwho",
		ip,
		country: text(data.country),
		countryCode: text(data.country_code, 2)?.toUpperCase(),
		region: text(data.region),
		city: text(data.city),
		latitude: finite(data.latitude, 90),
		longitude: finite(data.longitude, 180),
		timezone,
		asn: finite(data.connection?.asn, 4_294_967_295),
		isp: text(data.connection?.isp),
		org: text(data.connection?.org),
		domain: text(data.connection?.domain),
	};
}

export async function lookupGeojs(ip: string): Promise<IpGeoSource> {
	const data = await readJson<{
		ip?: string;
		country?: string;
		country_code?: string;
		region?: string;
		city?: string;
		latitude?: string | number;
		longitude?: string | number;
		timezone?: string;
		asn?: number;
		organization?: string;
		organization_name?: string;
	}>(
		`https://get.geojs.io/v1/ip/geo/${encodeURIComponent(ip)}.json`,
	);
	if (!isSameIp(data.ip, ip)) throw new Error("返回地址不匹配");
	const organization = text(data.organization);
	return {
		provider: "geojs",
		ip,
		country: text(data.country),
		countryCode: text(data.country_code, 2)?.toUpperCase(),
		region: text(data.region),
		city: text(data.city),
		latitude: finite(data.latitude, 90),
		longitude: finite(data.longitude, 180),
		timezone: text(data.timezone),
		asn: finite(data.asn, 4_294_967_295),
		org: organization,
		isp: text(data.organization_name) ?? organization,
	};
}

function rdapEntityName(value: unknown): string | undefined {
	if (!Array.isArray(value)) return undefined;
	const fn = value.find(
		(item) => Array.isArray(item) && item[0] === "fn" && typeof item[3] === "string",
	);
	return fn ? text(fn[3], 160) : undefined;
}

interface RawRdap {
		handle?: string;
		name?: string;
		type?: string;
		startAddress?: string;
		endAddress?: string;
		country?: string;
		events?: { eventAction?: string; eventDate?: string }[];
		entities?: {
			handle?: string;
			roles?: string[];
			vcardArray?: unknown[];
		}[];
}

function normalizeRdap(data: RawRdap): RdapInfo {
	const events: RdapEvent[] = (data.events ?? [])
		.map((event) => ({
			action: text(event.eventAction, 60) ?? "",
			date: text(event.eventDate, 60) ?? "",
		}))
		.filter((event) => event.action && event.date)
		.slice(0, 8);
	const entities: RdapEntity[] = (data.entities ?? [])
		.map((entity) => ({
			handle: text(entity.handle, 100),
			name: rdapEntityName(entity.vcardArray),
			roles: Array.isArray(entity.roles)
				? entity.roles.filter((role): role is string => typeof role === "string")
				: [],
		}))
		.filter((entity) => entity.handle || entity.name)
		.slice(0, 8);
	return {
		handle: text(data.handle, 100),
		name: text(data.name, 160),
		type: text(data.type, 60),
		startAddress: text(data.startAddress, 80),
		endAddress: text(data.endAddress, 80),
		country: text(data.country, 2)?.toUpperCase(),
		events,
		entities,
	};
}

async function fetchRdapEndpoint(
	baseUrl: string,
	ip: string,
	timeoutMs: number,
): Promise<RdapInfo> {
	const data = await readJson<RawRdap>(
		`${baseUrl}${encodeURIComponent(ip)}`,
		{ timeoutMs },
	);
	const result = normalizeRdap(data);
	if (!result.handle && !result.name && result.events.length === 0) {
		throw new Error("RDAP 返回为空");
	}
	return result;
}

export async function lookupRdap(ip: string): Promise<RdapInfo> {
	try {
		return await fetchRdapEndpoint(
			"https://rdap.org/ip/",
			ip,
			5_000,
		);
	} catch (primaryError) {
		const fallbacks = [
			"https://rdap.arin.net/registry/ip/",
			"https://rdap.db.ripe.net/ip/",
			"https://rdap.apnic.net/ip/",
			"https://rdap.lacnic.net/rdap/ip/",
			"https://rdap.afrinic.net/rdap/ip/",
		];
		try {
			return await Promise.any(
				fallbacks.map((baseUrl) => fetchRdapEndpoint(baseUrl, ip, 4_500)),
			);
		} catch {
			throw primaryError;
		}
	}
}

function errorMessage(error: unknown): string {
	if (error instanceof Error) {
		if (error.name === "TimeoutError" || error.name === "AbortError") {
			return "请求超时";
		}
		if (/HTTP \d+/.test(error.message)) return `上游返回 ${error.message}`;
		return error.message.slice(0, 80) || "请求失败";
	}
	return "请求失败";
}

export async function lookupIpDetails(rawIp: string): Promise<IpLookupDetails> {
	const classification = classifyIp(rawIp);
	if (!classification) throw new Error("IP 地址格式不正确");
	const checkedAt = new Date().toISOString();
	if (!classification.isPublic) {
		return {
			ip: classification.ip,
			classification,
			errors: {},
			sourcesAgree: null,
			checkedAt,
		};
	}

	const [ipwhoResult, geojsResult, rdapResult] = await Promise.allSettled([
		lookupIpwho(classification.ip),
		lookupGeojs(classification.ip),
		lookupRdap(classification.ip),
	]);
	const ipwho =
		ipwhoResult.status === "fulfilled" ? ipwhoResult.value : undefined;
	const geojs =
		geojsResult.status === "fulfilled" ? geojsResult.value : undefined;
	const rdap = rdapResult.status === "fulfilled" ? rdapResult.value : undefined;
	const errors: IpLookupDetails["errors"] = {};
	if (ipwhoResult.status === "rejected") {
		errors.ipwho = errorMessage(ipwhoResult.reason);
	}
	if (geojsResult.status === "rejected") {
		errors.geojs = errorMessage(geojsResult.reason);
	}
	if (rdapResult.status === "rejected") {
		errors.rdap = errorMessage(rdapResult.reason);
	}
	const sourcesAgree =
		ipwho?.countryCode && geojs?.countryCode
			? ipwho.countryCode === geojs.countryCode
			: null;

	return {
		ip: classification.ip,
		classification,
		ipwho,
		geojs,
		rdap,
		errors,
		sourcesAgree,
		checkedAt,
	};
}

export function canonicalLookupIp(ip: string): string | null {
	return normalizeIp(ip);
}
