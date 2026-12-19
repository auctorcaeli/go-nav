#!/usr/bin/env node
/**
 * 构建前将 data/ai-tools.json 同步到 public/data/ai-tools.json。
 * 文件作为静态资源提供，避免把完整目录打进 Cloudflare Worker 主包。
 */
import { copyFile, mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const source = path.join(root, "data", "ai-tools.json");
const destinationDir = path.join(root, "public", "data");
const destination = path.join(destinationDir, "ai-tools.json");

try {
	await stat(source);
} catch {
	console.log(`[sync-ai-tools] 源文件不存在，跳过：${source}`);
	process.exit(0);
}

await mkdir(destinationDir, { recursive: true });
await copyFile(source, destination);
const info = await stat(destination);
console.log(
	`[sync-ai-tools] ✔ 已同步 AI 导航数据：${source} -> ${destination}（${info.size} 字节）`,
);
