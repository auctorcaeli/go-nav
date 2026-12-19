import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { readKvJson, writeKvJson } from "@/lib/server/kv-cache";
import { getRuntimeKv } from "@/lib/server/runtime-bindings";

export const dynamic = "force-dynamic";

const ROOM_RE = /^[A-Z2-9]{6}$/;
const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const MAX_TEXT_BYTES = 24 * 1024;
const ROOM_TTL_SECONDS = 86_400;

interface SharedText {
	text: string;
	createdAt: number;
	updatedAt: number;
}

function json(body: unknown, status = 200) {
	return NextResponse.json(body, {
		status,
		headers: { "Cache-Control": "no-store" },
	});
}

function roomKey(room: string) {
	return `tool:text-share:v1:${room}`;
}

function makeRoom() {
	const bytes = crypto.getRandomValues(new Uint8Array(6));
	return Array.from(bytes, (byte) => ROOM_ALPHABET[byte % ROOM_ALPHABET.length]).join(
		"",
	);
}

function validateText(value: unknown) {
	if (typeof value !== "string") throw new Error("文本格式不正确");
	if (new TextEncoder().encode(value).byteLength > MAX_TEXT_BYTES) {
		throw new Error("共享文本不能超过 24KB");
	}
	return value;
}

export async function GET(request: NextRequest) {
	const kv = getRuntimeKv();
	if (!kv) return json({ error: "当前环境未配置 KV" }, 503);
	const room = (request.nextUrl.searchParams.get("room") || "")
		.trim()
		.toUpperCase();
	if (!ROOM_RE.test(room)) return json({ error: "房间号格式不正确" }, 400);
	const data = await readKvJson<SharedText>(roomKey(room));
	if (!data) return json({ error: "房间不存在或已过期" }, 404);
	return json({
		room,
		text: data.text,
		createdAt: data.createdAt,
		updatedAt: data.updatedAt,
		expiresIn: ROOM_TTL_SECONDS,
	});
}

export async function POST(request: NextRequest) {
	const kv = getRuntimeKv();
	if (!kv) return json({ error: "当前环境未配置 KV" }, 503);
	try {
		const text = await request.text();
		if (text.length > MAX_TEXT_BYTES * 2) return json({ error: "内容过大" }, 413);
		const body = JSON.parse(text) as {
			action?: string;
			room?: string;
			text?: string;
		};
		const sharedText = validateText(body.text);
		let room = (body.room || "").trim().toUpperCase();
		const now = Date.now();
		let createdAt = now;

		if (body.action === "create") {
			for (let attempt = 0; attempt < 8; attempt += 1) {
				const candidate = makeRoom();
				if (!(await kv.get(roomKey(candidate), "json"))) {
					room = candidate;
					break;
				}
			}
			if (!ROOM_RE.test(room)) return json({ error: "房间号生成失败，请重试" }, 500);
		} else if (body.action === "update") {
			if (!ROOM_RE.test(room)) return json({ error: "房间号格式不正确" }, 400);
			const existing = await readKvJson<SharedText>(roomKey(room));
			if (!existing) return json({ error: "房间不存在或已过期" }, 404);
			createdAt = existing.createdAt;
		} else {
			return json({ error: "未知操作" }, 400);
		}

		const payload: SharedText = {
			text: sharedText,
			createdAt,
			updatedAt: now,
		};
		await writeKvJson(roomKey(room), payload, ROOM_TTL_SECONDS);
		return json({
			ok: true,
			room,
			createdAt,
			updatedAt: now,
			expiresIn: ROOM_TTL_SECONDS,
		});
	} catch (error) {
		return json(
			{ error: error instanceof Error ? error.message : "保存失败" },
			400,
		);
	}
}
