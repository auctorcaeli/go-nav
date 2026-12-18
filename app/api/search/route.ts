import { NextResponse } from "next/server";
import { flattenSites, getWebsiteData } from "@/lib/config";

/**
 * 公开的站点搜索索引（供全局命令面板使用）。
 * 只返回展示所需的最小字段；站点数据本身就在前台公开展示，不涉及隐私。
 * robots.txt 已 Disallow /api/，不会被搜索引擎收录。
 */
export const dynamic = "force-dynamic";

export async function GET() {
	try {
		const sites = flattenSites(getWebsiteData().categories).map((site) => ({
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

		return NextResponse.json(
			{ sites },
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
