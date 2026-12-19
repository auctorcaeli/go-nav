import Link from "next/link";
import { createIpMetadata } from "@/lib/ip/metadata";
import { IP_TOOLS } from "@/lib/ip/registry";

export const metadata = createIpMetadata({
	path: "/tools/ip/",
	title: "IP 检测与隐私诊断工具",
	description:
		"免费检测出口 IP、IP 归属与质量、浏览器指纹、WebRTC 泄露和 IP 风险线索，所有说明与数据来源透明可核对。",
	keywords: [
		"IP 检测",
		"我的 IP",
		"IP 归属地",
		"浏览器指纹",
		"WebRTC 泄露",
		"IP 风险查询",
	],
});

export default function IpToolsPage() {
	return (
		<div className="grid gap-8">
			<section className="border-b border-black/10 pb-5 dark:border-white/10">
				<p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
					Go Nav · IP 检测
				</p>
				<h1 className="mt-1 text-3xl font-bold tracking-tight">IP 与浏览器隐私检测</h1>
				<p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
					共 5 个专项工具：出口 IP 对比、IP 归属与质量、浏览器指纹、WebRTC 泄露和近似风险线索。公开数据源与检测边界都会直接写清楚。
				</p>
			</section>

			<section className="grid gap-3 sm:grid-cols-2">
				{IP_TOOLS.map((tool) => (
					<Link
						key={tool.slug}
						href={`/tools/ip/${tool.slug}/`}
						className="group rounded-xl border border-black/10 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md motion-reduce:transform-none dark:border-white/10 dark:bg-zinc-900 dark:hover:border-zinc-600"
					>
						<div className="flex items-start justify-between gap-3">
							<h2 className="text-base font-semibold">{tool.title}</h2>
							<span className="text-zinc-400 transition group-hover:translate-x-0.5">
								→
							</span>
						</div>
						<p className="mt-2 text-xs leading-5 text-zinc-600 dark:text-zinc-400">
							{tool.label}
						</p>
					</Link>
				))}
			</section>

			<section className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-6 text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
				公网 IP 查询会请求 ipwho.is、GeoJS 和公开 RDAP 数据。浏览器指纹与 WebRTC 检测在本地完成；WebRTC 检测会连接 Cloudflare 公共 STUN 服务。高精度商业风控接口不公开，相关页面只提供明确标注的近似线索。
			</section>
		</div>
	);
}
