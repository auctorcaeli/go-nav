import fs from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { parse as parseYaml, stringify as stringifyYaml } from "yaml";
import type { NavConfig, WebsiteData } from "@/types";
import { DEFAULT_ENGINE_SELECTOR_WIDTH } from "@/lib/search-config";
import { BUNDLED_NAV, BUNDLED_WEBSITE } from "./bundled-data";
import { getRuntimeKv } from "./runtime-bindings";
import {
    getStructuredFileFormat,
    listStructuredDataFileCandidates,
    resolveNavFilePathForRead,
    resolveNavFilePathForWrite,
    resolveWebsiteFilePathForRead,
    resolveWebsiteFilePathForWrite,
    UPLOADS_DIR,
} from "./paths";

/**
 * 网站内容数据默认值（未生成 website 配置文件时使用）。
 */
export const DEFAULT_WEBSITE: WebsiteData = { categories: [] };

/**
 * 导航配置默认值（未生成 nav 配置文件时使用）。
 * 保持一份最小可用配置，确保前台页面能渲染、后台登录后能直接开始编辑。
 */
export const DEFAULT_NAV: NavConfig = {
	title: "Go Nav",
	name: "Go Nav",
	description: "简洁高效的网址导航站",
	keywords: ["网址导航站", "导航站", "网址导航", "个人导航"],
	logo: "/images/logo.svg",
	favicon: "/favicon.ico",
	author: "dengxiwang",
	copyright: "版权所有 © 2026 GOTAB. 保留所有权利",
	icp: "豫ICP备2023009053号-6",
	beian: "豫公网安备41072402001147号",
	qrCode: "https://www.gotab.cn/images/wx.webp",
	qrCodeText: "微信扫一扫",
	footerLinks: [
		{
			label: "GOTAB 官网",
			href: "https://www.gotab.cn",
		},
		{
			label: "作者 GitHub",
			href: "https://github.com/dengxiwang/go-nav",
		},
		{
			label: " GoTab 新标签页",
			href: "https://web.gotab.cn",
		},
		{
			label: "博客",
			href: "https://blog.gotab.cn",
		},
	],
	themeMode: "system",
	accessProtection: {
		enabled: false,
	},
	search: {
		defaultEngine: "local",
		enableLocalSearch: true,
		engineSelectorWidth: DEFAULT_ENGINE_SELECTOR_WIDTH,
		rememberLastEngine: false,
		showEngineSelector: true,
		enableSuggestion: true,
		enableTabFocus: true,
		placeholder: "搜索网站或直接按 Enter 通过外部引擎搜索...",
		engines: [
			{
				id: "baidu",
				name: "百度",
				icon: "/images/baidu.svg",
				url: "https://www.baidu.com/s?wd={query}&tn=68018901_11_oem_dg",
			},
			{
				id: "bing",
				name: "必应",
				icon: "/images/bing.svg",
				url: "https://www.bing.com/search?q={query}",
			},
			{
				id: "google",
				name: "谷歌",
				icon: "/images/google.svg",
				url: "https://www.google.com/search?q={query}",
			},
		],
	},
	ads: [
		{
			id: "ad-1778577116508",
			title: "雨云服务器",
			description: "",
			image: "https://blog.gotab.cn/upload/rainyun_ad.webp",
			url: "https://www.rainyun.com/gotab_",
			enabled: true,
		},
		{
			id: "ad-1784451057682",
			title: "云服务器首购优惠",
			description: "云服务器、云数据库、COS、CDN、短信等云产品特惠热卖中",
			image: "/uploads/home-ad-vjwbzt.png",
			url: "https://www.rainyun.com/gotab_",
			enabled: true,
			placement: "home-top",
		},
		{
			id: "ad-1784455424365",
			title: "必应搜索积分兑换福利",
			description:
				"欢迎使用 Microsoft Rewards，你可以在其中赚取积分、兑换礼品卡等",
			image: "/uploads/home-ad-h47yxm.png",
			url: "https://rewards.bing.com/welcome?rh=F4889091&ref=rafsrchae",
			enabled: true,
			placement: "home-top",
		},
		{
			id: "ad-1784455091300",
			title: "领券中心",
			description: "领取优惠券，购物更优惠！",
			image: "/uploads/home-ad-5ulsl3.png",
			url: "https://s.click.taobao.com/a0cbkBk",
			enabled: true,
			placement: "home-top",
		},
	],
	submission: {
		enabled: true,
		showFloatingButton: true,
		showSidebarButton: true,
		staticEmail: "dengxiwang@aliyun.com",
	},
	imageUpload: {
		compress: false,
		convertToWebp: false,
	},
	plugins: [],
	layout: {
		maxWidth: "1400",
		showFooter: true,
		showFooterQrCode: true,
		showFloatingQrCode: true,
		showFloatingActions: true,
		defaultIconPadding: "8",
		linkTarget: "new",
		autoUseIntranet: false,
		enableSiteDetailPage: false,
		showSiteDetailUrl: true,
	},
	homeAdsAspectRatio: "16/9",
	sidebarAdsAspectRatio: "4/3",
	homeAdsEnabled: true,
	sidebarAdsEnabled: true,
	homeAdsAutoplayInterval: 5000,
	sidebarAdsAutoplayInterval: 5000,
	homeAdsVisibleCount: 3,
	homeAdsGap: 6,
	sidebarAdsVisibleCount: 1,
};

function isMissingFileError(e: unknown): boolean {
	return (e as NodeJS.ErrnoException)?.code === "ENOENT";
}

const structuredCache = new Map<string, { stamp: string; value: unknown }>();
const KV_NAV_KEY = "config:nav:v1";
const KV_WEBSITE_KEY = "config:website:v1";
const KV_REVISION_KEY = "config:revision:v1";

function cloneJson<T>(value: T): T {
	return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * 读取结构化配置文件（JSON/YAML）并递归剥离 `_comment*` 注释字段。
 */
export function readJson<T>(file: string): T {
	const stat = fs.statSync(file);
	const stamp = `${stat.mtimeMs}:${stat.size}`;
	const cached = structuredCache.get(file);
	if (cached?.stamp === stamp) return cached.value as T;

	const raw = fs.readFileSync(file, "utf-8");
	const value = stripComments(parseStructuredFile(raw, file)) as T;
	structuredCache.set(file, { stamp, value });
	return value;
}

/**
 * 容错读取：文件不存在或解析失败时返回 fallback。
 * 解析错误仅打印警告，不向上抛，避免首次部署或配置损坏导致整站 500。
 */
export function readJsonOr<T>(file: string, fallback: T): T {
	try {
		return readJson<T>(file);
	} catch (e) {
		if (isMissingFileError(e)) return cloneJson(fallback);
		console.warn(
			`[store] 读取 ${file} 失败，使用默认值：${(e as Error).message}`,
		);
		return cloneJson(fallback);
	}
}

/**
 * 原子性写入结构化配置文件（先写临时文件再 rename，避免中途读到半截数据）。
 */
export function writeJsonAtomic(file: string, value: unknown) {
	fs.mkdirSync(path.dirname(file), { recursive: true });
	const tmp = `${file}.tmp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
	fs.writeFileSync(tmp, stringifyStructuredFile(value, file), "utf-8");
	fs.renameSync(tmp, file);
	structuredCache.delete(file);
}

export function parseStructuredContent<T>(content: string): T {
	return stripComments(parseYaml(content)) as T;
}

export function stringifyStructuredContent(
	value: unknown,
	file: string,
): string {
	return stringifyStructuredFile(value, file);
}

export async function readWebsiteData(): Promise<WebsiteData> {
	const kv = getRuntimeKv();
	if (kv) {
		try {
			const value = await kv.get<WebsiteData>(KV_WEBSITE_KEY, "json");
			if (value && typeof value === "object" && Array.isArray(value.categories)) {
				return value;
			}
			return cloneJson(BUNDLED_WEBSITE);
		} catch (error) {
			console.warn(
				`[store] 读取 KV website 配置失败，使用构建快照：${(error as Error).message}`,
			);
			return cloneJson(BUNDLED_WEBSITE);
		}
	}
	return readJsonOr<WebsiteData>(
		resolveWebsiteFilePathForRead(),
		BUNDLED_WEBSITE,
	);
}

export async function writeWebsiteData(v: WebsiteData) {
	const kv = getRuntimeKv();
	if (kv) {
		await kv.put(KV_WEBSITE_KEY, JSON.stringify(v));
		await kv.put(KV_REVISION_KEY, createRuntimeRevision());
		await kv.delete("cache:search:v1");
		return;
	}
	const target = resolveWebsiteFilePathForWrite();
	writeJsonAtomic(target, v);
	pruneLegacyStructuredFiles("website", target);
}

export async function readNav(): Promise<NavConfig> {
	const kv = getRuntimeKv();
	if (kv) {
		try {
			const value = await kv.get<NavConfig>(KV_NAV_KEY, "json");
			if (value && typeof value === "object" && !Array.isArray(value)) {
				return value;
			}
			return cloneJson(BUNDLED_NAV);
		} catch (error) {
			console.warn(
				`[store] 读取 KV nav 配置失败，使用构建快照：${(error as Error).message}`,
			);
			return cloneJson(BUNDLED_NAV);
		}
	}
	return readJsonOr<NavConfig>(resolveNavFilePathForRead(), BUNDLED_NAV);
}

export async function writeNav(v: NavConfig) {
	const kv = getRuntimeKv();
	if (kv) {
		await kv.put(KV_NAV_KEY, JSON.stringify(v));
		await kv.put(KV_REVISION_KEY, createRuntimeRevision());
		await kv.delete("cache:search:v1");
		return;
	}
	const target = resolveNavFilePathForWrite();
	writeJsonAtomic(target, v);
	pruneLegacyStructuredFiles("nav", target);
}

export async function getConfigRevision(): Promise<string> {
	const kv = getRuntimeKv();
	if (kv) {
		try {
			const saved = await kv.get(KV_REVISION_KEY);
			if (saved) return saved;
			const [nav, website] = await Promise.all([
				kv.get(KV_NAV_KEY),
				kv.get(KV_WEBSITE_KEY),
			]);
			return createHash("sha256")
				.update(`${nav ?? ""}|${website ?? ""}`)
				.digest("hex")
				.slice(0, 16);
		} catch (error) {
			console.warn(
				`[store] 读取 KV 配置版本失败，改用构建快照：${(error as Error).message}`,
			);
			return createHash("sha256")
				.update(`${JSON.stringify(BUNDLED_NAV)}|${JSON.stringify(BUNDLED_WEBSITE)}`)
				.digest("hex")
				.slice(0, 16);
		}
	}
	const parts = [
		resolveWebsiteFilePathForRead(),
		resolveNavFilePathForRead(),
	].map((file) => {
		try {
			const stat = fs.statSync(file);
			return `${file}:${stat.mtimeMs}:${stat.size}`;
		} catch {
			return `${file}:missing`;
		}
	});
	return createHash("sha256")
		.update(parts.join("|"))
		.digest("hex")
		.slice(0, 16);
}

function createRuntimeRevision() {
	return createHash("sha256")
		.update(`${Date.now()}:${Math.random()}`)
		.digest("hex")
		.slice(0, 16);
}

/**
 * 保存上传文件到 UPLOADS_DIR，返回对外可访问的 URL（/uploads/xxx）。
 */
export interface SaveUploadOptions {
	/**
	 * 开启后会按内容哈希去重：同内容文件复用已有 URL，避免重复写入。
	 */
	dedupeByContent?: boolean;
}

export function saveUpload(
	fileName: string,
	bytes: Buffer,
	options?: SaveUploadOptions,
): string {
	fs.mkdirSync(UPLOADS_DIR, { recursive: true });
	const ext = sanitizeExtension(path.extname(fileName)) || ".bin";
	const base = createUploadBaseName(
		path.basename(fileName, path.extname(fileName)),
	);
	if (!options?.dedupeByContent) {
		return saveUploadWithRandomSuffix(base, ext, bytes);
	}

	const contentHash = createUploadContentHash(bytes);
	const hashFileName = `${base}-${contentHash.slice(0, 12)}${ext}`;
	const hashFilePath = path.join(UPLOADS_DIR, hashFileName);
	if (hasUploadWithHash(hashFilePath, contentHash)) {
		return toUploadUrl(hashFileName);
	}

	const existing = findExistingUploadByHash(base, ext, contentHash);
	if (existing) {
		return existing;
	}

	fs.writeFileSync(hashFilePath, bytes);
	return toUploadUrl(hashFileName);
}

const UPLOAD_CONTENT_TYPES: Record<string, string> = {
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".gif": "image/gif",
	".webp": "image/webp",
	".svg": "image/svg+xml",
	".ico": "image/x-icon",
};

function uploadContentType(fileName: string) {
	return (
		UPLOAD_CONTENT_TYPES[path.extname(fileName).toLowerCase()] ||
		"application/octet-stream"
	);
}

/**
 * Cloudflare 运行时把上传素材写入 KV，本地/Docker 继续写入 data/uploads。
 */
export async function saveUploadAsync(
	fileName: string,
	bytes: Buffer,
	options?: SaveUploadOptions,
): Promise<string> {
	const kv = getRuntimeKv();
	if (!kv) return saveUpload(fileName, bytes, options);

	const ext = sanitizeExtension(path.extname(fileName)) || ".bin";
	const base = createUploadBaseName(
		path.basename(fileName, path.extname(fileName)),
	);
	let targetName = "";
	if (options?.dedupeByContent) {
		const contentHash = createUploadContentHash(bytes);
		targetName = `${base}-${contentHash.slice(0, 12)}${ext}`;
		const existing = await kv.get(`upload:${targetName}`, "arrayBuffer");
		if (existing) return toUploadUrl(targetName);
	} else {
		for (let attempt = 0; attempt < 8; attempt += 1) {
			const unique = `${base}-${Math.random().toString(36).slice(2, 8)}${ext}`;
			if (!(await kv.get(`upload:${unique}`, "arrayBuffer"))) {
				targetName = unique;
				break;
			}
		}
		if (!targetName) throw new Error("上传文件名生成失败，请重试");
	}

	await kv.put(`upload:${targetName}`, new Uint8Array(bytes), {
		metadata: {
			contentType: uploadContentType(targetName),
			size: bytes.length,
		},
	});
	return toUploadUrl(targetName);
}

export async function readUploadFromRuntime(
	fileName: string,
): Promise<{ bytes: Uint8Array; contentType: string } | null> {
	const kv = getRuntimeKv();
	if (!kv) return null;
	const safe = path.basename(fileName);
	if (!safe || safe !== fileName) return null;
	const entry = await kv.getWithMetadata<{ contentType?: string }>(
		`upload:${safe}`,
		"arrayBuffer",
	);
	if (!entry.value) return null;
	return {
		bytes: new Uint8Array(entry.value),
		contentType: entry.metadata?.contentType || uploadContentType(safe),
	};
}

function sanitizeExtension(ext: string): string {
	const normalized = ext.toLowerCase();
	return /^\.[a-z0-9]+$/.test(normalized) ? normalized : "";
}

function createUploadBaseName(name: string): string {
	const slug = name
		.normalize("NFKD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.replace(/-{2,}/g, "-")
		.slice(0, 28)
		.replace(/-+$/g, "");
	return slug || "image";
}

function saveUploadWithRandomSuffix(
	base: string,
	ext: string,
	bytes: Buffer,
): string {
	let unique = "";
	do {
		unique = `${base}-${Math.random().toString(36).slice(2, 8)}${ext}`;
	} while (fs.existsSync(path.join(UPLOADS_DIR, unique)));
	fs.writeFileSync(path.join(UPLOADS_DIR, unique), bytes);
	return toUploadUrl(unique);
}

function toUploadUrl(fileName: string): string {
	return `/uploads/${fileName}`;
}

function createUploadContentHash(bytes: Buffer): string {
	return createHash("sha256").update(bytes).digest("hex");
}

function hasUploadWithHash(filePath: string, expectedHash: string): boolean {
	try {
		if (!fs.existsSync(filePath)) return false;
		if (!fs.statSync(filePath).isFile()) return false;
		const existingHash = createUploadContentHash(fs.readFileSync(filePath));
		return existingHash === expectedHash;
	} catch {
		return false;
	}
}

function findExistingUploadByHash(
	base: string,
	ext: string,
	expectedHash: string,
): string | null {
	const prefix = `${base}-`;
	try {
		const entries = fs.readdirSync(UPLOADS_DIR, { withFileTypes: true });
		for (const entry of entries) {
			if (!entry.isFile()) continue;
			const name = entry.name;
			if (path.extname(name).toLowerCase() !== ext) continue;
			const isTargetBase = name === `${base}${ext}` || name.startsWith(prefix);
			if (!isTargetBase) continue;
			const filePath = path.join(UPLOADS_DIR, name);
			if (hasUploadWithHash(filePath, expectedHash)) {
				return toUploadUrl(name);
			}
		}
	} catch {
		// readdir 异常时回退为直接写新文件，不影响主流程。
	}
	return null;
}

function stripComments<T>(input: T): T {
	if (Array.isArray(input)) {
		return input.map((v) => stripComments(v)) as unknown as T;
	}
	if (input && typeof input === "object") {
		const out: Record<string, unknown> = {};
		for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
			if (k.startsWith("_comment")) continue;
			out[k] = stripComments(v);
		}
		return out as unknown as T;
	}
	return input;
}

function parseStructuredFile(raw: string, file: string): unknown {
	if (getStructuredFileFormat(file) === "json") {
		return JSON.parse(raw);
	}
	return parseYaml(raw);
}

function stringifyStructuredFile(value: unknown, file: string): string {
	if (getStructuredFileFormat(file) === "json") {
		return JSON.stringify(value, null, 2);
	}
	return stringifyYaml(value, { indent: 2, lineWidth: 0 });
}

function pruneLegacyStructuredFiles(baseName: string, keepFile: string) {
	for (const file of listStructuredDataFileCandidates(baseName)) {
		if (file === keepFile || !fs.existsSync(file)) continue;
		try {
			fs.unlinkSync(file);
			structuredCache.delete(file);
		} catch {
			// 某些挂载目录可能不允许删除旧文件，不应影响主流程。
		}
	}
}
