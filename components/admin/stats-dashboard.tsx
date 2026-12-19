"use client";

import { useCallback, useEffect, useState } from "react";

interface DailyCount {
	date: string;
	count: number;
}

interface TargetCount {
	label: string;
	url: string;
	kind: string;
	count: number;
}

interface PathCount {
	path: string;
	count: number;
}

interface RecentClick {
	id: number;
	kind: string;
	path: string;
	title: string | null;
	url: string | null;
	country: string | null;
	referrer_host: string | null;
	created_at: number;
}

interface StatsResponse {
	databaseConfigured: boolean;
	totalClicks: number;
	todayClicks: number;
	last7DayClicks?: number;
	last7Days: DailyCount[];
	topTargets: TargetCount[];
	topPaths: PathCount[];
	recent: RecentClick[];
	cacheConfigured: boolean;
	cacheEntries: number;
	cacheSample: string[];
	error?: string;
}

const KIND_LABEL: Record<string, string> = {
	site: "导航站点",
	ai: "AI 工具",
	command: "命令面板",
};

function formatTime(timestamp: number) {
	return new Intl.DateTimeFormat("zh-CN", {
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		hour12: false,
	}).format(new Date(timestamp));
}

function StatCard({
	label,
	value,
	note,
}: {
	label: string;
	value: string | number;
	note?: string;
}) {
	return (
		<div className="rounded-xl border border-default-200 bg-content1 p-4 shadow-none">
			<p className="text-xs text-default-500">{label}</p>
			<p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
			{note ? <p className="mt-1 text-[11px] text-default-400">{note}</p> : null}
		</div>
	);
}

export function StatsDashboard() {
	const [data, setData] = useState<StatsResponse | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const load = useCallback(async () => {
		setLoading(true);
		setError(null);
		try {
			const response = await fetch("/api/stats/overview/", {
				cache: "no-store",
			});
			const payload = (await response.json()) as StatsResponse;
			if (!response.ok) {
				throw new Error(payload.error || `请求失败 (${response.status})`);
			}
			setData(payload);
		} catch (caught) {
			setError(caught instanceof Error ? caught.message : "统计加载失败");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void load();
	}, [load]);

	if (loading && !data) {
		return (
			<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
				{Array.from({ length: 4 }, (_, index) => (
					<div
						key={index}
						className="h-24 animate-pulse rounded-xl border border-default-200 bg-default-100"
					/>
				))}
			</div>
		);
	}

	if (error && !data) {
		return (
			<div className="rounded-xl border border-danger-200 bg-danger-50 p-5 text-sm text-danger-700">
				<p>统计看板加载失败：{error}</p>
				<button
					type="button"
					onClick={() => void load()}
					className="mt-3 rounded-lg border border-current px-3 py-1.5 text-xs font-medium"
				>
					重新加载
				</button>
			</div>
		);
	}

	const stats = data!;
	const maxDaily = Math.max(1, ...stats.last7Days.map((item) => item.count));

	return (
		<div className="grid gap-5">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<h2 className="text-xl font-semibold">点击统计</h2>
					<p className="mt-1 text-xs leading-5 text-default-500">
						仅记录外链点击的公开字段（路径、标题、目标链接、国家代码和来源主机），不记录访客 IP 或 Cookie。
					</p>
				</div>
				<button
					type="button"
					disabled={loading}
					onClick={() => void load()}
					className="rounded-lg border border-default-200 px-3 py-2 text-xs font-medium transition hover:bg-default-100 disabled:opacity-50"
				>
					{loading ? "刷新中…" : "刷新数据"}
				</button>
			</div>

			{!stats.databaseConfigured ? (
				<div className="rounded-xl border border-warning-200 bg-warning-50 p-4 text-sm text-warning-700">
					当前环境没有 Cloudflare D1 绑定。部署到 Cloudflare 并执行 schema.sql 后，点击数据会出现在这里。
				</div>
			) : null}

			<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
				<StatCard label="累计点击" value={stats.totalClicks.toLocaleString("zh-CN")} />
				<StatCard label="今日点击（UTC）" value={stats.todayClicks.toLocaleString("zh-CN")} />
				<StatCard
					label="最近 7 天"
					value={(stats.last7DayClicks ?? 0).toLocaleString("zh-CN")}
				/>
				<StatCard
					label="KV 热点缓存"
					value={stats.cacheEntries}
					note={stats.cacheConfigured ? "已绑定 GO_NAV_KV" : "未检测到 KV 绑定"}
				/>
			</div>

			<section className="rounded-xl border border-default-200 bg-content1 p-4">
				<h3 className="text-sm font-semibold">最近 7 天点击趋势</h3>
				<div className="mt-4 grid h-36 grid-cols-7 items-end gap-2">
					{stats.last7Days.map((item) => (
						<div key={item.date} className="flex h-full flex-col items-center justify-end gap-1">
							<span className="text-[10px] tabular-nums text-default-500">
								{item.count}
							</span>
							<div
								className="w-full max-w-8 rounded-t-md bg-primary/70"
								style={{
									height: `${Math.max(4, Math.round((item.count / maxDaily) * 100))}%`,
								}}
								title={`${item.date}: ${item.count}`}
							/>
							<span className="text-[10px] text-default-400">
								{item.date.slice(5)}
							</span>
						</div>
					))}
				</div>
			</section>

			<div className="grid gap-4 xl:grid-cols-2">
				<section className="rounded-xl border border-default-200 bg-content1 p-4">
					<h3 className="mb-3 text-sm font-semibold">点击最多的目标</h3>
					{stats.topTargets.length === 0 ? (
						<p className="py-6 text-center text-xs text-default-500">暂无点击记录</p>
					) : (
						<div className="overflow-x-auto">
							<table className="w-full min-w-[420px] text-left text-xs">
								<thead className="text-default-500">
									<tr>
										<th className="border-b border-default-200 py-2 pr-3 font-medium">目标</th>
										<th className="border-b border-default-200 py-2 pr-3 font-medium">类型</th>
										<th className="border-b border-default-200 py-2 text-right font-medium">点击</th>
									</tr>
								</thead>
								<tbody>
									{stats.topTargets.map((item) => (
										<tr key={`${item.kind}:${item.url}`}>
											<td className="max-w-[260px] truncate border-b border-default-100 py-2 pr-3">
												<a
													href={item.url}
													target="_blank"
													rel="noopener noreferrer"
													className="hover:text-primary"
												>
													{item.label || item.url}
												</a>
											</td>
											<td className="border-b border-default-100 py-2 pr-3 text-default-500">
												{KIND_LABEL[item.kind] || item.kind}
											</td>
											<td className="border-b border-default-100 py-2 text-right font-semibold tabular-nums">
												{item.count}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					)}
				</section>

				<section className="rounded-xl border border-default-200 bg-content1 p-4">
					<h3 className="mb-3 text-sm font-semibold">来源页面 Top 10</h3>
					{stats.topPaths.length === 0 ? (
						<p className="py-6 text-center text-xs text-default-500">暂无点击记录</p>
					) : (
						<ul className="grid gap-1.5">
							{stats.topPaths.map((item) => (
								<li
									key={item.path}
									className="flex items-center justify-between gap-3 rounded-lg bg-default-100/60 px-3 py-2 text-xs"
								>
									<span className="min-w-0 truncate font-mono">{item.path}</span>
									<span className="shrink-0 font-semibold tabular-nums">{item.count}</span>
								</li>
							))}
						</ul>
					)}
				</section>
			</div>

			<section className="rounded-xl border border-default-200 bg-content1 p-4">
				<h3 className="mb-3 text-sm font-semibold">最近点击</h3>
				{stats.recent.length === 0 ? (
					<p className="py-6 text-center text-xs text-default-500">
						暂无点击记录，打开首页或 AI 导航点击一个外链后再刷新。
					</p>
				) : (
					<div className="overflow-x-auto">
						<table className="w-full min-w-[760px] text-left text-xs">
							<thead className="text-default-500">
								<tr>
									<th className="border-b border-default-200 py-2 pr-3 font-medium">时间</th>
									<th className="border-b border-default-200 py-2 pr-3 font-medium">类型</th>
									<th className="border-b border-default-200 py-2 pr-3 font-medium">目标</th>
									<th className="border-b border-default-200 py-2 pr-3 font-medium">来源页</th>
									<th className="border-b border-default-200 py-2 font-medium">国家</th>
								</tr>
							</thead>
							<tbody>
								{stats.recent.map((item) => (
									<tr key={item.id}>
										<td className="whitespace-nowrap border-b border-default-100 py-2 pr-3 text-default-500">
											{formatTime(item.created_at)}
										</td>
										<td className="whitespace-nowrap border-b border-default-100 py-2 pr-3">
											{KIND_LABEL[item.kind] || item.kind}
										</td>
										<td className="max-w-[260px] truncate border-b border-default-100 py-2 pr-3">
											{item.title || item.url || "—"}
										</td>
										<td className="max-w-[180px] truncate border-b border-default-100 py-2 pr-3 font-mono text-default-500">
											{item.path}
										</td>
										<td className="border-b border-default-100 py-2 text-default-500">
											{item.country || "—"}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</section>

			<section className="rounded-xl border border-default-200 bg-content1 p-4">
				<h3 className="text-sm font-semibold">KV 热点缓存样本</h3>
				{stats.cacheSample.length === 0 ? (
					<p className="mt-2 text-xs text-default-500">
						暂无缓存键。访问命令面板或 IP 查询后会自动写入。
					</p>
				) : (
					<div className="mt-3 flex flex-wrap gap-2">
						{stats.cacheSample.map((key) => (
							<code
								key={key}
								className="rounded-md bg-default-100 px-2 py-1 text-[11px] text-default-600"
							>
								{key}
							</code>
						))}
					</div>
				)}
			</section>
		</div>
	);
}
