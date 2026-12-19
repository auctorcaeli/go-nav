import Link from "next/link";
import { ThemeToggle } from "@/components/tools/theme-toggle";

export default function AiLayout({ children }: { children: React.ReactNode }) {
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
							href="/ai/"
							className="text-sm font-medium text-zinc-900 dark:text-zinc-100"
						>
							AI 导航
						</Link>
						<Link
							href="/tools/"
							className="text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
						>
							工具箱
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

			<footer className="border-t border-black/10 py-5 text-center text-xs leading-5 text-zinc-500 dark:border-white/10 dark:text-zinc-400">
				AI 工具仅作公开索引，点击后前往第三方站点 · 数据来源 AI Nav Hub
			</footer>
		</div>
	);
}
