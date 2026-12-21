"use client";

import { useEffect, useState } from "react";
import { FiExternalLink } from "react-icons/fi";
import type { AiTool } from "@/lib/ai/catalog";
import { trackClick } from "@/lib/client/track-click";

const ICON_COLORS = [
	"bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
	"bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
	"bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
	"bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
	"bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
];
const PRICING_CLASS: Record<string, string> = {
	完全免费:
		"bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
	开源免费: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
	免费额度: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
	付费订阅: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
};

function colorForName(name: string) {
	let hash = 0;
	for (const char of name) hash = (hash * 31 + char.codePointAt(0)!) | 0;
	return ICON_COLORS[Math.abs(hash) % ICON_COLORS.length];
}

function AiToolIcon({ tool }: { tool: AiTool }) {
	const fallback = tool.domain
		? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(tool.domain)}&sz=128`
		: "";
	const initialSource = tool.icon || fallback;
	const [source, setSource] = useState(initialSource);

	useEffect(() => {
		setSource(tool.icon || fallback);
	}, [fallback, tool.icon]);

	return (
		<span
			aria-hidden
			className={`flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl font-semibold ${colorForName(tool.name)}`}
		>
			{source ? (
				// eslint-disable-next-line @next/next/no-img-element
				<img
					src={source}
					alt=""
					width={40}
					height={40}
					className="h-full w-full object-contain"
					loading="lazy"
					decoding="async"
					onError={() => {
						if (fallback && source !== fallback) setSource(fallback);
						else setSource("");
					}}
				/>
			) : (
				<span>{tool.name.trim().charAt(0).toUpperCase() || "AI"}</span>
			)}
		</span>
	);
}

export function AiToolCard({
	tool,
	trackPath,
}: {
	tool: AiTool;
	trackPath?: string;
}) {
	const pricingClass =
		PRICING_CLASS[tool.pricing] ||
		"bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300";
	const track = () =>
		trackClick({
			kind: "ai",
			path: trackPath,
			title: tool.name,
			url: tool.url,
			siteId: tool.id,
			categoryId: tool.category,
		});

	return (
		<a
			href={tool.url}
			target="_blank"
			rel="noopener noreferrer nofollow"
			onClick={track}
			onAuxClick={(event) => {
				if (event.button === 1) track();
			}}
			className="group flex h-full flex-col rounded-xl border border-black/10 bg-white p-4 transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 motion-reduce:transform-none dark:border-white/10 dark:bg-zinc-900 dark:hover:border-zinc-600"
		>
			<div className="flex items-start gap-3">
				<AiToolIcon tool={tool} />
				<div className="min-w-0 flex-1">
					<div className="flex items-start justify-between gap-2">
						<h3 className="line-clamp-1 text-sm font-semibold leading-5">
							{tool.name}
						</h3>
						<FiExternalLink
							aria-hidden
							className="mt-0.5 shrink-0 text-zinc-400 transition group-hover:text-zinc-700 dark:group-hover:text-zinc-200"
						/>
					</div>
					<p className="mt-0.5 line-clamp-1 text-[11px] text-zinc-400 dark:text-zinc-500">
						{tool.domain}
					</p>
				</div>
			</div>

			<p className="mt-3 line-clamp-3 min-h-[3.75rem] text-xs leading-5 text-zinc-600 dark:text-zinc-400">
				{tool.description}
			</p>

			<div className="mt-3 flex flex-wrap gap-1.5 pt-1">
				{tool.featured ? (
					<span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
						精选
					</span>
				) : null}
				<span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
					{tool.category}
				</span>
				<span
					className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${pricingClass}`}
				>
					{tool.pricing}
				</span>
				{tool.source_count >= 3 ? (
					<span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
						{tool.source_count} 个来源收录
					</span>
				) : null}
			</div>
		</a>
	);
}

export function AiLoadingGrid({ count = 6 }: { count?: number }) {
	return (
		<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="正在加载 AI 工具">
			{Array.from({ length: count }, (_, index) => (
				<div
					key={index}
					className="h-44 animate-pulse rounded-xl border border-black/10 bg-zinc-100/70 motion-reduce:animate-none dark:border-white/10 dark:bg-zinc-900"
				/>
			))}
		</div>
	);
}
