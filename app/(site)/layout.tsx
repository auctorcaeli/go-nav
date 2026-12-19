import { SiteShell } from "@/components/site-shell";
import { SiteAccessForm } from "@/components/site-access-form";
import { readSiteAccessStatus } from "@/lib/server/site-access-request";
import { getNav } from "@/lib/config";
import { getSiteUrl } from "@/lib/site-url";

const isServerDeployment =
	(process.env.BUILD_MODE || "server").toLowerCase() === "server";

export default async function SiteLayout({
	children,
}: Readonly<{ children: React.ReactNode }>) {
	if (isServerDeployment) {
		const status = await readSiteAccessStatus();
		if (!status.allowed) {
			return (
				<SiteAccessForm
					siteName={status.nav.name || status.nav.title || "Go Nav"}
					siteLogo={status.nav.logo}
					siteDescription={status.nav.description}
					isConfigured={status.passwordConfigured}
				/>
			);
		}
	}

	const nav = await getNav();
	const siteUrl = getSiteUrl();
	const websiteJsonLd = {
		"@context": "https://schema.org",
		"@type": "WebSite",
		name: nav.title,
		description: nav.description,
		url: siteUrl,
		inLanguage: "zh-CN",
		potentialAction: {
			"@type": "SearchAction",
			target: `${siteUrl}/?q={search_term_string}`,
			"query-input": "required name=search_term_string",
		},
	};

	return (
		<>
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{
					__html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c"),
				}}
			/>
			<SiteShell />
			{children}
		</>
	);
}
