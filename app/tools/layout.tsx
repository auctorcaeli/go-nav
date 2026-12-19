import Link from "next/link";
import { ThemeToggle } from "@/components/tools/theme-toggle";

/** 工具区轻量顶栏：不复用整站 SiteShell，避免把首页结构带进来 */
export default function ToolsLayout({ children }: { children: React.ReactNode }) {
	return (
		<div className="flex min-h-full flex-col">
			<header className="sticky top-0 z-40 border-b border-black/10 bg-white/85 backdrop-blur dark:border-white/10 dark:bg-zinc-950/85">
				<div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
					<div className="flex items-center gap-3">
						<Link href="/" className="text-sm font-bold tracking-tight">
							Go Nav
						</Link>
						<span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">
							|
						</span>
						<Link
							href="/tools/"
							className="text-sm font-medium text-zinc-900 dark:text-zinc-100"
						>
							工具箱
						</Link>
						<Link
							href="/ai/"
							className="text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
						>
							AI 导航
						</Link>
					</div>
					<nav className="flex items-center gap-2">
						<Link
							href="/"
							className="rounded-lg border border-black/10 px-3 py-1.5 text-sm transition hover:bg-zinc-50 dark:border-white/10 dark:hover:bg-zinc-800"
						>
							导航首页
						</Link>
						<ThemeToggle />
					</nav>
				</div>
			</header>

			<main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>

			<footer className="border-t border-black/10 py-5 text-center text-xs text-zinc-500 dark:border-white/10 dark:text-zinc-400">
				在线工具箱与 IP 检测 · 各工具的本地处理与联网边界以页面说明为准
			</footer>
		</div>
	);
}
