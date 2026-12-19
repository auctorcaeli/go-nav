import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/site-url";

export function createIpMetadata({
	path,
	title,
	description,
	keywords,
}: {
	path: string;
	title: string;
	description: string;
	keywords: string[];
}): Metadata {
	const siteUrl = getSiteUrl();
	const url = `${siteUrl}${path}`;
	return {
		title,
		description,
		keywords,
		alternates: { canonical: path },
		openGraph: {
			type: "website",
			locale: "zh_CN",
			url,
			siteName: "Go Nav",
			title,
			description,
		},
		twitter: {
			card: "summary",
			title,
			description,
		},
	};
}
