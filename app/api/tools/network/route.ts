import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
	fetchPublicResource,
	normalizeHttpUrl,
} from "@/lib/server/fetch-utils";
import { readKvJson, writeKvJson } from "@/lib/server/kv-cache";

export const dynamic = "force-dynamic";

const DNS_TYPES = new Set(["A", "AAAA", "CNAME", "MX", "NS", "TXT", "SOA"]);
const MAX_HEADER_VALUE = 600;

function json(body: unknown, status = 200) {
	return NextResponse.json(body, {
		status,
		headers: { "Cache-Control": "no-store" },
	});
}

function normalizeDomain(raw: string) {
	const value = raw.trim().toLowerCase().replace(/\.$/, "");
	if (!value || value.length > 253) throw new Error("域名格式不正确");
	if (
		!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(
			value,
		)
	) {
		throw new Error("请输入合法域名，例如 example.com");
	}
	return value;
}

async function queryDns(name: string, type: string) {
	const url = new URL("https://cloudflare-dns.com/dns-query");
	url.searchParams.set("name", name);
	url.searchParams.set("type", type);
	const response = await fetch(url, {
		headers: { Accept: "application/dns-json" },
		cache: "no-store",
		signal: AbortSignal.timeout(6_000),
	});
	if (!response.ok) throw new Error(`DNS 查询失败 (HTTP ${response.status})`);
	const data = (await response.json()) as {
		Status?: number;
		Answer?: Array<{ name?: string; type?: number; TTL?: number; data?: string }>;
	};
	return {
		status: data.Status ?? 0,
		answers: (data.Answer ?? []).slice(0, 30).map((answer) => ({
			name: answer.name || name,
			type: answer.type,
			ttl: answer.TTL,
			data: answer.data || "",
		})),
	};
}

async function inspectHeaders(rawUrl: string) {
	const url = normalizeHttpUrl(rawUrl);
	let response = await fetchPublicResource(url, {
		method: "HEAD",
		timeoutMs: 8_000,
		headers: { "User-Agent": "GoNav-Network-Inspector/1.0" },
	});
	if (response.status === 405 || response.status === 501) {
		response = await fetchPublicResource(url, {
			method: "GET",
			timeoutMs: 8_000,
			headers: {
				"User-Agent": "GoNav-Network-Inspector/1.0",
				Range: "bytes=0-0",
			},
		});
		await response.body?.cancel();
	}
	const headers: Record<string, string> = {};
	for (const [name, value] of response.headers.entries()) {
		if (["set-cookie", "authorization", "proxy-authenticate"].includes(name)) {
			continue;
		}
		headers[name] = value.slice(0, MAX_HEADER_VALUE);
	}
	return {
		requestedUrl: url.href,
		finalUrl: response.url || url.href,
		status: response.status,
		statusText: response.statusText,
		headers,
	};
}

export async function GET(request: NextRequest) {
	const action = request.nextUrl.searchParams.get("action");
	try {
		if (action === "dns") {
			const name = normalizeDomain(
				request.nextUrl.searchParams.get("name") || "",
			);
			const type = (
				request.nextUrl.searchParams.get("type") || "A"
			).toUpperCase();
			if (!DNS_TYPES.has(type)) return json({ error: "不支持的 DNS 类型" }, 400);
			const cacheKey = `cache:network:dns:v1:${type}:${name}`;
			const cached = await readKvJson<Awaited<ReturnType<typeof queryDns>>>(
				cacheKey,
			);
			if (cached) return json({ ...cached, cached: true });
			const result = await queryDns(name, type);
			await writeKvJson(cacheKey, result, 60);
			return json({ ...result, cached: false });
		}
		if (action === "headers") {
			return json(
				await inspectHeaders(request.nextUrl.searchParams.get("url") || ""),
			);
		}
		return json({ error: "未知操作" }, 400);
	} catch (error) {
		return json(
			{ error: error instanceof Error ? error.message : "网络诊断失败" },
			400,
		);
	}
}
