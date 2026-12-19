"use client";

import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
	type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { SiteIcon } from "@/components/site-icon";
import { trackClick } from "@/lib/client/track-click";

interface SearchSite {
	id?: string;
	title: string;
	description?: string;
	url: string;
	icon?: string;
	categoryId: string;
	categoryName: string;
}

interface StaticEntry {
	title: string;
	subtitle: string;
	href: string;
	keywords: string[];
}

/** 站内固定入口（M2 接入工具 / AI / IP 页面后在此追加）。 */
const STATIC_ENTRIES: StaticEntry[] = [
	{
		title: "首页",
		subtitle: "导航首页",
		href: "/",
		keywords: ["home", "shouye", "导航", "首页"],
	},
	{
		title: "在线工具箱",
		subtitle: "9 款浏览器本地工具",
		href: "/tools/",
		keywords: ["tools", "tool", "工具箱", "工具", "gongjuxiang"],
	},
	{
		title: "AI 工具导航",
		subtitle: "12 个场景筛选",
		href: "/ai/",
		keywords: ["ai", "人工智能", "导航", "场景", "changjing"],
	},
	{
		title: "IP 检测工具",
		subtitle: "出口 IP、归属、指纹、泄露与风险",
		href: "/tools/ip/",
		keywords: ["ip", "ip检测", "指纹", "webrtc", "隐私", "风控"],
	},
];

const MAX_RESULTS = 20;

function isEditableTarget(target: EventTarget | null): boolean {
	const el = target as HTMLElement | null;
	if (!el) return false;
	const tag = el.tagName;
	return (
		tag === "INPUT" ||
		tag === "TEXTAREA" ||
		tag === "SELECT" ||
		el.isContentEditable === true
	);
}

/**
 * 全局命令面板：`/` 或 `Ctrl/Cmd + K` 唤起，搜索全站导航数据。
 * 数据在首次打开时从 /api/search 拉取，不增加首屏体积。
 */
export function CommandPalette() {
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [sites, setSites] = useState<SearchSite[] | null>(null);
	const [loading, setLoading] = useState(false);
	const [activeIndex, setActiveIndex] = useState(0);
	const inputRef = useRef<HTMLInputElement>(null);
	const listRef = useRef<HTMLDivElement>(null);

	const close = useCallback(() => {
		setOpen(false);
		setQuery("");
		setActiveIndex(0);
	}, []);

	// 全局快捷键
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			const isCommandK =
				(event.metaKey || event.ctrlKey) &&
				event.key.toLowerCase() === "k";
			const isSlash =
				event.key === "/" && !isEditableTarget(event.target);

			if (isCommandK || isSlash) {
				event.preventDefault();
				setOpen((prev) => !prev);
				return;
			}
			if (event.key === "Escape") {
				setOpen(false);
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, []);

	// 打开时拉取索引（只拉一次）
	useEffect(() => {
		// 注意：依赖里不能放 loading，否则 setLoading 触发重跑时
		// 会立刻 cancel 掉上一次仍在进行的请求，导致索引永远停在加载中。
		if (!open || sites !== null) return;
		let cancelled = false;
		setLoading(true);
		fetch("/api/search/")
			.then((res) => (res.ok ? res.json() : { sites: [] }))
			.then((data: { sites?: SearchSite[] }) => {
				if (!cancelled) setSites(Array.isArray(data.sites) ? data.sites : []);
			})
			.catch(() => {
				if (!cancelled) setSites([]);
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});
		return () => {
			cancelled = true;
		};
	}, [open, sites]);

	// 打开后聚焦输入框
	useEffect(() => {
		if (open) {
			const id = window.setTimeout(() => inputRef.current?.focus(), 30);
			return () => window.clearTimeout(id);
		}
		return undefined;
	}, [open]);

	const results = useMemo(() => {
		const keyword = query.trim().toLowerCase();
		const tokens = keyword.split(/\s+/).filter(Boolean);

		const staticMatches = STATIC_ENTRIES.filter((entry) => {
			if (tokens.length === 0) return true;
			const searchable = [
				entry.title,
				entry.subtitle,
				...entry.keywords,
			]
				.join(" ")
				.toLowerCase();
			return tokens.every((token) => searchable.includes(token));
		}).map((entry) => ({
			kind: "page" as const,
			key: `page:${entry.href}`,
			title: entry.title,
			subtitle: entry.subtitle,
			href: entry.href,
			site: null as SearchSite | null,
			score: 0,
		}));

		if (!sites) return staticMatches;

		const siteMatches = sites
			.map((site) => {
				if (!keyword) return null;
				const title = site.title.toLowerCase();
				const desc = (site.description || "").toLowerCase();
				const category = site.categoryName.toLowerCase();
				let score = -1;
				if (title === keyword) score = 100;
				else if (title.startsWith(keyword)) score = 80;
				else if (title.includes(keyword)) score = 60;
				else if (category.includes(keyword)) score = 40;
				else if (desc.includes(keyword)) score = 20;
				return score < 0 ? null : { site, score };
			})
			.filter((item): item is { site: SearchSite; score: number } => item !== null)
			.sort((a, b) => b.score - a.score)
			.slice(0, MAX_RESULTS)
			.map(({ site, score }) => ({
				kind: "site" as const,
				key: `site:${site.url}`,
				title: site.title,
				subtitle: site.categoryName,
				href: site.url,
				site,
				score,
			}));

		return keyword ? [...staticMatches, ...siteMatches] : staticMatches;
	}, [query, sites]);

	useEffect(() => {
		setActiveIndex(0);
	}, [query]);

	// 保证激活项可见
	useEffect(() => {
		if (!open) return;
		const list = listRef.current;
		if (!list) return;
		const node = list.children[activeIndex] as HTMLElement | undefined;
		node?.scrollIntoView({ block: "nearest" });
	}, [activeIndex, open, results.length]);

	const openResult = useCallback(
		(index: number) => {
			const item = results[index];
			if (!item) return;
			if (item.kind === "page") {
				window.location.href = item.href;
			} else {
				trackClick({
					kind: "command",
					title: item.title,
					url: item.href,
				});
				window.open(item.href, "_blank", "noopener,noreferrer");
			}
			close();
		},
		[close, results],
	);

	const handleInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
		if (event.key === "ArrowDown") {
			event.preventDefault();
			setActiveIndex((prev) =>
				results.length === 0 ? 0 : (prev + 1) % results.length,
			);
		} else if (event.key === "ArrowUp") {
			event.preventDefault();
			setActiveIndex((prev) =>
				results.length === 0
					? 0
					: (prev - 1 + results.length) % results.length,
			);
		} else if (event.key === "Enter") {
			event.preventDefault();
			openResult(activeIndex);
		} else if (event.key === "Escape") {
			event.preventDefault();
			close();
		}
	};

	if (!open) return null;

	return (
		<div
			role="dialog"
			aria-modal="true"
			aria-label="命令面板"
			className="fixed inset-0 z-[100] flex items-start justify-center bg-black/40 px-4 pt-[12vh] backdrop-blur-sm"
			onMouseDown={(event) => {
				if (event.target === event.currentTarget) close();
			}}
		>
			<div className="w-full max-w-xl overflow-hidden rounded-xl border border-black/10 bg-white shadow-2xl dark:border-white/10 dark:bg-zinc-900">
				<div className="flex items-center gap-2 border-b border-black/8 px-3 dark:border-white/10">
					<span aria-hidden className="text-sm text-zinc-400">
						⌘K
					</span>
					<input
						ref={inputRef}
						value={query}
						onChange={(event) => setQuery(event.target.value)}
						onKeyDown={handleInputKeyDown}
						placeholder="搜索网站、分类，或输入命令…"
						aria-label="命令面板搜索框"
						className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-zinc-400"
					/>
					{kbd("Esc", close)}
				</div>

				<div
					ref={listRef}
					role="listbox"
					aria-label="命令面板结果"
					className="max-h-[50vh] overflow-y-auto p-1.5"
				>
					{loading ? (
						<div className="px-3 py-6 text-center text-sm text-zinc-500">
							加载站点索引…
						</div>
					) : results.length === 0 ? (
						<div className="px-3 py-6 text-center text-sm text-zinc-500">
							没有匹配的结果
						</div>
					) : (
						results.map((item, index) => (
							<button
								key={item.key}
								type="button"
								role="option"
								aria-selected={index === activeIndex}
								onMouseEnter={() => setActiveIndex(index)}
								onClick={() => openResult(index)}
								className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left ${
									index === activeIndex
										? "bg-zinc-100 dark:bg-zinc-800"
										: ""
								}`}
							>
								{item.site ? (
									<SiteIcon
										site={item.site}
										size={28}
										className="text-xs!"
										textClassName="text-xs!"
										initialClassName="text-[11px]!"
									/>
								) : (
									<span
										aria-hidden
										className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-zinc-100 text-xs dark:bg-zinc-800"
									>
										{item.title.charAt(0)}
									</span>
								)}
								<span className="min-w-0 flex-1">
									<span className="block truncate text-sm font-medium">
										{item.title}
									</span>
									{item.subtitle ? (
										<span className="block truncate text-xs text-zinc-500">
											{item.subtitle}
										</span>
									) : null}
								</span>
								<span className="shrink-0 text-xs text-zinc-400">
									{item.kind === "page" ? "页面" : "打开"}
								</span>
							</button>
						))
					)}
				</div>

				<div className="flex items-center gap-3 border-t border-black/8 px-3 py-2 text-[11px] text-zinc-500 dark:border-white/10">
					<span>↑↓ 选择</span>
					<span>Enter 打开</span>
					<span>Esc 关闭</span>
					<span className="ml-auto">
						{sites ? `${sites.length} 个站点` : "索引未加载"}
					</span>
				</div>
			</div>
		</div>
	);
}

function kbd(label: string, onClear: () => void) {
	return (
		<button
			type="button"
			onClick={onClear}
			className="shrink-0 rounded border border-black/10 px-1.5 py-0.5 text-[10px] text-zinc-500 hover:bg-zinc-100 dark:border-white/10 dark:hover:bg-zinc-800"
		>
			{label}
		</button>
	);
}
