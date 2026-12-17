/**
 * 统一解析站点对外访问的 origin。
 * 优先级：NEXT_PUBLIC_SITE_URL > SITE_URL > Cloudflare 测试地址。
 * 正式域名确定后只需配置环境变量，无需改代码。
 */
const FALLBACK_SITE_URL = "https://go-nav-m0.go-nav.workers.dev";

export function getSiteUrl(): string {
	const raw =
		process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || FALLBACK_SITE_URL;
	try {
		return new URL(raw).origin;
	} catch {
		return FALLBACK_SITE_URL;
	}
}
