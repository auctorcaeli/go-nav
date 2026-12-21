"use client";

import { useCallback, useEffect, useState } from "react";
import type { AiCatalog } from "@/lib/ai/catalog";
import {
	EMPTY_AI_OVERRIDE,
	mergeAiCatalog,
	normalizeAiOverride,
	type AiCatalogOverride,
} from "@/lib/ai/overrides";

export function useAiCatalog() {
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
	}, [reloadKey]);

	const reload = useCallback(() => setReloadKey((value) => value + 1), []);
	return { catalog, override, loading, error, reload };
}
