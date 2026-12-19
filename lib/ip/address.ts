import type { IpClassification, IpScope, IpVersion } from "./types";

const V4_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function parseIpv4(value: string): number[] | null {
	const match = V4_RE.exec(value);
	if (!match) return null;
	const parts = match.slice(1).map(Number);
	return parts.every((part) => Number.isInteger(part) && part >= 0 && part <= 255)
		? parts
		: null;
}

function classifyIpv4(parts: number[]): IpScope {
	const [a, b, c] = parts;
	if (a === 0) return "reserved";
	if (a === 10) return "private";
	if (a === 100 && b >= 64 && b <= 127) return "private";
	if (a === 127) return "loopback";
	if (a === 169 && b === 254) return "link-local";
	if (a === 172 && b >= 16 && b <= 31) return "private";
	if (a === 192 && b === 168) return "private";
	if (
		(a === 192 && b === 0 && c === 0) ||
		(a === 192 && b === 0 && c === 2) ||
		(a === 198 && b === 51 && c === 100) ||
		(a === 203 && b === 0 && c === 113)
	) {
		return "documentation";
	}
	if (a === 198 && (b === 18 || b === 19)) return "reserved";
	if (a >= 224 && a <= 239) return "multicast";
	if (a >= 240) return "reserved";
	return "public";
}

const SCOPE_LABEL: Record<IpScope, string> = {
	public: "公网地址",
	private: "私网地址",
	loopback: "本机回环地址",
	"link-local": "链路本地地址",
	reserved: "保留地址",
	documentation: "文档示例地址",
	multicast: "组播地址",
};

function makeClassification(
	ip: string,
	version: IpVersion,
	scope: IpScope,
): IpClassification {
	return {
		ip,
		version,
		scope,
		isPublic: scope === "public",
		isBogon: scope !== "public",
		label: SCOPE_LABEL[scope],
	};
}

/**
 * 规范化 IPv4/IPv6。非法输入返回 null。
 * 支持 [IPv6] 形式；IPv4 带端口时会去掉端口。
 */
export function normalizeIp(raw: string): string | null {
	let value = raw.trim();
	if (!value) return null;

	if (value.startsWith("[")) {
		const end = value.indexOf("]");
		if (end <= 1) return null;
		value = value.slice(1, end);
	}

	const v4WithPort = /^((?:\d{1,3}\.){3}\d{1,3}):\d{1,5}$/.exec(value);
	if (v4WithPort) value = v4WithPort[1];

	const ipv4 = parseIpv4(value);
	if (ipv4) return ipv4.join(".");

	if (
		!value.includes(":") ||
		/[^0-9a-f:.]/i.test(value) ||
		value.split("::").length > 2
	) {
		return null;
	}

	try {
		const hostname = new URL(`http://[${value}]/`).hostname;
		if (!hostname.startsWith("[") || !hostname.endsWith("]")) return null;
		return hostname.slice(1, -1).toLowerCase();
	} catch {
		return null;
	}
}

export function classifyIp(raw: string): IpClassification | null {
	const ip = normalizeIp(raw);
	if (!ip) return null;

	const ipv4 = parseIpv4(ip);
	if (ipv4) return makeClassification(ip, 4, classifyIpv4(ipv4));

	const mappedV4 = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(ip);
	if (mappedV4) {
		const parts = parseIpv4(mappedV4[1]);
		if (parts) return makeClassification(ip, 6, classifyIpv4(parts));
	}

	if (ip === "::") return makeClassification(ip, 6, "reserved");
	if (ip === "::1") return makeClassification(ip, 6, "loopback");
	if (/^fe[89ab]/i.test(ip)) return makeClassification(ip, 6, "link-local");
	if (/^f[cd]/i.test(ip)) return makeClassification(ip, 6, "private");
	if (/^ff/i.test(ip)) return makeClassification(ip, 6, "multicast");
	if (/^2001:db8(?::|$)/i.test(ip)) {
		return makeClassification(ip, 6, "documentation");
	}
	return makeClassification(ip, 6, "public");
}

export function isSameIp(left?: string | null, right?: string | null) {
	const a = left ? normalizeIp(left) : null;
	const b = right ? normalizeIp(right) : null;
	return Boolean(a && b && a === b);
}

export function readClientIp(headers: Headers): string | null {
	const candidates = [
		headers.get("cf-connecting-ip"),
		headers.get("x-real-ip"),
		headers.get("x-forwarded-for")?.split(",")[0],
	];
	for (const candidate of candidates) {
		if (!candidate) continue;
		const classification = classifyIp(candidate.trim());
		if (classification?.isPublic) return classification.ip;
	}
	return null;
}
