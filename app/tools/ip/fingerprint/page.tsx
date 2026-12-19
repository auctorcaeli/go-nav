import { FingerprintTool } from "@/components/ip/fingerprint-tool";
import { createIpMetadata } from "@/lib/ip/metadata";

export const metadata = createIpMetadata({
	path: "/tools/ip/fingerprint/",
	title: "浏览器指纹检测 - 本地 SHA-256",
	description:
		"查看 User-Agent、屏幕、语言、时区、WebGL 和 Canvas 等公开浏览器特征，并在本地生成 SHA-256 指纹摘要。",
	keywords: ["浏览器指纹", "Canvas 指纹", "WebGL", "User-Agent", "隐私检测"],
});

export default function IpFingerprintPage() {
	return (
		<div className="grid gap-5">
			<header className="border-b border-black/10 pb-4 dark:border-white/10">
				<h1 className="text-2xl font-bold tracking-tight">浏览器指纹</h1>
				<p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
					汇总浏览器主动暴露的公开特征并在本地计算 SHA-256 摘要。窗口尺寸和部分状态会随环境变化，摘要不应被当作身份证号。
				</p>
			</header>
			<FingerprintTool />
		</div>
	);
}
