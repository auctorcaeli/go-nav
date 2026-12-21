#!/usr/bin/env node
/**
 * 构建前生成静态 public/sitemap.xml。
 *
 * Cloudflare Static Assets 会直接返回 public/ 下的文件，避免 sitemap 每次请求都进入
 * OpenNext Worker；同时固定 lastmod，避免每次抓取都变成当前时间。
 */
import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const output = path.join(root, "public", "sitemap.xml");
const siteUrl = (
	process.env.NEXT_PUBLIC_SITE_URL || "https://8888023.xyz"
).replace(/\/+$/, "");

function escapeXml(value) {
	return String(value)
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&apos;");
}

async function readJson(file, fallback) {
	try {
		const text = await readFile(file, "utf8");
		return JSON.parse(text.replace(/^\uFEFF/, ""));
	} catch {
		return fallback;
	}
}

async function latestMtime(files) {
	let newest = 0;
	for (const file of files) {
		try {
			newest = Math.max(newest, (await stat(file)).mtimeMs);
		} catch {
			// 文件不存在时忽略，使用其余来源中最新时间。
		}
	}
	return newest > 0 ? new Date(newest) : new Date();
}

const toolsModule = await import(
	pathToFileURL(path.join(root, "lib", "tools", "registry.ts")).href
);
const ipModule = await import(
	pathToFileURL(path.join(root, "lib", "ip", "registry.ts")).href
);
const siteDetailModule = await import(
	pathToFileURL(path.join(root, "lib", "site-detail.ts")).href
);
const navData = await readJson(path.join(root, "data", "nav.json"), {});
const websiteData = await readJson(path.join(root, "data", "website.json"), {
	categories: [],
});

const lastmod = process.env.SITEMAP_LAST_MODIFIED
	? new Date(process.env.SITEMAP_LAST_MODIFIED).toISOString()
	: (
			await latestMtime([
				path.join(root, "data", "nav.json"),
				path.join(root, "data", "website.json"),
				path.join(root, "lib", "tools", "registry.ts"),
				path.join(root, "lib", "ip", "registry.ts"),
				path.join(root, "lib", "site-detail.ts"),
				fileURLToPath(import.meta.url),
			])
		).toISOString();

const entries = new Map();

function add(pathname, changeFrequency, priority) {
	const normalized = `/${pathname.replace(/^\/+|\/+$/g, "")}`;
	const url =
		normalized === "/"
			? `${siteUrl}/`
			: `${siteUrl}${normalized}/`;
	if (!entries.has(url)) {
		entries.set(url, { url, lastmod, changeFrequency, priority });
	}
}

add("/", "daily", 1);

const buildMode = (process.env.BUILD_MODE || "server").toLowerCase();
const accessProtected = navData?.accessProtection?.enabled === true;

if (buildMode !== "html" && !accessProtected) {
	const detailEnabled = navData?.layout?.enableSiteDetailPage === true;
	if (detailEnabled) {
		for (const entry of siteDetailModule.collectSiteDetailEntries(
			websiteData.categories || [],
		)) {
			add(entry.path, "weekly", 0.7);
		}
	}

	add("/tools", "weekly", 0.8);
	add("/ai", "daily", 0.8);

	for (const tool of toolsModule.AVAILABLE_TOOLS) {
		add(`/tools/${tool.name}`, "monthly", 0.6);
	}

	add("/tools/ip", "weekly", 0.8);
	for (const tool of ipModule.IP_TOOLS) {
		add(`/tools/ip/${tool.slug}`, "monthly", 0.7);
	}
}

const xml = [
	'<?xml version="1.0" encoding="UTF-8"?>',
	'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
	...Array.from(entries.values(), (entry) =>
		[
			"<url>",
			`<loc>${escapeXml(entry.url)}</loc>`,
			`<lastmod>${entry.lastmod}</lastmod>`,
			`<changefreq>${entry.changeFrequency}</changefreq>`,
			`<priority>${entry.priority}</priority>`,
			"</url>",
		].join("\n"),
	),
	"</urlset>",
	"",
].join("\n");

await writeFile(output, xml, "utf8");
console.log(
	`[generate-sitemap] ✔ 已生成 ${entries.size} 个 URL：${output}（lastmod ${lastmod}）`,
);
