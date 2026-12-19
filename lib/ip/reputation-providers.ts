import {
	normalizeAbuseIpdb,
	normalizeGreynoise,
	normalizeIp2Location,
} from "./scoring";
import type {
	AbuseIpdbSummary,
	GreyNoiseSummary,
	Ip2LocationSummary,
} from "./types";

async function providerJson<T>(
	url: string,
	headers: Record<string, string>,
	timeoutMs = 5_500,
): Promise<{ status: number; data: T | null }> {
	const response = await fetch(url, {
		headers: { Accept: "application/json", ...headers },
		cache: "no-store",
		signal: AbortSignal.timeout(timeoutMs),
	});
	const text = await response.text();
	if (text.length > 300_000) throw new Error("响应过大");
	let data: T | null = null;
	if (text) {
		try {
			data = JSON.parse(text) as T;
		} catch {
			if (response.ok) throw new Error("返回了无效 JSON");
		}
	}
	if (!response.ok) throw new Error(`HTTP ${response.status}`);
	return { status: response.status, data };
}

export async function lookupAbuseIpdb(
	ip: string,
	apiKey: string,
): Promise<AbuseIpdbSummary | null> {
	const url = new URL("https://api.abuseipdb.com/api/v2/check");
	url.searchParams.set("ipAddress", ip);
	url.searchParams.set("maxAgeInDays", "90");
	const { data } = await providerJson<Parameters<typeof normalizeAbuseIpdb>[0]>(
		url.toString(),
		{ Key: apiKey },
	);
	return data ? normalizeAbuseIpdb(data) : null;
}

export async function lookupGreynoise(
	ip: string,
	apiKey: string,
): Promise<GreyNoiseSummary | null> {
	try {
		const { data } = await providerJson<Parameters<typeof normalizeGreynoise>[0]>(
			`https://api.greynoise.io/v3/community/${encodeURIComponent(ip)}`,
			{ key: apiKey },
		);
		return data ? normalizeGreynoise(data) : null;
	} catch (error) {
		if (error instanceof Error && error.message === "HTTP 404") {
			return { noise: false, riot: false };
		}
		throw error;
	}
}

export async function lookupIp2Location(
	ip: string,
	apiKey: string,
): Promise<Ip2LocationSummary | null> {
	const url = new URL("https://api.ip2location.io/");
	url.searchParams.set("key", apiKey);
	url.searchParams.set("ip", ip);
	const { data } = await providerJson<Parameters<typeof normalizeIp2Location>[0]>(
		url.toString(),
		{},
	);
	return data ? normalizeIp2Location(data) : null;
}
