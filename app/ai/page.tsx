import type { Metadata } from "next";
import { AiDirectory } from "@/components/ai/ai-directory";
import { AI_SCENES } from "@/lib/ai/catalog";
import { getSiteUrl } from "@/lib/site-url";

const siteUrl = getSiteUrl();
const pageDescription =
	"按论文科研、独立开发、短视频、办公、电商设计、AI 搜索、Agent 等 12 个场景筛选国内外 AI 工具，支持搜索、分类和收费方式过滤。";

export const metadata: Metadata = {
	title: "AI 工具导航 - 按场景筛选免费与开源 AI 工具",
	description: pageDescription,
	keywords: [
		"AI 工具导航",
		"AI 工具大全",
		"免费 AI 工具",
		"开源 AI 工具",
		"AI 场景筛选",
		"AI 搜索",
	],
	alternates: { canonical: "/ai/" },
	openGraph: {
		type: "website",
		locale: "zh_CN",
		url: `${siteUrl}/ai/`,
		siteName: "Go Nav",
		title: "AI 工具导航 - 按场景筛选",
		description: pageDescription,
	},
	twitter: {
		card: "summary",
		title: "AI 工具导航 - 按场景筛选",
		description: pageDescription,
	},
};

export default function AiPage() {
	const jsonLd = {
		"@context": "https://schema.org",
		"@type": "CollectionPage",
		name: "AI 工具导航",
		description: pageDescription,
		url: `${siteUrl}/ai/`,
		inLanguage: "zh-CN",
		mainEntity: {
			"@type": "ItemList",
			itemListElement: AI_SCENES.map((scene, index) => ({
				"@type": "ListItem",
				position: index + 1,
				name: scene.title,
				description: scene.description,
				url: `${siteUrl}/ai/#scene-${scene.id}`,
			})),
		},
	};

	return (
		<>
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{
					__html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
				}}
			/>

			<div className="grid gap-6">
				<section className="border-b border-black/10 pb-5 dark:border-white/10">
					<p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
						Go Nav · AI 工具导航
					</p>
					<h1 className="mt-1 text-3xl font-bold tracking-tight">AI 工具导航</h1>
					<p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
						汇总 7,600+ 款国内外 AI 工具，按真实工作场景快速筛选。支持工具名、用途和域名搜索，全部链接直达原站。
					</p>
					<p className="mt-2 text-xs text-zinc-400 dark:text-zinc-500">
						场景筛选 · 不依赖第三方 API · 不做伪装评分与付费排名
					</p>
				</section>

				<AiDirectory />

				<section className="border-t border-black/10 pt-5 text-xs leading-6 text-zinc-500 dark:border-white/10 dark:text-zinc-400">
					<h2 className="font-semibold text-zinc-700 dark:text-zinc-300">数据说明</h2>
					<p className="mt-1">
						工具目录来自 AI Nav Hub 的 MIT 开源数据，仅整理公开名称、简介、链接与基础标签。工具功能、价格和可用区域以原站实时信息为准；积分不足、无法访问或信息过期时，请以原站说明为最终依据。
					</p>
				</section>
			</div>
		</>
	);
}
