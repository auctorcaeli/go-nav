import Script from "next/script";
import { getAdsenseClientId } from "@/lib/adsense";

/**
 * AdSense 脚本加载器：仅当配置了 NEXT_PUBLIC_ADSENSE_CLIENT 时才注入。
 * go-nav 原生广告位（ads/showAds/adsAspectRatio）保持不变，AdSense 作为额外汇总。
 */
export function AdSenseScript() {
	const clientId = getAdsenseClientId();
	if (!clientId) return null;

	return (
		<Script
			id="adsense-loader"
			strategy="afterInteractive"
			src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${clientId}`}
			crossOrigin="anonymous"
		/>
	);
}
