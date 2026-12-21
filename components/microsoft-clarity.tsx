"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

const DEFAULT_CLARITY_PROJECT_ID = "zwhmp0b7mm";

declare global {
	interface Window {
		clarity?: (...args: unknown[]) => void;
	}
}

function isClarityExcluded(pathname: string) {
	return (
		pathname === "/admin" ||
		pathname.startsWith("/admin/") ||
		pathname === "/access" ||
		pathname.startsWith("/api/") ||
		(pathname.startsWith("/tools/") && pathname !== "/tools/")
	);
}

/**
 * Microsoft Clarity：只加载公开页面；后台、API、访问授权页和具体工具页不加载。
 * 使用 lazyOnload，避免和首屏 LCP 图片竞争网络与主线程。
 */
export function MicrosoftClarity() {
	const pathname = usePathname() || "/";
	const projectId =
		process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID?.trim() ||
		DEFAULT_CLARITY_PROJECT_ID;
	const excluded = isClarityExcluded(pathname);

	useEffect(() => {
		if (excluded && typeof window !== "undefined" && window.clarity) {
			window.clarity("stop");
		}
	}, [excluded]);

	if (!projectId || excluded) return null;

	return (
		<Script id="microsoft-clarity" strategy="lazyOnload">
			{`(function(c,l,a,r,i,t,y){
    if(c[a])return;
    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i+"?ref=bwt";
    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", "${projectId}");`}
		</Script>
	);
}
