import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getNav, getWebsiteData } from "@/lib/config";
import { getSiteUrl } from "@/lib/site-url";
import {
	collectSiteDetailEntries,
	findSiteDetailEntryBySlug,
} from "@/lib/site-detail";
import { readSiteAccessStatus } from "@/lib/server/site-access-request";

interface SiteDetailRouteProps {
	params: Promise<{ slug: string }>;
}

const STATIC_PLACEHOLDER_SLUG = "__placeholder__";
const isHtmlDeployment =
	(process.env.BUILD_MODE || "server").toLowerCase() === "html";
const isServerDeployment =
	(process.env.BUILD_MODE || "server").toLowerCase() === "server";

export async function generateStaticParams() {
	if (isHtmlDeployment) {
		return [{ slug: STATIC_PLACEHOLDER_SLUG }];
	}

	const nav = await getNav();
	const websiteData = await getWebsiteData();
	const entries = collectSiteDetailEntries(websiteData.categories);

	// Next.js static export requires at least one prerendered param for dynamic routes.
	// When detail pages are disabled or there is no site data, keep a placeholder route.
	if (nav.layout?.enableSiteDetailPage !== true || entries.length === 0) {
		return [{ slug: STATIC_PLACEHOLDER_SLUG }];
	}

	return entries.map((item) => ({
		slug: item.slug,
	}));
}

export async function generateMetadata(
	props: SiteDetailRouteProps,
): Promise<Metadata> {
	const { slug } = await props.params;
	const nav = await getNav();
	const base = {
		title: nav.title,
		description: nav.description,
	};
	if (isHtmlDeployment || slug === STATIC_PLACEHOLDER_SLUG) {
		return base;
	}

	const websiteData = await getWebsiteData();
	const entries = collectSiteDetailEntries(websiteData.categories);
	const matched = findSiteDetailEntryBySlug(entries, slug);
	if (!matched || nav.layout?.enableSiteDetailPage !== true) {
		return base;
	}

	const siteUrl = getSiteUrl();
	const title = matched.site.title
		? `${matched.site.title} - ${nav.title}`
		: nav.title;
	const description = matched.site.description || nav.description;

	return {
		title,
		description,
		alternates: { canonical: matched.path },
		openGraph: {
			type: "website",
			locale: "zh_CN",
			url: `${siteUrl}${matched.path}`,
			siteName: nav.title,
			title,
			description,
		},
	};
}

export default async function SiteDetailRoute(props: SiteDetailRouteProps) {
	const { slug } = await props.params;
	if (isHtmlDeployment) {
		notFound();
	}
	if (isServerDeployment && !(await readSiteAccessStatus()).allowed) {
		return null;
	}

	const nav = await getNav();
	const detailEnabled = nav.layout?.enableSiteDetailPage === true;
	if (!detailEnabled || slug === STATIC_PLACEHOLDER_SLUG) {
		notFound();
	}

	const websiteData = await getWebsiteData();
	const entries = collectSiteDetailEntries(websiteData.categories);
	const matched = findSiteDetailEntryBySlug(entries, slug);
	if (!matched) notFound();
	if (matched.slug !== slug) {
		redirect(matched.path);
	}

	return null;
}
