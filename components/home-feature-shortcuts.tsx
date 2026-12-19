import Link from "next/link";
import { FiArrowRight, FiCpu, FiGlobe, FiTool } from "react-icons/fi";

const ENTRIES = [
	{
		href: "/tools/",
		title: "在线工具箱",
		description: "数据转换、编码哈希、时间戳、二维码、网络诊断等 12 款工具",
		icon: FiTool,
		className:
			"border-sky-200 bg-sky-50/80 hover:border-sky-400 dark:border-sky-500/20 dark:bg-sky-500/10",
		iconClassName:
			"bg-sky-600 text-white dark:bg-sky-400 dark:text-zinc-950",
	},
	{
		href: "/ai/",
		title: "AI 工具导航",
		description: "7,628 款 AI 工具，按 12 个真实工作场景筛选",
		icon: FiCpu,
		className:
			"border-violet-200 bg-violet-50/80 hover:border-violet-400 dark:border-violet-500/20 dark:bg-violet-500/10",
		iconClassName:
			"bg-violet-600 text-white dark:bg-violet-400 dark:text-zinc-950",
	},
	{
		href: "/tools/ip/",
		title: "IP 与隐私检测",
		description: "出口 IP、归属质量、浏览器指纹、WebRTC 泄露与近似风险",
		icon: FiGlobe,
		className:
			"border-emerald-200 bg-emerald-50/80 hover:border-emerald-400 dark:border-emerald-500/20 dark:bg-emerald-500/10",
		iconClassName:
			"bg-emerald-600 text-white dark:bg-emerald-400 dark:text-zinc-950",
	},
];

export function HomeFeatureShortcuts({ padding = "8px" }: { padding?: string }) {
	return (
		<section
			aria-label="本站功能入口"
			className="mb-3"
			style={{ padding: `0 ${padding} 8px ${padding}` }}
		>
			<div className="mb-2 flex items-center justify-between gap-3">
				<h2 className="text-sm font-semibold text-default-700">本站新功能</h2>
				<span className="text-[11px] text-default-400">
					工具箱 · AI 导航 · IP 检测
				</span>
			</div>
			<div className="grid gap-3 md:grid-cols-3">
				{ENTRIES.map((entry) => {
					const Icon = entry.icon;
					return (
						<Link
							key={entry.href}
							href={entry.href}
							className={`group flex items-center gap-3 rounded-xl border p-3 transition hover:-translate-y-0.5 hover:shadow-sm motion-reduce:transform-none ${entry.className}`}
						>
							<span
								className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${entry.iconClassName}`}
							>
								<Icon aria-hidden size={20} />
							</span>
							<span className="min-w-0 flex-1">
								<span className="block text-sm font-semibold">{entry.title}</span>
								<span className="mt-0.5 block text-[11px] leading-5 text-default-500">
									{entry.description}
								</span>
							</span>
							<FiArrowRight
								aria-hidden
								className="shrink-0 text-default-400 transition group-hover:translate-x-0.5"
							/>
						</Link>
					);
				})}
			</div>
		</section>
	);
}
