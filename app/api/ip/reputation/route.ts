import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { classifyIp } from "@/lib/ip/address";
import { lookupIpDetails } from "@/lib/ip/providers";
import {
	lookupAbuseIpdb,
	lookupGreynoise,
	lookupIp2Location,
} from "@/lib/ip/reputation-providers";
import { buildReputation } from "@/lib/ip/scoring";
import type { ReputationProviderResults } from "@/lib/ip/types";
import { readKvJson, writeKvJson } from "@/lib/server/kv-cache";

export const dynamic = "force-dynamic";

function failureMessage(error: unknown) {
	if (error instanceof Error) {
		if (error.name === "TimeoutError" || error.name === "AbortError") {
			return "请求超时";
		}
		if (/HTTP \d+/.test(error.message)) return `上游返回 ${error.message}`;
	}
	return "请求失败";
}

export async function GET(request: NextRequest) {
	const rawIp = request.nextUrl.searchParams.get("ip")?.trim() ?? "";
	if (!rawIp || rawIp.length > 80) {
		return NextResponse.json(
			{ error: "请输入合法的 IP 地址" },
			{ status: 400, headers: { "Cache-Control": "no-store" } },
		);
	}
	const classification = classifyIp(rawIp);
	if (!classification) {
		return NextResponse.json(
			{ error: "IP 地址格式不正确，支持 IPv4 与 IPv6" },
			{ status: 400, headers: { "Cache-Control": "no-store" } },
		);
	}
	const cacheKey = `cache:ip:reputation:v1:${classification.ip}`;

	try {
		const cached = await readKvJson<{
			lookup: Awaited<ReturnType<typeof lookupIpDetails>>;
			reputation: ReturnType<typeof buildReputation>;
		}>(cacheKey);
		if (cached?.lookup?.ip === classification.ip) {
			return NextResponse.json(cached, {
				headers: {
					"Cache-Control": classification.isPublic
						? "public, s-maxage=600, stale-while-revalidate=3600"
						: "no-store",
				},
			});
		}
		const lookup = await lookupIpDetails(classification.ip);
		if (
			classification.isPublic &&
			!lookup.ipwho &&
			!lookup.geojs &&
			!lookup.rdap
		) {
			return NextResponse.json(
				{ error: "公开归属数据不可用，无法生成近似判断" },
				{ status: 502, headers: { "Cache-Control": "no-store" } },
			);
		}

		const providers: ReputationProviderResults = {};
		const providerErrors: Record<string, string> = {};
		const abuseKey = process.env.ABUSEIPDB_API_KEY?.trim();
		const greynoiseKey = process.env.GREYNOISE_API_KEY?.trim();
		const ip2locationKey = process.env.IP2LOCATION_API_KEY?.trim();

		const tasks: Promise<void>[] = [];
		if (classification.isPublic && abuseKey) {
			tasks.push(
				lookupAbuseIpdb(classification.ip, abuseKey)
					.then((result) => {
						if (result) providers.abuseipdb = result;
					})
					.catch((error) => {
						providerErrors.abuseipdb = failureMessage(error);
					}),
			);
		}
		if (classification.isPublic && greynoiseKey) {
			tasks.push(
				lookupGreynoise(classification.ip, greynoiseKey)
					.then((result) => {
						if (result) providers.greynoise = result;
					})
					.catch((error) => {
						providerErrors.greynoise = failureMessage(error);
					}),
			);
		}
		if (classification.isPublic && ip2locationKey) {
			tasks.push(
				lookupIp2Location(classification.ip, ip2locationKey)
					.then((result) => {
						if (result) providers.ip2location = result;
					})
					.catch((error) => {
						providerErrors.ip2location = failureMessage(error);
					}),
			);
		}
		await Promise.all(tasks);

		const reputation = buildReputation(
			lookup,
			providers,
			providerErrors as Record<
				"abuseipdb" | "greynoise" | "ip2location",
				string
			>,
		);
		const payload = { lookup, reputation };
		if (classification.isPublic) {
			await writeKvJson(cacheKey, payload, 600);
		}
		return NextResponse.json(
			payload,
			{
				headers: {
					"Cache-Control": classification.isPublic
						? "public, s-maxage=600, stale-while-revalidate=3600"
						: "no-store",
				},
			},
		);
	} catch {
		return NextResponse.json(
			{ error: "IP 风险近似查询暂时失败，请稍后重试" },
			{ status: 502, headers: { "Cache-Control": "no-store" } },
		);
	}
}
