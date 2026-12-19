import Link from "next/link";
import type { ReactNode } from "react";
import type { ToolMeta } from "@/lib/tools/registry";
import { ToolMemory } from "./tool-memory";

/** 单个工具页的外壳：返回工具箱 + 标题描述 + 内容 */
export function ToolShell({ tool, children }: { tool: ToolMeta; children: ReactNode }) {
	return (
		<div className="grid gap-4">
			<nav className="text-sm text-zinc-500 dark:text-zinc-400">
				<Link href="/tools/" className="hover:text-zinc-900 dark:hover:text-zinc-100">
					工具箱
				</Link>
				<span aria-hidden="true"> / </span>
				<span className="text-zinc-800 dark:text-zinc-200">{tool.title}</span>
			</nav>

			<header className="border-b border-black/10 pb-4 dark:border-white/10">
				<p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
					{tool.category} · {tool.local ? "本地运行" : "云端处理"}
				</p>
				<h1 className="mt-1 text-2xl font-bold tracking-tight">{tool.title}</h1>
				<p className="mt-1.5 max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
					{tool.description}
				</p>
			</header>

			<ToolMemory tool={tool.name}>{children}</ToolMemory>

			<p className="text-xs text-zinc-500 dark:text-zinc-400">
				{tool.local
					? "所有计算都在你的浏览器本地完成，输入内容不会上传到服务器。"
					: "此工具需要访问同源 API 或 KV，数据处理边界见页面说明。"}
			</p>
		</div>
	);
}
