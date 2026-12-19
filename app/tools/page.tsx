import type { Metadata } from "next";
import Link from "next/link";
import { getSiteUrl } from "@/lib/site-url";
import { TOOLS, type ToolMeta } from "@/lib/tools/registry";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
	title: "在线工具箱",
	description:
		"免费在线开发与文本工具：数据互转、时间戳、颜色转换、JWT 解码、Markdown 预览、文本对比、二维码生成，全部在浏览器本地运行。",
	keywords: ["在线工具", "开发工具", "json工具", "时间戳转换", "二维码生成", "markdown预览"],
	alternates: { canonical: "/tools/" },
	openGraph: {
		type: "website",
		locale: "zh_CN",
		url: `${siteUrl}/tools/`,
		siteName: "Go Nav",
		title: "在线工具箱",
		description:
			"免费在线开发与文本工具，全部在浏览器本地运行，不上传你的输入内容。",
	},
	twitter: {
		card: "summary",
		title: "在线工具箱",
		description: "免费在线开发与文本工具，浏览器本地运行。",
	},
};

const CATEGORY_ORDER = ["开发", "文本", "安全", "网络"] as const;

function groupByCategory(list: ToolMeta[]) {
	return CATEGORY_ORDER.map((category) => ({
		category,
		items: list.filter((tool) => tool.category === category),
	})).filter((group) => group.items.length > 0);
}

function ToolCard({ tool }: { tool: ToolMeta }) {
	const available = tool.status === "available";

	const body = (
		<>
			<div className="flex items-start justify-between gap-2">
				<h3 className="text-sm font-semibold leading-5">{tool.title}</h3>
				<span
					className={
						available
							? "shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
							: "shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
					}
				>
					{available ? "可用" : "敬请期待"}
				</span>
			</div>
			<p className="mt-1.5 text-xs leading-5 text-zinc-600 dark:text-zinc-400">
				{tool.description}
			</p>
			<p className="mt-2 text-[11px] text-zinc-400 dark:text-zinc-500">
				{tool.keywords.slice(0, 4).join(" · ")}
			</p>
		</>
	);

	const className =
		"block h-full rounded-xl border border-black/10 bg-white p-4 transition hover:border-zinc-300 hover:shadow-sm dark:border-white/10 dark:bg-zinc-900 dark:hover:border-zinc-600";

	return available ? (
		<Link href={`/tools/${tool.name}/`} className={className}>
			{body}
		</Link>
	) : (
		<div className={`${className} opacity-70`}>{body}</div>
	);
}

export default function ToolsPage() {
	const available = TOOLS.filter((tool) => tool.status === "available");
	const planned = TOOLS.filter((tool) => tool.status === "planned");

	return (
		<div className="grid gap-8">
			<section className="border-b border-black/10 pb-5 dark:border-white/10">
				<p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
					Go Nav · 工具箱
				</p>
				<h1 className="mt-1 text-3xl font-bold tracking-tight">在线工具箱</h1>
				<p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
					{available.length} 款工具已可用，全部在浏览器本地运行，不上传你的输入内容。
					另有 {planned.length} 款在开发中。
				</p>
			</section>

			{groupByCategory(available).map((group) => (
				<section key={group.category}>
					<h2 className="mb-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
						{group.category}
					</h2>
					<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{group.items.map((tool) => (
							<ToolCard key={tool.name} tool={tool} />
						))}
					</div>
				</section>
			))}

			<section>
				<h2 className="mb-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">开发中</h2>
				<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{planned.map((tool) => (
						<ToolCard key={tool.name} tool={tool} />
					))}
				</div>
			</section>
		</div>
	);
}
