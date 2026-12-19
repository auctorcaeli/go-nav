import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { classifyIp } from "@/lib/ip/address";
import { lookupIpDetails } from "@/lib/ip/providers";
import { summarizeIpQuality } from "@/lib/ip/scoring";

export const dynamic = "force-dynamic";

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

	try {
		const lookup = await lookupIpDetails(classification.ip);
		if (
			classification.isPublic &&
			!lookup.ipwho &&
			!lookup.geojs &&
			!lookup.rdap
		) {
			return NextResponse.json(
				{ error: "IP 数据源暂时不可用，请稍后重试" },
				{ status: 502, headers: { "Cache-Control": "no-store" } },
			);
		}
		return NextResponse.json(
			{ lookup, quality: summarizeIpQuality(lookup) },
			{
				headers: {
					"Cache-Control": classification.isPublic
						? "public, s-maxage=3600, stale-while-revalidate=86400"
						: "no-store",
				},
			},
		);
	} catch {
		return NextResponse.json(
			{ error: "IP 查询暂时失败，请稍后重试" },
			{ status: 502, headers: { "Cache-Control": "no-store" } },
		);
	}
}
