import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { readKvJson } from "@/lib/server/kv-cache";

export const dynamic = "force-dynamic";

const CORS_HEADERS = {
	"Access-Control-Allow-Origin": "*",
	"Access-Control-Allow-Methods": "GET, OPTIONS",
	"Access-Control-Allow-Headers": "Content-Type",
	"Cache-Control": "no-store",
};

export async function GET(
	_request: NextRequest,
	{ params }: { params: Promise<{ slug: string }> },
) {
	const { slug } = await params;
	if (!/^[a-zA-Z0-9]{8}$/.test(slug)) {
		return NextResponse.json(
			{ error: "接口地址格式不正确" },
			{ status: 400, headers: CORS_HEADERS },
		);
	}
	const payload = await readKvJson<{
		data: unknown;
		createdAt: number;
		expiresAt: number;
	}>(`tool:mock:v1:${slug}`);
	if (!payload) {
		return NextResponse.json(
			{ error: "接口不存在或已过期" },
			{ status: 404, headers: CORS_HEADERS },
		);
	}
	return NextResponse.json(payload.data, { headers: CORS_HEADERS });
}

export async function OPTIONS() {
	return new Response(null, { status: 204, headers: CORS_HEADERS });
}
