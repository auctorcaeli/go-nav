"use client";

import { useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { BUTTON_CLASS, CARD_CLASS, Field, GHOST_BUTTON_CLASS, INPUT_CLASS, LABEL_CLASS } from "./tool-ui";

const SAMPLE = `# Markdown 预览

支持 **GFM** 表格、任务列表与 ~~删除线~~。

| 语法 | 说明 |
| --- | --- |
| \`# 标题\` | 一到六级标题 |
| \`- [x]\` | 任务列表 |

- [x] 支持表格
- [x] 支持任务列表
- [ ] 原始 HTML 默认不渲染（更安全）

> 引用块与 \`inline code\` 也都正常。

[Go Nav](https://8888023.xyz)
`;

const RENDERER = {
	h1: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
		<h1 {...props} className="mb-3 mt-4 text-2xl font-bold first:mt-0" />
	),
	h2: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
		<h2 {...props} className="mb-2.5 mt-5 text-xl font-bold first:mt-0" />
	),
	h3: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
		<h3 {...props} className="mb-2 mt-4 text-lg font-semibold first:mt-0" />
	),
	p: (props: React.HTMLAttributes<HTMLParagraphElement>) => (
		<p {...props} className="my-2 leading-7" />
	),
	ul: (props: React.HTMLAttributes<HTMLUListElement>) => (
		<ul {...props} className="my-2 list-disc space-y-1 pl-6" />
	),
	ol: (props: React.HTMLAttributes<HTMLOListElement>) => (
		<ol {...props} className="my-2 list-decimal space-y-1 pl-6" />
	),
	a: (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
		<a
			{...props}
			className="text-blue-600 underline underline-offset-2 dark:text-blue-400"
			target="_blank"
			rel="noreferrer noopener"
		/>
	),
	code: (props: React.HTMLAttributes<HTMLElement>) => (
		<code
			{...props}
			className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[0.85em] dark:bg-zinc-800"
		/>
	),
	pre: (props: React.HTMLAttributes<HTMLPreElement>) => (
		<pre
			{...props}
			className="my-3 overflow-auto rounded-lg bg-zinc-950 p-3 font-mono text-xs leading-5 text-zinc-100 dark:bg-black"
		/>
	),
	blockquote: (props: React.HTMLAttributes<HTMLQuoteElement>) => (
		<blockquote
			{...props}
			className="my-3 border-l-2 border-zinc-300 pl-3 text-zinc-600 dark:border-zinc-700 dark:text-zinc-400"
		/>
	),
	table: (props: React.HTMLAttributes<HTMLTableElement>) => (
		<div className="my-3 overflow-x-auto">
			<table {...props} className="w-full border-collapse text-sm" />
		</div>
	),
	th: (props: React.ThHTMLAttributes<HTMLTableCellElement>) => (
		<th
			{...props}
			className="border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-left font-semibold dark:border-zinc-700 dark:bg-zinc-800"
		/>
	),
	td: (props: React.TdHTMLAttributes<HTMLTableCellElement>) => (
		<td
			{...props}
			className="border border-zinc-200 px-2.5 py-1.5 dark:border-zinc-700"
		/>
	),
	hr: () => <hr className="my-4 border-zinc-200 dark:border-zinc-700" />,
};

export function MarkdownTool() {
	const [text, setText] = useState(SAMPLE);

	return (
		<div className="grid gap-4">
			<div className="grid gap-4 lg:grid-cols-2">
				<div className={CARD_CLASS}>
					<Field label="Markdown 源文">
						<textarea
							className={`${INPUT_CLASS} min-h-96 resize-y font-mono text-xs leading-5`}
							value={text}
							placeholder="# 在这里输入 Markdown"
							onChange={(event) => setText(event.target.value)}
						/>
					</Field>
					<div className="mt-3 flex flex-wrap gap-2">
						<button type="button" className={BUTTON_CLASS} onClick={() => setText(SAMPLE)}>
							恢复示例
						</button>
						<button type="button" className={GHOST_BUTTON_CLASS} onClick={() => setText("")}>
							清空
						</button>
					</div>
				</div>

				<div className={CARD_CLASS}>
					<div className="mb-2 flex items-center justify-between gap-2">
						<span className={LABEL_CLASS}>实时预览</span>
						<span className="text-[11px] text-zinc-500 dark:text-zinc-400">
							原始 HTML 不渲染
						</span>
					</div>
					<div className="min-h-96 text-sm text-zinc-800 dark:text-zinc-200">
						{text.trim() ? (
							<Markdown remarkPlugins={[remarkGfm]} components={RENDERER}>
								{text}
							</Markdown>
						) : (
							<p className="text-sm text-zinc-500 dark:text-zinc-400">左侧输入后这里实时渲染。</p>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}
