import { IpLookupPanel } from "@/components/ip/ip-lookup-panel";
import { createIpMetadata } from "@/lib/ip/metadata";

export const metadata = createIpMetadata({
	path: "/tools/ip/quality/",
	title: "IP 质量与归属查询 - ASN、RDAP",
	description:
		"查询任意公网 IP 或当前 IP 的国家城市、ASN、运营商、时区和 RDAP 注册信息，并展示公开数据完整度。",
	keywords: ["IP 归属地", "IP 质量", "ASN 查询", "RDAP", "Whois 查询"],
});

export default function IpQualityPage() {
	return (
		<div className="grid gap-5">
			<header className="border-b border-black/10 pb-4 dark:border-white/10">
				<h1 className="text-2xl font-bold tracking-tight">IP 质量与归属</h1>
				<p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
					通过 ipwho.is、GeoJS 和公开 RDAP 查询 IP 基础画像，并给出公开数据完整度。该分数不冒充安全评分或商业风控等级。
				</p>
			</header>
			<IpLookupPanel mode="quality" />
		</div>
	);
}
