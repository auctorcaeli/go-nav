"use client";

import { useCallback, useEffect, useState } from "react";
import type { AiCatalog } from "@/lib/ai/catalog";
import {
	EMPTY_AI_OVERRIDE,
	getDefaultFeaturedIds,
	mergeAiCatalog,
	normalizeAiOverride,
	type AiCatalogOverride,
} from "@/lib/ai/overrides";

function hasCatalogCustomization(override: AiCatalogOverride) {
	return (
		override.featuredMode === "custom" ||
		override.featuredIds.length > 0 ||
		override.hiddenIds.length > 0 ||
		Object.keys(override.patches).length > 0 ||
		override.customItems.length > 0
	);
}

export function useAiCatalog(enabled = true) {
	const [catalog, setCatalog] = useState<AiCatalog | null>(null);
	const [override, setOverride] = useState<AiCatalogOverride>(EMPTY_AI_OVERRIDE);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [reloadKey, setReloadKey] = useState(0);

	useEffect(() => {
		if (!enabled) return;

		const controller = new AbortController();
		setLoading(true);
		setError(null);
		Promise.all([
			fetch("/data/ai-tools.json", {
				cache: "force-cache",
				signal: controller.signal,
			}),
			fetch("/api/ai/overrides/", {
				cache: "no-store",
				signal: controller.signal,
			}).catch(() => null),
		])
			.then(async ([baseResponse, overrideResponse]) => {
				if (!baseResponse.ok) throw new Error(`HTTP ${baseResponse.status}`);
				const base = (await baseResponse.json()) as AiCatalog;
				let nextOverride: AiCatalogOverride = EMPTY_AI_OVERRIDE;
				if (overrideResponse?.ok) {
					const payload = (await overrideResponse.json()) as {
						override?: unknown;
					};
					nextOverride = normalizeAiOverride(payload.override);
				}
				setOverride(nextOverride);
				setCatalog(mergeAiCatalog(base, nextOverride));
			})
			.catch((caught: Error) => {
				if (caught.name !== "AbortError") {
					setError(caught.message || "AI 目录加载失败");
				}
			})
			.finally(() => {
				if (!controller.signal.aborted) setLoading(false);
			});
		return () => controller.abort();
	}, [enabled, reloadKey]);

	const reload = useCallback(() => setReloadKey((value) => value + 1), []);
	return { catalog, override, loading, error, reload };
}

/**
 * 首页轻量目录：默认只读取 11 款精选摘要，不下载完整 4 MB 目录。
 * 只有搜索/筛选，或后台存在实际覆盖配置时，才请求完整 AI 目录。
 */
export function useAiHomeCatalog(fullRequested = false) {
	const [catalog, setCatalog] = useState<AiCatalog | null>(null);
	const [override, setOverride] = useState<AiCatalogOverride>(EMPTY_AI_OVERRIDE);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [reloadKey, setReloadKey] = useState(0);

	useEffect(() => {
		const controller = new AbortController();
		setLoading(true);
		setError(null);
		Promise.all([
			fetch("/data/ai-tools-home.json", {
				cache: "force-cache",
				signal: controller.signal,
			}),
			fetch("/api/ai/overrides/", {
				cache: "no-store",
				signal: controller.signal,
			}).catch(() => null),
		])
			.then(async ([summaryResponse, overrideResponse]) => {
				if (!summaryResponse.ok) {
					throw new Error(`HTTP ${summaryResponse.status}`);
				}
				const summary = (await summaryResponse.json()) as AiCatalog;
				let nextOverride: AiCatalogOverride = EMPTY_AI_OVERRIDE;
				if (overrideResponse?.ok) {
					const payload = (await overrideResponse.json()) as {
						override?: unknown;
					};
					nextOverride = normalizeAiOverride(payload.override);
				}

				const needsFull =
					fullRequested ||
					hasCatalogCustomization(nextOverride) ||
					!summary.items?.length;
				if (needsFull) {
					const fullResponse = await fetch("/data/ai-tools.json", {
						cache: "force-cache",
						signal: controller.signal,
					});
					if (!fullResponse.ok) {
						throw new Error(`HTTP ${fullResponse.status}`);
					}
					const fullBase = (await fullResponse.json()) as AiCatalog;
					setOverride(nextOverride);
					setCatalog(mergeAiCatalog(fullBase, nextOverride));
					return;
				}

				const featuredIds = new Set(
					summary.featuredIds?.length
						? summary.featuredIds
						: getDefaultFeaturedIds(summary),
				);
				setOverride(nextOverride);
				setCatalog({
					...summary,
					featuredIds: Array.from(featuredIds),
					items: summary.items.map((item) => ({
						...item,
						featured: featuredIds.has(item.id),
						hidden: false,
						custom: false,
						modified: false,
					})),
				});
			})
			.catch((caught: Error) => {
				if (caught.name !== "AbortError") {
					setError(caught.message || "AI 目录加载失败");
				}
			})
			.finally(() => {
				if (!controller.signal.aborted) setLoading(false);
			});
		return () => controller.abort();
	}, [fullRequested, reloadKey]);

	const reload = useCallback(() => setReloadKey((value) => value + 1), []);
	return { catalog, override, loading, error, reload };
}
