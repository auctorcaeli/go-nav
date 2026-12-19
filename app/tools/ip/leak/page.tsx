import { LeakTool } from "@/components/ip/leak-tool";
import { createIpMetadata } from "@/lib/ip/metadata";

export const metadata = createIpMetadata({
	path: "/tools/ip/leak/",
	title: "WebRTC 泄露检测 - DNS 能力说明",
	description:
		"检测 WebRTC ICE 候选地址是否暴露公网或内网 IP，并与站点出口对比；明确说明当前 DNS 泄露检测能力边界。",
	keywords: ["WebRTC 泄露", "DNS 泄露", "STUN", "ICE 候选", "IP 隐私"],
});

export default function IpLeakPage() {
	return (
		<div className="grid gap-5">
			<header className="border-b border-black/10 pb-4 dark:border-white/10">
				<h1 className="text-2xl font-bold tracking-tight">WebRTC 与泄露检测</h1>
				<p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
					检测 WebRTC 在 STUN 协商中暴露的候选地址，并与当前站点出口比较。DNS 泄露需要权威 DNS 日志域，当前未假装实现。
				</p>
			</header>
			<LeakTool />
		</div>
	);
}
