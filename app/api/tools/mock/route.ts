import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { writeKvJson } from "@/lib/server/kv-cache";
import { getRuntimeKv } from "@/lib/server/runtime-bindings";

export const dynamic = "force-dynamic";

const SLUG_ALPHABET =
	"abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ALLOWED_TTL = new Set([3_600, 86_400, 604_800]);
const MAX_DATA_BYTES = 32 * 1024;

function json(body: unknown, status = 200) {
	return NextResponse.json(body, {
		status,
		headers: { "Cache-Control": "no-store" },
	});
}

function makeSlug() {
	const bytes = crypto.getRandomValues(new Uint8Array(8));
	return Array.from(bytes, (byte) => SLUG_ALPHABET[byte % SLUG_ALPHABET.length]).join(
		"",
	);
}

export async function POST(request: NextRequest) {
	const kv = getRuntimeKv();
	if (!kv) return json({ error: "当前环境未配置 KV" }, 503);
	try {
		const text = await request.text();
		if (text.length > MAX_DATA_BYTES * 2) return json({ error: "请求内容过大" }, 413);
		const body = JSON.parse(text) as {
			data?: unknown;
			ttlSeconds?: number;
		};
		const ttlSeconds = Number(body.ttlSeconds);
		if (!ALLOWED_TTL.has(ttlSeconds)) {
			return json({ error: "过期时间只能是 1 小时、1 天或 7 天" }, 400);
		}
		const serialized = JSON.stringify(body.data);
		if (!serialized || new TextEncoder().encode(serialized).byteLength > MAX_DATA_BYTES) {
			return json({ error: "JSON 数据不能超过 32KB" }, 400);
		}
		const now = Date.now();
		let slug = "";
		for (let attempt = 0; attempt < 8; attempt += 1) {
			const candidate = makeSlug();
			if (!(await kv.get(`tool:mock:v1:${candidate}`, "json"))) {
				slug = candidate;
				break;
			}
		}
		if (!slug) return json({ error: "接口地址生成失败，请重试" }, 500);
		const payload = {
			data: body.data,
			createdAt: now,
			expiresAt: now + ttlSeconds * 1000,
		};
		await writeKvJson(`tool:mock:v1:${slug}`, payload, ttlSeconds);
		return json(
			{
				ok: true,
				slug,
				path: `/api/mock/${slug}/`,
				expiresAt: payload.expiresAt,
			},
			201,
		);
	} catch (error) {
		return json(
			{ error: error instanceof Error ? error.message : "发布失败" },
			400,
		);
	}
}
