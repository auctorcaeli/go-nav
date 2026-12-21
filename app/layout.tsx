import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getNav } from "@/lib/config";
import { getSiteUrl } from "@/lib/site-url";
import { AdSenseScript } from "@/components/adsense-script";
import { MicrosoftClarity } from "@/components/microsoft-clarity";
import { CommandPalette } from "@/components/command-palette";
import { ThemeProvider } from "@/components/theme-provider";
import { AppToastProvider } from "@/components/app-toast-provider";
import { FocusRingGuard } from "@/components/focus-ring-guard";
import { PageNavigationProvider } from "@/components/page-navigation";

const isHtmlDeployment =
	(process.env.BUILD_MODE || "server").toLowerCase() === "html";

export const viewport: Viewport = {
	width: "device-width",
	initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
	if (isHtmlDeployment) {
		return {
			title: "Go Nav",
			description: "Go Nav HTML runtime configuration",
		};
	}

	const nav = await getNav();
	const other: Metadata["other"] = {};
	if (nav.copyright) {
		other.copyright = nav.copyright;
	}
	// Google Search Console 站点验证（HTML 标记方式）
	other["google-site-verification"] =
		"GjpND7QcUZWupSZPKvtOGGXg6cBSHRhOS_vNHW5TTgM";

	const siteUrl = getSiteUrl();

	return {
		metadataBase: new URL(siteUrl),
		title: nav.title,
		description: nav.description,
		keywords: nav.keywords,
		authors: nav.author ? [{ name: nav.author }] : undefined,
		icons: nav.favicon ? { icon: nav.favicon } : undefined,
		manifest: "/manifest.webmanifest",
		alternates: { canonical: "/" },
		openGraph: {
			type: "website",
			locale: "zh_CN",
			url: siteUrl,
			siteName: nav.title,
			title: nav.title,
			description: nav.description,
			images: nav.logo ? [{ url: nav.logo }] : undefined,
		},
		twitter: {
			card: "summary",
			title: nav.title,
			description: nav.description,
		},
		robots:
			nav.accessProtection?.enabled === true
				? { index: false, follow: false }
				: undefined,
		other: Object.keys(other).length > 0 ? other : undefined,
	};
}

/**
 * 生成阻塞式主题初始化脚本，在页面渲染前同步执行，避免闪白
 */
function getThemeScript(mode: string) {
	// 此脚本会被注入到 <head> 中同步执行
	return `(function(){
  var m="${mode}";
  var d=document.documentElement;
  function apply(dark){
    if(dark){d.classList.add("dark");d.style.colorScheme="dark"}
    else{d.classList.remove("dark");d.style.colorScheme="light"}
  }
  if(m==="dark"){apply(true)}
  else if(m==="light"){apply(false)}
  else{apply(window.matchMedia("(prefers-color-scheme:dark)").matches)}
})()`;
}

function getScrollRestorationScript() {
	return `(function(){
  try{
    if("scrollRestoration" in window.history){
      window.history.scrollRestoration="manual";
    }
  }catch(_e){}
})()`;
}

export default async function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	const themeMode = isHtmlDeployment
		? "system"
		: ((await getNav()).themeMode ?? "light");
	return (
		<html lang="zh-CN" className="h-full antialiased" suppressHydrationWarning>
			<head>
				<script
					dangerouslySetInnerHTML={{ __html: getScrollRestorationScript() }}
				/>
				<script
					dangerouslySetInnerHTML={{ __html: getThemeScript(themeMode) }}
				/>
			</head>
			<body className="min-h-full flex flex-col">
								<ThemeProvider mode={themeMode}>
										<FocusRingGuard />
										<PageNavigationProvider>{children}</PageNavigationProvider>
										<AdSenseScript />
										<MicrosoftClarity />
								<CommandPalette />
								<AppToastProvider />
								</ThemeProvider>
						</body>
		</html>
	);
}
