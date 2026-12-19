import { IpLookupPanel } from "@/components/ip/ip-lookup-panel";
import { createIpMetadata } from "@/lib/ip/metadata";

export const metadata = createIpMetadata({
	path: "/tools/ip/reputation/",
	title: "IP 风险近似判断 - 明确标注来源",
	description:
		"结合公开归属信息、多源一致性和可选信誉数据源给出 IP 风险近似线索，不冒充高精度商业风控结论。",
	keywords: ["IP 风险查询", "IP 信誉", "代理检测", "滥用检测", "IP 风控"],
});

export default function IpReputationPage() {
	return (
		<div className="grid gap-5">
			<header className="border-b border-black/10 pb-4 dark:border-white/10">
				<h1 className="text-2xl font-bold tracking-tight">IP 风险近似判断</h1>
				<p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
					用公开归属信息和可选 AbuseIPDB、GreyNoise、IP2Location 数据给出近似线索。未配置外部 Key 时会明确显示能力缺口，不把“没有异常标记”写成“绝对安全”。
				</p>
			</header>
			<IpLookupPanel mode="reputation" />
		</div>
	);
}
