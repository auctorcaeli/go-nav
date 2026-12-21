#!/usr/bin/env node
/**
 * 构建前将 data/ai-tools.json 同步到 public/data/ai-tools.json。
 * 文件作为静态资源提供，避免把完整目录打进 Cloudflare Worker 主包。
 */
import { copyFile, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const source = path.join(root, "data", "ai-tools.json");
const destinationDir = path.join(root, "public", "data");
const destination = path.join(destinationDir, "ai-tools.json");
const homeDestination = path.join(destinationDir, "ai-tools-home.json");

try {
	await stat(source);
} catch {
	console.log(`[sync-ai-tools] 源文件不存在，跳过：${source}`);
	process.exit(0);
}

await mkdir(destinationDir, { recursive: true });
await copyFile(source, destination);
const info = await stat(destination);

const catalog = JSON.parse(
	(await readFile(source, "utf-8")).replace(/^\uFEFF/, ""),
);
const featuredRules = JSON.parse(
	await readFile(
		path.join(root, "lib", "ai", "featured-rules.json"),
		"utf-8",
	),
);
const items = Array.isArray(catalog.items) ? catalog.items : [];
const featuredItems = [];
for (const rule of featuredRules) {
	const matched =
		items.find((item) => rule.names?.includes(item.name)) ||
		items.find((item) =>
			rule.domains?.some(
				(domain) =>
					item.domain === domain || item.domain?.endsWith(`.${domain}`),
			),
		);
	if (matched) featuredItems.push(matched);
}

const homeSummary = {
	version: catalog.version,
	generatedAt: catalog.generatedAt,
	source: catalog.source,
	upstream: catalog.upstream,
	license: catalog.license,
	total: catalog.total,
	featuredIds: featuredItems.map((item) => item.id),
	categories: catalog.categories,
	sceneCounts: catalog.sceneCounts,
	items: featuredItems,
};
await writeFile(homeDestination, JSON.stringify(homeSummary), "utf-8");
const homeInfo = await stat(homeDestination);
console.log(
	`[sync-ai-tools] ✔ 已同步 AI 导航数据：${source} -> ${destination}（${info.size} 字节）；首页摘要 ${featuredItems.length} 款（${homeInfo.size} 字节）`,
);
