import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TOOL_COMPONENTS } from "@/components/tools";
import { ToolShell } from "@/components/tools/tool-shell";
import { getSiteUrl } from "@/lib/site-url";
import { AVAILABLE_TOOLS, getTool } from "@/lib/tools/registry";

const siteUrl = getSiteUrl();

type Params = { name: string };

export const dynamicParams = true;

/** 只为可用工具生成静态参数；planned 工具走 notFound */
export function generateStaticParams(): Params[] {
	return AVAILABLE_TOOLS.map((tool) => ({ name: tool.name }));
}

export async function generateMetadata({
	params,
}: {
	params: Promise<Params>;
}): Promise<Metadata> {
	const { name } = await params;
	const tool = getTool(name);
	if (!tool || tool.status !== "available") return {};

	const url = `${siteUrl}/tools/${tool.name}/`;

	return {
		title: `${tool.title} - 在线免费工具`,
		description: tool.description,
		keywords: tool.keywords,
		alternates: { canonical: `/tools/${tool.name}/` },
		openGraph: {
			type: "website",
			locale: "zh_CN",
			url,
			siteName: "Go Nav",
			title: `${tool.title} - 在线免费工具`,
			description: tool.description,
		},
		twitter: {
			card: "summary",
			title: `${tool.title} - 在线免费工具`,
			description: tool.description,
		},
	};
}

export default async function ToolPage({ params }: { params: Promise<Params> }) {
	const { name } = await params;
	const tool = getTool(name);
	const Component = TOOL_COMPONENTS[name];

	if (!tool || tool.status !== "available" || !Component) notFound();

	const jsonLd = {
		"@context": "https://schema.org",
		"@type": "WebApplication",
		name: `${tool.title} - 在线免费工具`,
		description: tool.description,
		url: `${siteUrl}/tools/${tool.name}/`,
		applicationCategory: "UtilitiesApplication",
		operatingSystem: "Any",
		isAccessibleForFree: true,
		inLanguage: "zh-CN",
	};

	return (
		<>
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
			/>
			<ToolShell tool={tool}>
				<Component />
			</ToolShell>
		</>
	);
}
