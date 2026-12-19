import { NextResponse } from "next/server";
import { flattenSites, getWebsiteData } from "@/lib/config";
import { readKvJson, writeKvJson } from "@/lib/server/kv-cache";

/**
 * 公开的站点搜索索引（供全局命令面板使用）。
 * 只返回展示所需的最小字段；站点数据本身就在前台公开展示，不涉及隐私。
 * robots.txt 已 Disallow /api/，不会被搜索引擎收录。
 */
export const dynamic = "force-dynamic";
const CACHE_KEY = "cache:search:v1";

export async function GET() {
	try {
		const cached = await readKvJson<{ sites: unknown[] }>(CACHE_KEY);
		if (cached && Array.isArray(cached.sites)) {
			return NextResponse.json(cached, {
				headers: { "Cache-Control": "public, max-age=60" },
			});
		}
		const websiteData = await getWebsiteData();
		const sites = flattenSites(websiteData.categories).map((site) => ({
			id: site.id,
			title: site.title,
			description: site.description,
			url: site.url,
			// 内联 SVG 图标动辄数 KB，会把索引撑到 200KB+；超长图标交给
			// SiteIcon 的首字母回退，短图标（emoji / URL）照常返回。
			icon:
				typeof site.icon === "string" && site.icon.length <= 300
					? site.icon
					: undefined,
			categoryId: site.categoryId,
			categoryName: site.categoryName,
		}));

		const payload = { sites };
		await writeKvJson(CACHE_KEY, payload, 300);
		return NextResponse.json(
			payload,
			{
				headers: {
					"Cache-Control": "public, max-age=60",
				},
			},
		);
	} catch (error) {
		return NextResponse.json(
			{ error: (error as Error).message, sites: [] },
			{ status: 500 },
		);
	}
}
