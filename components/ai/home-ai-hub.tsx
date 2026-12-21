"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { FiArrowRight, FiSearch, FiX } from "react-icons/fi";
import { CategorySectionHeader } from "@/components/category-section/category-section-header";
import type { CategorySectionModel } from "@/components/layout.types";
import type { NavCategory } from "@/types";
import { AI_SCENES, type AiSceneId } from "@/lib/ai/catalog";
import { filterAiTools } from "@/lib/ai/filter";
import { AiSceneChips } from "./ai-scene-chips";
import { AiLoadingGrid, AiToolCard } from "./ai-tool-card";
import { useAiHomeCatalog } from "./use-ai-catalog";

export function HomeAiHub({
	category,
	view,
}: {
	category: NavCategory;
	view: CategorySectionModel;
}) {
	const [query, setQuery] = useState("");
	const deferredQuery = useDeferredValue(query.trim());
	const [sceneId, setSceneId] = useState<AiSceneId | "">("");
	const hasFilters = Boolean(deferredQuery || sceneId);
	const { catalog, loading, error, reload } = useAiHomeCatalog(hasFilters);
	const activeScene = AI_SCENES.find((scene) => scene.id === sceneId);

	const filtered = useMemo(
		() =>
			filterAiTools(catalog?.items ?? [], {
				query: deferredQuery,
				sceneId,
			}),
		[catalog, deferredQuery, sceneId],
	);

	const featured = useMemo(
		() =>
			(catalog?.items ?? []).filter((item) => item.featured).slice(0, 12),
		[catalog],
	);
	const displayItems = hasFilters
		? filtered.slice(0, 6)
		: featured.length > 0
			? featured
			: (catalog?.items ?? []).slice(0, 6);

	const allParams = new URLSearchParams();
	if (deferredQuery) allParams.set("q", deferredQuery);
	if (sceneId) allParams.set("scene", sceneId);
	const allHref = allParams.size > 0 ? `/ai/?${allParams.toString()}` : "/ai/";

	return (
		<section
			id={category.id}
			data-category-id={category.id}
			className="category-anchor scroll-mt-20"
		>
			{view.display.showTitle ? (
				<CategorySectionHeader
					category={category}
					showDescription={view.display.showDescription}
					isChild={false}
					withBottomSpacing
				/>
			) : null}

			<div className="mx-2 rounded-2xl border border-black/10 bg-white/80 p-3 dark:border-white/10 dark:bg-zinc-900/70">
				<div className="grid gap-3">
					<label className="relative block">
						<span className="sr-only">搜索 AI 工具</span>
						<FiSearch
							aria-hidden
							className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
						/>
						<input
							value={query}
							onChange={(event) => setQuery(event.target.value)}
							placeholder="搜索 AI 工具名、用途或域名，例如：论文、视频、Cursor"
							className="h-10 w-full rounded-xl border border-black/10 bg-white pl-9 pr-9 text-sm outline-none transition placeholder:text-zinc-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 dark:border-white/10 dark:bg-zinc-900"
						/>
						{query ? (
							<button
								type="button"
								aria-label="清空 AI 搜索"
								onClick={() => setQuery("")}
								className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
							>
								<FiX aria-hidden />
							</button>
						) : null}
					</label>

					<AiSceneChips
						catalog={catalog}
						value={sceneId}
						onChange={setSceneId}
					/>
				</div>

				<div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-black/8 pt-3 dark:border-white/10">
					<p className="text-xs text-zinc-500 dark:text-zinc-400" aria-live="polite">
						{loading
							? "正在加载 AI 工具目录…"
							: hasFilters
								? `匹配 ${filtered.length.toLocaleString("zh-CN")} 款，当前展示前 ${Math.min(displayItems.length, 6)} 款`
								: `默认优先展示 ${featured.length || displayItems.length} 款精选工具`}
						{activeScene ? ` · ${activeScene.description}` : ""}
					</p>
					{hasFilters ? (
						<button
							type="button"
							onClick={() => {
								setQuery("");
								setSceneId("");
							}}
							className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
						>
							清除筛选
						</button>
					) : null}
				</div>

				<div className="mt-3">
					{loading ? (
						<AiLoadingGrid />
					) : error ? (
						<div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
							AI 工具目录加载失败：{error}
							<button
								type="button"
								onClick={reload}
								className="ml-3 rounded-md border border-current px-2 py-1 font-medium"
							>
								重试
							</button>
						</div>
					) : displayItems.length === 0 ? (
						<div className="rounded-xl border border-dashed border-black/15 px-4 py-8 text-center text-xs text-zinc-500 dark:border-white/15 dark:text-zinc-400">
							没有匹配的 AI 工具，试试更短的关键词或切换场景。
						</div>
					) : (
						<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
							{displayItems.map((tool) => (
								<AiToolCard key={tool.id} tool={tool} />
							))}
						</div>
					)}
				</div>

				{catalog ? (
					<div className="mt-4 flex justify-center">
						<Link
							href={allHref}
							className="inline-flex items-center gap-2 rounded-xl border border-black/10 bg-zinc-50 px-4 py-2 text-sm font-medium transition hover:border-zinc-400 hover:bg-white dark:border-white/10 dark:bg-zinc-800/60 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
						>
							{hasFilters
								? `在完整目录查看 ${filtered.length.toLocaleString("zh-CN")} 款`
								: `查看全部 ${catalog.total.toLocaleString("zh-CN")} 款 AI 工具`}
							<FiArrowRight aria-hidden />
						</Link>
					</div>
				) : null}
			</div>
		</section>
	);
}
