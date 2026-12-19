"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IP_TOOLS } from "@/lib/ip/registry";

const ITEMS = [
	{ href: "/tools/ip/", label: "总览" },
	...IP_TOOLS.map((tool) => ({
		href: `/tools/ip/${tool.slug}/`,
		label: tool.title,
	})),
];

export function IpNav() {
	const pathname = usePathname().replace(/\/+$/, "") || "/";
	return (
		<nav
			aria-label="IP 检测导航"
			className="mb-6 flex gap-1 overflow-x-auto rounded-xl border border-black/10 bg-white p-1 dark:border-white/10 dark:bg-zinc-900"
		>
			{ITEMS.map((item) => {
				const normalized = item.href.replace(/\/+$/, "") || "/";
				const active = pathname === normalized;
				return (
					<Link
						key={item.href}
						href={item.href}
						aria-current={active ? "page" : undefined}
						className={`shrink-0 rounded-lg px-3 py-2 text-xs font-medium transition ${
							active
								? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
								: "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
						}`}
					>
						{item.label}
					</Link>
				);
			})}
		</nav>
	);
}
