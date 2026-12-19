"use client";

import {
	useDeferredValue,
	useEffect,
	useMemo,
	useState,
} from "react";
import { FiExternalLink, FiSearch, FiX } from "react-icons/fi";
import {
	AI_PRICING_OPTIONS,
	AI_SCENES,
	type AiCatalog,
	type AiSceneId,
	type AiTool,
} from "@/lib/ai/catalog";
import { trackClick } from "@/lib/client/track-click";

const PAGE_SIZE = 24;
const ALL = "";
const ICON_COLORS = [
	"bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
	"bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
	"bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
	"bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
	"bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
];
const PRICING_CLASS: Record<string, string> = {
	完全免费:
		"bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
	开源免费: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
	免费额度: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
	付费订阅: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
};

function colorForName(name: string) {
	let hash = 0;
	for (const char of name) hash = (hash * 31 + char.codePointAt(0)!) | 0;
	return ICON_COLORS[Math.abs(hash) % ICON_COLORS.length];
}

function AiToolIcon({ tool }: { tool: AiTool }) {
	const fallback = tool.domain
		? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(tool.domain)}&sz=128`
		: "";
	const initialSource = tool.icon || fallback;
	const [source, setSource] = useState(initialSource);

	useEffect(() => {
		setSource(tool.icon || fallback);
	}, [fallback, tool.icon]);

	return (
		<span
			aria-hidden
			className={`flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl font-semibold ${colorForName(tool.name)}`}
		>
			{source ? (
				// eslint-disable-next-line @next/next/no-img-element
				<img
					src={source}
					alt=""
					width={40}
					height={40}
					className="h-full w-full object-contain"
					loading="lazy"
					decoding="async"
					onError={() => {
						if (fallback && source !== fallback) setSource(fallback);
						else setSource("");
					}}
				/>
			) : (
				<span>{tool.name.trim().charAt(0).toUpperCase() || "AI"}</span>
			)}
		</span>
	);
}

function ToolCard({ tool }: { tool: AiTool }) {
	const pricingClass =
		PRICING_CLASS[tool.pricing] ||
		"bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300";

	return (
		<a
			href={tool.url}
			target="_blank"
			rel="noopener noreferrer nofollow"
			onClick={() =>
				trackClick({
					kind: "ai",
					path: "/ai/",
					title: tool.name,
					url: tool.url,
					siteId: tool.id,
					categoryId: tool.category,
				})
			}
			onAuxClick={(event) => {
				if (event.button !== 1) return;
				trackClick({
					kind: "ai",
					path: "/ai/",
					title: tool.name,
					url: tool.url,
					siteId: tool.id,
					categoryId: tool.category,
				});
			}}
			className="group flex h-full flex-col rounded-xl border border-black/10 bg-white p-4 transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 motion-reduce:transform-none dark:border-white/10 dark:bg-zinc-900 dark:hover:border-zinc-600"
		>
			<div className="flex items-start gap-3">
				<AiToolIcon tool={tool} />
				<div className="min-w-0 flex-1">
					<div className="flex items-start justify-between gap-2">
						<h3 className="line-clamp-1 text-sm font-semibold leading-5">
							{tool.name}
						</h3>
						<FiExternalLink
							aria-hidden
							className="mt-0.5 shrink-0 text-zinc-400 transition group-hover:text-zinc-700 dark:group-hover:text-zinc-200"
						/>
					</div>
					<p className="mt-0.5 line-clamp-1 text-[11px] text-zinc-400 dark:text-zinc-500">
						{tool.domain}
					</p>
				</div>
			</div>

			<p className="mt-3 line-clamp-3 min-h-[3.75rem] text-xs leading-5 text-zinc-600 dark:text-zinc-400">
				{tool.description}
			</p>

			<div className="mt-3 flex flex-wrap gap-1.5 pt-1">
				<span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
					{tool.category}
				</span>
				<span
					className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${pricingClass}`}
				>
					{tool.pricing}
				</span>
				{tool.source_count >= 3 ? (
					<span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
						{tool.source_count} 个来源收录
					</span>
				) : null}
			</div>
		</a>
	);
}

function LoadingGrid() {
	return (
		<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="正在加载 AI 工具">
			{Array.from({ length: 6 }, (_, index) => (
				<div
					key={index}
					className="h-44 animate-pulse rounded-xl border border-black/10 bg-zinc-100/70 motion-reduce:animate-none dark:border-white/10 dark:bg-zinc-900"
				/>
			))}
		</div>
	);
}

export function AiDirectory() {
	const [catalog, setCatalog] = useState<AiCatalog | null>(null);
	const [loading, setLoading] = useState(true);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [reloadKey, setReloadKey] = useState(0);
	const [query, setQuery] = useState("");
	const deferredQuery = useDeferredValue(query.trim().toLowerCase());
	const [sceneId, setSceneId] = useState<AiSceneId | typeof ALL>(ALL);
	const [category, setCategory] = useState(ALL);
	const [pricing, setPricing] = useState(ALL);
	const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

	useEffect(() => {
		const controller = new AbortController();
		setLoading(true);
		setLoadError(null);
		fetch("/data/ai-tools.json", {
			cache: "force-cache",
			signal: controller.signal,
		})
			.then(async (response) => {
				if (!response.ok) throw new Error(`HTTP ${response.status}`);
				return (await response.json()) as AiCatalog;
			})
			.then((data) => {
				if (!Array.isArray(data.items)) throw new Error("目录格式不正确");
				setCatalog(data);
			})
			.catch((error: Error) => {
				if (error.name !== "AbortError") {
					setLoadError(error.message || "目录加载失败");
				}
			})
			.finally(() => {
				if (!controller.signal.aborted) setLoading(false);
			});
		return () => controller.abort();
	}, [reloadKey]);

	useEffect(() => {
		setVisibleCount(PAGE_SIZE);
	}, [category, deferredQuery, pricing, sceneId]);

	const activeScene = AI_SCENES.find((scene) => scene.id === sceneId);
	const hasFilters = Boolean(query || sceneId || category || pricing);

	const filtered = useMemo(() => {
		if (!catalog) return [];
		const tokens = deferredQuery.split(/\s+/).filter(Boolean);
		return catalog.items.filter((item) => {
			if (sceneId && !item.scenes.includes(sceneId)) return false;
			if (category && item.category !== category) return false;
			if (pricing && item.pricing !== pricing) return false;
			if (tokens.length === 0) return true;
			const searchable =
				`${item.name} ${item.description} ${item.category} ${item.domain}`.toLowerCase();
			return tokens.every((token) => searchable.includes(token));
		});
	}, [catalog, category, deferredQuery, pricing, sceneId]);

	const visibleItems = filtered.slice(0, visibleCount);

	const resetFilters = () => {
		setQuery("");
		setSceneId(ALL);
		setCategory(ALL);
		setPricing(ALL);
	};

	return (
		<div className="grid gap-6">
			<section className="sticky top-14 z-30 -mx-4 border-y border-black/10 bg-white/90 px-4 py-3 backdrop-blur dark:border-white/10 dark:bg-zinc-950/90">
				<div className="grid gap-3">
					<div className="flex flex-col gap-2 sm:flex-row">
						<label className="relative flex-1">
							<span className="sr-only">搜索 AI 工具</span>
							<FiSearch
								aria-hidden
								className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
							/>
							<input
								value={query}
								onChange={(event) => setQuery(event.target.value)}
								placeholder="搜索工具名、用途或域名，例如：论文、视频、Cursor"
								className="h-10 w-full rounded-xl border border-black/10 bg-white pl-9 pr-9 text-sm outline-none transition placeholder:text-zinc-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 dark:border-white/10 dark:bg-zinc-900"
							/>
							{query ? (
								<button
									type="button"
									aria-label="清空搜索"
									onClick={() => setQuery("")}
									className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
								>
									<FiX aria-hidden />
								</button>
							) : null}
						</label>

						<select
							aria-label="按分类筛选"
							value={category}
							onChange={(event) => setCategory(event.target.value)}
							className="h-10 rounded-xl border border-black/10 bg-white px-3 text-sm outline-none focus:border-sky-500 dark:border-white/10 dark:bg-zinc-900"
						>
							<option value="">全部分类</option>
							{(catalog?.categories ?? []).map((name) => (
								<option key={name} value={name}>
									{name}
								</option>
							))}
						</select>

						<select
							aria-label="按收费方式筛选"
							value={pricing}
							onChange={(event) => setPricing(event.target.value)}
							className="h-10 rounded-xl border border-black/10 bg-white px-3 text-sm outline-none focus:border-sky-500 dark:border-white/10 dark:bg-zinc-900"
						>
							<option value="">全部收费方式</option>
							{AI_PRICING_OPTIONS.map((option) => (
								<option key={option} value={option}>
									{option}
								</option>
							))}
						</select>
					</div>

					<div className="flex flex-wrap gap-2" role="group" aria-label="AI 使用场景">
						<button
							type="button"
							aria-pressed={sceneId === ALL}
							onClick={() => setSceneId(ALL)}
							className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
								sceneId === ALL
									? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
									: "border-black/10 bg-white text-zinc-600 hover:border-zinc-400 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300"
							}`}
						>
							全部场景
							{catalog ? (
								<span className="ml-1 opacity-65">
									{catalog.total.toLocaleString("zh-CN")}
								</span>
							) : null}
						</button>
						{AI_SCENES.map((scene) => (
							<button
								key={scene.id}
								id={`scene-${scene.id}`}
								type="button"
								aria-pressed={sceneId === scene.id}
								title={scene.description}
								onClick={() => setSceneId(scene.id)}
								className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
									sceneId === scene.id
										? "border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-zinc-950"
										: "border-black/10 bg-white text-zinc-600 hover:border-sky-400 hover:text-sky-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-sky-300"
								}`}
							>
								{scene.shortTitle}
								{catalog ? (
									<span className="ml-1 opacity-65">
										{catalog.sceneCounts[scene.id]?.toLocaleString("zh-CN")}
									</span>
								) : null}
							</button>
						))}
					</div>
				</div>
			</section>

			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<p className="text-sm font-semibold" aria-live="polite">
						{loading
							? "正在加载 AI 工具目录…"
							: `找到 ${filtered.length.toLocaleString("zh-CN")} 款工具`}
					</p>
					<p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
						{activeScene
							? activeScene.description
							: "按工作场景快速缩小范围，也可以直接搜索具体用途。"}
					</p>
				</div>
				{hasFilters ? (
					<button
						type="button"
						onClick={resetFilters}
						className="rounded-lg border border-black/10 px-3 py-1.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-50 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-zinc-800"
					>
						清除筛选
					</button>
				) : null}
			</div>

			{loading ? (
				<LoadingGrid />
			) : loadError ? (
				<div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
					<p>AI 工具目录加载失败：{loadError}</p>
					<button
						type="button"
						onClick={() => setReloadKey((value) => value + 1)}
						className="mt-3 rounded-lg border border-current px-3 py-1.5 text-xs font-medium"
					>
						重新加载
					</button>
				</div>
			) : filtered.length === 0 ? (
				<div className="rounded-xl border border-dashed border-black/15 px-5 py-12 text-center dark:border-white/15">
					<p className="text-sm font-medium">没有找到符合条件的工具</p>
					<p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
						试试更短的关键词，或清除当前场景筛选。
					</p>
					<button
						type="button"
						onClick={resetFilters}
						className="mt-4 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
					>
						查看全部工具
					</button>
				</div>
			) : (
				<>
					<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
						{visibleItems.map((tool) => (
							<ToolCard key={tool.id} tool={tool} />
						))}
					</div>
					{visibleCount < filtered.length ? (
						<div className="flex justify-center">
							<button
								type="button"
								onClick={() => setVisibleCount((value) => value + PAGE_SIZE)}
								className="rounded-xl border border-black/10 bg-white px-5 py-2.5 text-sm font-medium transition hover:border-zinc-400 hover:shadow-sm dark:border-white/10 dark:bg-zinc-900 dark:hover:border-zinc-600"
							>
								再加载 {Math.min(PAGE_SIZE, filtered.length - visibleCount)} 款
							</button>
						</div>
					) : null}
				</>
			)}
		</div>
	);
}
