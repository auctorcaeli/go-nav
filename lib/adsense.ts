/**
 * Google AdSense Publisher ID 读取。
 * 未配置时返回 null，站点不加载任何 AdSense 脚本（符合"AdSense 暂无"状态）。
 * 配置方式：环境变量 NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-xxxxxxxxxxxxxxxx
 */
const ADSENSE_ID_PATTERN = /^ca-pub-\d{10,20}$/;

export function getAdsenseClientId(): string | null {
	const raw = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "";
	const value = raw.trim();
	return ADSENSE_ID_PATTERN.test(value) ? value : null;
}
