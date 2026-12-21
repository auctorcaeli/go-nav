import type { AiSceneId, AiTool } from "./catalog";

export interface AiToolFilters {
	query?: string;
	sceneId?: AiSceneId | "";
	category?: string;
	pricing?: string;
}

export function filterAiTools(items: AiTool[], filters: AiToolFilters = {}) {
	const tokens = (filters.query || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
	const sceneId = filters.sceneId || "";
	const category = filters.category || "";
	const pricing = filters.pricing || "";
	return items.filter((item) => {
		if (sceneId && !item.scenes.includes(sceneId)) return false;
		if (category && item.category !== category) return false;
		if (pricing && item.pricing !== pricing) return false;
		if (tokens.length === 0) return true;
		const searchable =
			`${item.name} ${item.description} ${item.category} ${item.domain}`.toLowerCase();
		return tokens.every((token) => searchable.includes(token));
	});
}
