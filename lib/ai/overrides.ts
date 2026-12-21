import {
	AI_SCENES,
	type AiCatalog,
	type AiSceneId,
	type AiTool,
} from "./catalog";

export const AI_OVERRIDE_KV_KEY = "ai:catalog:overrides:v1";

export type AiToolPatch = Partial<
	Pick<
		AiTool,
		"name" | "description" | "url" | "icon" | "category" | "pricing" | "scenes"
	>
>;

export interface AiCatalogOverride {
	version: 1;
	updatedAt: string;
	featuredMode: "default" | "custom";
	featuredIds: string[];
	hiddenIds: string[];
	patches: Record<string, AiToolPatch>;
	customItems: AiTool[];
}

export const EMPTY_AI_OVERRIDE: AiCatalogOverride = {
	version: 1,
	updatedAt: "",
	featuredMode: "default",
	featuredIds: [],
	hiddenIds: [],
	patches: {},
	customItems: [],
};

const VALID_SCENE_IDS = new Set<string>(AI_SCENES.map((scene) => scene.id));
const DEFAULT_FEATURED_RULES: Array<{
	names: string[];
	domains: string[];
}> = [
	{ names: ["DeepSeek"], domains: ["deepseek.com"] },
	{ names: ["Kimi智能助手", "Kimi"], domains: ["kimi.moonshot.cn", "kimi.com"] },
	{ names: ["豆包"], domains: ["doubao.com"] },
	{ names: ["通义千问"], domains: ["tongyi.aliyun.com"] },
	{ names: ["文心一言"], domains: ["yiyan.baidu.com"] },
	{ names: ["讯飞星火"], domains: ["xinghuo.xfyun.cn"] },
	{ names: ["智谱清言"], domains: ["chatglm.cn"] },
	{ names: ["ChatGPT"], domains: ["chatgpt.com"] },
	{ names: ["Claude"], domains: ["claude.ai"] },
	{ names: ["Gemini"], domains: ["gemini.google.com", "deepmind.google"] },
	{ names: ["Perplexity"], domains: ["perplexity.ai"] },
];

function cleanText(value: unknown, max: number) {
	return typeof value === "string" ? value.trim().slice(0, max) : undefined;
}

function cleanHttpUrl(value: unknown) {
	const text = cleanText(value, 600);
	if (!text) return undefined;
	try {
		const url = new URL(text);
		if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
		return url.href;
	} catch {
		return undefined;
	}
}

function cleanScenes(value: unknown): AiSceneId[] | undefined {
	if (!Array.isArray(value)) return undefined;
	return Array.from(
		new Set(
			value.filter(
				(scene): scene is AiSceneId =>
					typeof scene === "string" && VALID_SCENE_IDS.has(scene),
			),
		),
	);
}

function domainFromUrl(value: string) {
	try {
		return new URL(value).hostname.toLowerCase();
	} catch {
		return "";
	}
}

export function normalizeAiOverride(value: unknown): AiCatalogOverride {
	const record =
		value && typeof value === "object" ? (value as Record<string, unknown>) : {};
	const featuredMode =
		record.featuredMode === "custom" ? "custom" : "default";
	const featuredIds = Array.isArray(record.featuredIds)
		? Array.from(
				new Set(
					record.featuredIds.filter(
						(id): id is string => typeof id === "string" && id.length > 0,
					),
				),
			).slice(0, 2_000)
		: [];
	const hiddenIds = Array.isArray(record.hiddenIds)
		? Array.from(
				new Set(
					record.hiddenIds.filter(
						(id): id is string => typeof id === "string" && id.length > 0,
					),
				),
			).slice(0, 10_000)
		: [];
	const patches: Record<string, AiToolPatch> = {};
	if (record.patches && typeof record.patches === "object" && !Array.isArray(record.patches)) {
		for (const [id, rawPatch] of Object.entries(
			record.patches as Record<string, unknown>,
		)) {
			if (!id || !rawPatch || typeof rawPatch !== "object" || Array.isArray(rawPatch)) {
				continue;
			}
			const patch = rawPatch as Record<string, unknown>;
			const next: AiToolPatch = {};
			const name = cleanText(patch.name, 120);
			const description = cleanText(patch.description, 500);
			const url = cleanHttpUrl(patch.url);
			const icon = cleanText(patch.icon, 1_000);
			const category = cleanText(patch.category, 40);
			const pricing = cleanText(patch.pricing, 20);
			const scenes = cleanScenes(patch.scenes);
			if (name !== undefined) next.name = name;
			if (description !== undefined) next.description = description;
			if (url !== undefined) next.url = url;
			if (icon !== undefined) next.icon = icon;
			if (category !== undefined) next.category = category;
			if (pricing !== undefined) next.pricing = pricing;
			if (scenes !== undefined) next.scenes = scenes;
			if (Object.keys(next).length > 0) patches[id] = next;
			if (Object.keys(patches).length >= 5_000) break;
		}
	}

	const customItems: AiTool[] = [];
	if (Array.isArray(record.customItems)) {
		for (const rawItem of record.customItems.slice(0, 200)) {
			if (!rawItem || typeof rawItem !== "object" || Array.isArray(rawItem)) continue;
			const item = rawItem as Record<string, unknown>;
			const id = cleanText(item.id, 100);
			const name = cleanText(item.name, 120);
			const url = cleanHttpUrl(item.url);
			if (!id || !name || !url) continue;
			customItems.push({
				id,
				slug: cleanText(item.slug, 120) || id,
				name,
				url,
				domain: domainFromUrl(url),
				description: cleanText(item.description, 500) || "后台新增 AI 工具",
				icon: cleanText(item.icon, 1_000) || "",
				category: cleanText(item.category, 40) || "其他工具",
				region: cleanText(item.region, 40) || "overseas",
				pricing: cleanText(item.pricing, 20) || "免费额度",
				access_mode: cleanText(item.access_mode, 40) || "overseas_direct",
				score: 500,
				source_count: 1,
				scenes: cleanScenes(item.scenes) || [],
				custom: true,
			});
		}
	}

	return {
		version: 1,
		updatedAt:
			typeof record.updatedAt === "string" && record.updatedAt
				? record.updatedAt
				: "",
		featuredMode,
		featuredIds,
		hiddenIds,
		patches,
		customItems,
	};
}

export function getDefaultFeaturedIds(catalog: AiCatalog) {
	if (catalog.featuredIds?.length) return catalog.featuredIds;
	const ids: string[] = [];
	for (const rule of DEFAULT_FEATURED_RULES) {
		const matched =
			catalog.items.find((item) => rule.names.includes(item.name)) ||
			catalog.items.find((item) =>
				rule.domains.some(
					(domain) =>
						item.domain === domain || item.domain.endsWith(`.${domain}`),
				),
			);
		if (matched) ids.push(matched.id);
	}
	return ids;
}

export function mergeAiCatalog(
	base: AiCatalog,
	rawOverride?: AiCatalogOverride | null,
	options: { includeHidden?: boolean } = {},
): AiCatalog {
	const override = normalizeAiOverride(rawOverride ?? EMPTY_AI_OVERRIDE);
	const hidden = new Set(override.hiddenIds);
	const featured = new Set(
		override.featuredMode === "custom"
			? override.featuredIds
			: getDefaultFeaturedIds(base),
	);
	const items: AiTool[] = [];

	for (const original of base.items) {
		const patch = override.patches[original.id];
		const merged: AiTool = {
			...original,
			...patch,
			domain: patch?.url ? domainFromUrl(patch.url) : original.domain,
			featured: featured.has(original.id),
			hidden: hidden.has(original.id),
			custom: false,
			modified: Boolean(patch),
		};
		if (merged.hidden && !options.includeHidden) continue;
		items.push(merged);
	}

	for (const custom of override.customItems) {
		const merged: AiTool = {
			...custom,
			domain: domainFromUrl(custom.url),
			featured: featured.has(custom.id),
			hidden: hidden.has(custom.id),
			custom: true,
			modified: true,
		};
		if (merged.hidden && !options.includeHidden) continue;
		if (!items.some((item) => item.id === merged.id)) items.push(merged);
	}

	items.sort(
		(a, b) =>
			Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
			b.score - a.score ||
			a.name.localeCompare(b.name, "zh-CN"),
	);

	const categories = Array.from(
		new Set([...base.categories, ...items.map((item) => item.category)]),
	);
	const sceneCounts = Object.fromEntries(
		AI_SCENES.map((scene) => [
			scene.id,
			items.filter((item) => item.scenes.includes(scene.id)).length,
		]),
	) as Record<AiSceneId, number>;

	return {
		...base,
		total: items.length,
		featuredIds: Array.from(featured),
		categories,
		sceneCounts,
		items,
	};
}

export function createEmptyAiOverride(): AiCatalogOverride {
	return {
		...EMPTY_AI_OVERRIDE,
		featuredIds: [],
		hiddenIds: [],
		patches: {},
		customItems: [],
	};
}
