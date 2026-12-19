import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { readClientIp } from "@/lib/ip/address";
import { lookupIpwho } from "@/lib/ip/providers";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
	const ip = readClientIp(request.headers);
	if (!ip) {
		return NextResponse.json(
			{
				available: false,
				reason: "当前请求没有可用的公网访客地址（本地开发环境通常会出现此情况）",
			},
			{ headers: { "Cache-Control": "private, no-store" } },
		);
	}

	const geo = await lookupIpwho(ip).catch(() => undefined);
	return NextResponse.json(
		{
			available: true,
			ip,
			geo,
			source: "站点边缘",
		},
		{ headers: { "Cache-Control": "private, no-store" } },
	);
}
