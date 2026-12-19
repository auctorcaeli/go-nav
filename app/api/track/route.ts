import { NextResponse } from "next/server";
import { getRuntimeDb } from "@/lib/server/runtime-bindings";

export const dynamic = "force-dynamic";

const ALLOWED_KINDS = new Set(["site", "ai", "command"]);
const MAX_BODY = 4_096;

function cleanText(value: unknown, max: number) {
	return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function cleanUrl(value: unknown) {
	const text = cleanText(value, 600);
	if (!text) return "";
	try {
		const url = new URL(text);
		return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
	} catch {
		return "";
	}
}

function referrerHost(req: Request) {
	const referer = req.headers.get("referer");
	if (!referer) return "";
	try {
		return new URL(referer).hostname.slice(0, 120);
	} catch {
		return "";
	}
}

export async function POST(req: Request) {
	try {
		const text = await req.text();
		if (text.length > MAX_BODY) {
			return NextResponse.json({ error: "内容过大" }, { status: 413 });
		}
		const body = JSON.parse(text) as Record<string, unknown>;
		const path = cleanText(body.path, 300) || "/";
		if (!path.startsWith("/")) {
			return NextResponse.json({ error: "路径无效" }, { status: 400 });
		}
		const rawKind = cleanText(body.kind, 20);
		const kind = ALLOWED_KINDS.has(rawKind) ? rawKind : "site";
		const title = cleanText(body.title, 160);
		const url = cleanUrl(body.url);
		const siteId = cleanText(body.siteId, 100);
		const categoryId = cleanText(body.categoryId, 100);
		const db = getRuntimeDb();

		if (db) {
			await db
				.prepare(
					`INSERT INTO click_logs
						(kind, path, title, url, site_id, category_id, referrer_host, country, created_at)
					 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
				)
				.bind(
					kind,
					path,
					title || null,
					url || null,
					siteId || null,
					categoryId || null,
					referrerHost(req) || null,
					cleanText(req.headers.get("cf-ipcountry"), 8) || null,
					Date.now(),
				)
				.run();
		}
		return new Response(null, {
			status: 204,
			headers: { "Cache-Control": "no-store" },
		});
	} catch {
		return NextResponse.json({ error: "记录失败" }, { status: 400 });
	}
}
