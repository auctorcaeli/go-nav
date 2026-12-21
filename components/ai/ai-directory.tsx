"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { FiSearch, FiX } from "react-icons/fi";
import {
	AI_PRICING_OPTIONS,
	AI_SCENES,
	type AiSceneId,
} from "@/lib/ai/catalog";
import { filterAiTools } from "@/lib/ai/filter";
import { AiSceneChips } from "./ai-scene-chips";
import { AiLoadingGrid, AiToolCard } from "./ai-tool-card";
import { useAiCatalog } from "./use-ai-catalog";

const PAGE_SIZE = 24;
const ALL = "";

export function AiDirectory() {
	const { catalog, loading, error, reload } = useAiCatalog();
	const [query, setQuery] = useState("");
	const deferredQuery = useDeferredValue(query.trim());
	const [sceneId, setSceneId] = useState<AiSceneId | typeof ALL>(ALL);
	const [category, setCategory] = useState(ALL);
	const [pricing, setPricing] = useState(ALL);
	const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

	useEffect(() => {
		const params = new URLSearchParams(window.location.search);
		const initialQuery = params.get("q") || "";
		const initialScene = params.get("scene") || "";
		if (initialQuery) setQuery(initialQuery);
		if (AI_SCENES.some((scene) => scene.id === initialScene)) {
			setSceneId(initialScene as AiSceneId);
		}
	}, []);

	useEffect(() => {
		setVisibleCount(PAGE_SIZE);
	}, [category, deferredQuery, pricing, sceneId]);

	const activeScene = AI_SCENES.find((scene) => scene.id === sceneId);
	const hasFilters = Boolean(query || sceneId || category || pricing);

	const filtered = useMemo(
		() =>
			filterAiTools(catalog?.items ?? [], {
				query: deferredQuery,
				sceneId,
				category,
				pricing,
			}),
		[catalog, category, deferredQuery, pricing, sceneId],
	);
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

					<AiSceneChips
						catalog={catalog}
						value={sceneId}
						onChange={setSceneId}
					/>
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
				<AiLoadingGrid />
			) : error ? (
				<div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
					<p>AI 工具目录加载失败：{error}</p>
					<button
						type="button"
						onClick={reload}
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
							<AiToolCard key={tool.id} tool={tool} trackPath="/ai/" />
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
