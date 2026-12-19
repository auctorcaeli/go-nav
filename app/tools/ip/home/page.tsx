import { EgressComparison } from "@/components/ip/egress-comparison";
import { createIpMetadata } from "@/lib/ip/metadata";

export const metadata = createIpMetadata({
	path: "/tools/ip/home/",
	title: "出口 IP 对比 - 检查代理与分流",
	description:
		"对比本站边缘、ipwho.is 与 GeoJS 看到的当前出口 IP，判断是否存在代理分流或多个出口地址。",
	keywords: ["出口 IP", "我的公网 IP", "代理检测", "IP 分流", "IPv4", "IPv6"],
});

export default function IpHomePage() {
	return (
		<div className="grid gap-5">
			<header className="border-b border-black/10 pb-4 dark:border-white/10">
				<h1 className="text-2xl font-bold tracking-tight">出口 IP 对比</h1>
				<p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
					从三个独立观测点读取当前出口 IP。若结果不一致，可能说明浏览器使用代理、分流规则、双栈优先路径或不同站点的负载均衡。
				</p>
			</header>
			<EgressComparison />
		</div>
	);
}
