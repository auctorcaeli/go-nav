import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/server/api-auth";
import { getRuntimeDb, getRuntimeKv } from "@/lib/server/runtime-bindings";

export const dynamic = "force-dynamic";

interface CountRow {
	count: number;
}
interface DailyRow {
	date: string;
	count: number;
}
interface TargetRow {
	label: string;
	url: string;
	kind: string;
	count: number;
}
interface PathRow {
	path: string;
	count: number;
}
interface RecentRow {
	id: number;
	kind: string;
	path: string;
	title: string | null;
	url: string | null;
	country: string | null;
	referrer_host: string | null;
	created_at: number;
}

function startOfUtcDay(date: Date) {
	return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

export async function GET() {
	if (!(await requireAdminAuth())) {
		return NextResponse.json({ error: "未登录" }, { status: 401 });
	}
	const db = getRuntimeDb();
	const kv = getRuntimeKv();
	const cacheKeys = kv
		? (await kv.list({ prefix: "cache:", limit: 100 }).catch(() => ({ keys: [] })))
				.keys
		: [];

	if (!db) {
		return NextResponse.json(
			{
				databaseConfigured: false,
				totalClicks: 0,
				todayClicks: 0,
				last7Days: [],
				topTargets: [],
				topPaths: [],
				recent: [],
				cacheConfigured: Boolean(kv),
				cacheEntries: cacheKeys.length,
				cacheSample: cacheKeys.slice(0, 8).map((item) => item.name),
			},
			{ headers: { "Cache-Control": "no-store" } },
		);
	}

	try {
		const now = new Date();
		const today = startOfUtcDay(now);
		const weekStart = today - 6 * 24 * 60 * 60 * 1000;
		const [
			total,
			todayCount,
			weekCount,
			daily,
			topTargets,
			topPaths,
			recent,
		] = await Promise.all([
			db
				.prepare("SELECT COUNT(*) AS count FROM click_logs")
				.first<CountRow>(),
			db
				.prepare(
					"SELECT COUNT(*) AS count FROM click_logs WHERE created_at >= ?",
				)
				.bind(today)
				.first<CountRow>(),
			db
				.prepare(
					"SELECT COUNT(*) AS count FROM click_logs WHERE created_at >= ?",
				)
				.bind(weekStart)
				.first<CountRow>(),
			db
				.prepare(
					`SELECT strftime('%Y-%m-%d', created_at / 1000, 'unixepoch') AS date,
					        COUNT(*) AS count
					   FROM click_logs
					  WHERE created_at >= ?
					  GROUP BY date
					  ORDER BY date ASC`,
				)
				.bind(weekStart)
				.all<DailyRow>(),
			db
				.prepare(
					`SELECT COALESCE(NULLIF(title, ''), url, '未命名') AS label,
					        COALESCE(url, '') AS url,
					        kind,
					        COUNT(*) AS count
					   FROM click_logs
					  WHERE url IS NOT NULL AND url != ''
					  GROUP BY kind, title, url
					  ORDER BY count DESC
					  LIMIT 10`,
				)
				.all<TargetRow>(),
			db
				.prepare(
					`SELECT path, COUNT(*) AS count
					   FROM click_logs
					  GROUP BY path
					  ORDER BY count DESC
					  LIMIT 10`,
				)
				.all<PathRow>(),
			db
				.prepare(
					`SELECT id, kind, path, title, url, country, referrer_host, created_at
					   FROM click_logs
					  ORDER BY id DESC
					  LIMIT 20`,
				)
				.all<RecentRow>(),
		]);

		const byDate = new Map(
			(daily.results ?? []).map((row) => [row.date, Number(row.count)]),
		);
		const last7Days = Array.from({ length: 7 }, (_, index) => {
			const stamp = weekStart + index * 24 * 60 * 60 * 1000;
			const date = new Date(stamp).toISOString().slice(0, 10);
			return { date, count: byDate.get(date) ?? 0 };
		});

		return NextResponse.json(
			{
				databaseConfigured: true,
				totalClicks: Number(total?.count ?? 0),
				todayClicks: Number(todayCount?.count ?? 0),
				last7DayClicks: Number(weekCount?.count ?? 0),
				last7Days,
				topTargets: topTargets.results ?? [],
				topPaths: topPaths.results ?? [],
				recent: recent.results ?? [],
				cacheConfigured: Boolean(kv),
				cacheEntries: cacheKeys.length,
				cacheSample: cacheKeys.slice(0, 8).map((item) => item.name),
			},
			{ headers: { "Cache-Control": "no-store" } },
		);
	} catch (error) {
		return NextResponse.json(
			{
				error:
					(error as Error).message || "D1 查询失败，请确认已执行 schema.sql",
				databaseConfigured: true,
			},
			{ status: 500, headers: { "Cache-Control": "no-store" } },
		);
	}
}
