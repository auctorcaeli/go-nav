#!/usr/bin/env node
/**
 * 将 AI Nav Hub 官方目录转换为站内静态数据。
 *
 * 用法：
 *   node scripts/build-ai-tools.mjs [输入文件或 URL] [输出文件]
 *
 * 默认从官方公开目录拉取，输出到 data/ai-tools.json。
 * 场景规则参考 ai-nav-hub 的 MIT 开源实现，并针对本站数据结构做了精简。
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const DEFAULT_SOURCE = "https://dlzbkj-ai.pages.dev/data/catalog.json";
const sourceArg = process.argv[2] || DEFAULT_SOURCE;
const outputPath = path.resolve(process.argv[3] || path.join(root, "data", "ai-tools.json"));

const ACADEMIC_RE =
	/(论文|文献|学术|科研|引文|知网|降重|学术润色|查重|aigc检测|ai检测|scholar|academic|citation|literature|consensus|elicit|scispace|connectedpapers|semanticscholar|copyleaks|effidit|arxiv|gptzero)/i;
const ACADEMIC_BOILERPLATE_RE =
	/(?:专注于AI\s*知识库检索、学术研究与技能学习的\s*AI\s*工具[：:，,]?|适用于文献精读、结构化笔记与深度学习辅导[^。]*)/gi;
const ACADEMIC_EXCLUDE_DOMAINS = new Set([
	"deepmind.google",
	"huggingface.co",
	"pytorch.org",
	"github.com",
	"replit.com",
	"voicemod.net",
	"codesandbox.io",
	"mixo.io",
	"riverside.fm",
	"rose.ai",
	"simplified.com",
	"quizgecko.com",
	"syllaby.io",
	"bufancv.com",
	"diabrowser.com",
	"convai.com",
]);
const INDIE_RE = /(零代码|无代码|建站|全栈|cursor|copilot|windsurf|ide\b)/i;
const VIDEO_RE = /(视频|剪辑|数字人|字幕|切片|短片|口播|video|sora|runway|kling|synthesia)/i;
const PPT_RE = /(\bppt\b|幻灯片|演示文稿|会议纪要|公文|周报|电子表格|excel|slides|gamma)/i;
const ECOM_RE = /(抠图|电商|海报|商品|模特|背景|修图|放大|logo|商拍|design|photo)/i;
const SEARCH_RE =
	/(ai搜索|搜索引擎|知乎直答|秘塔|metaso|perplexity|深度检索|联网搜索|无广告.*搜索)/i;
const VOICE_RE =
	/(配音|语音|tts|克隆|音乐|作曲|编曲|音频|降噪|播客|voice|speech|music|audio|suno)/i;
const JOB_RE = /(简历|面试|求职|招聘|校招|社招|职位|resume|\bcv\b|interview|job|career|hiring)/i;
const OPEN_SOURCE_EXCLUDE = [
	"github.com/features/",
	"wenxin.baidu.com",
	"yiyan.baidu.com",
	"siliconflow.cn",
	"zread.ai",
];

const SCENE_MATCHERS = [
	["free-ai-tools", (item) => item.pricing === "完全免费"],
	[
		"open-source-ai",
		(item) =>
			item.pricing === "开源免费" &&
			!OPEN_SOURCE_EXCLUDE.some((part) => item.url.toLowerCase().includes(part)),
	],
	["china-direct-ai", (item) => item.access_mode === "cn_native"],
	[
		"academic-paper-ai",
		(item) => {
			if (["图像设计", "视频音频", "编程开发"].includes(item.category)) return false;
			if (ACADEMIC_EXCLUDE_DOMAINS.has(item.domain.toLowerCase())) return false;
			const description = item.description.replace(ACADEMIC_BOILERPLATE_RE, "");
			return ACADEMIC_RE.test(`${item.name} ${description} ${item.domain}`);
		},
	],
	[
		"indie-dev-stack",
		(item) =>
			item.category === "编程开发" ||
			INDIE_RE.test(`${item.name} ${item.description}`),
	],
	[
		"short-video-creator",
		(item) =>
			item.category === "视频音频" &&
			VIDEO_RE.test(`${item.name} ${item.description} ${item.domain}`),
	],
	[
		"ppt-office-report",
		(item) =>
			item.category === "办公效率" ||
			PPT_RE.test(`${item.name} ${item.description}`),
	],
	[
		"ecommerce-design",
		(item) =>
			item.category === "图像设计" &&
			ECOM_RE.test(`${item.name} ${item.description}`),
	],
	[
		"ai-search-engines",
		(item) => SEARCH_RE.test(`${item.name} ${item.description} ${item.domain}`),
	],
	["ai-agent-mcp", (item) => item.category === "Agent与自动化"],
	[
		"voice-tts-music",
		(item) =>
			item.category === "视频音频" &&
			VOICE_RE.test(`${item.name} ${item.description} ${item.domain}`),
	],
	["job-interview-resume", (item) => JOB_RE.test(`${item.name} ${item.description}`)],
];

async function loadCatalog(source) {
	if (/^https?:\/\//i.test(source)) {
		const response = await fetch(source, {
			headers: { "user-agent": "Go-Nav-AI-Catalog-Builder/1.0" },
		});
		if (!response.ok) throw new Error(`目录下载失败：HTTP ${response.status}`);
		return response.json();
	}
	return JSON.parse(await readFile(path.resolve(source), "utf8"));
}

function normalizeHttpUrl(value) {
	if (!value) return "";
	try {
		const url = new URL(String(value).trim());
		return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
	} catch {
		return "";
	}
}

function truncate(value, maxLength = 220) {
	const chars = Array.from(String(value || "").replace(/\s+/g, " ").trim());
	if (chars.length <= maxLength) return chars.join("");
	return `${chars.slice(0, maxLength).join("")}…`;
}

function normalizeItem(raw) {
	const url = normalizeHttpUrl(raw?.url);
	if (!url) return null;
	const name = truncate(raw?.name, 80);
	if (!name) return null;
	const domain =
		String(raw?.domain || "").trim().toLowerCase() || new URL(url).hostname.toLowerCase();
	const item = {
		id: String(raw?.id || url),
		slug: String(raw?.slug || ""),
		name,
		url,
		domain,
		description: truncate(raw?.description || "暂无简介", 220),
		icon: normalizeHttpUrl(raw?.icon),
		category: String(raw?.category || "其他工具"),
		region: String(raw?.region || "overseas"),
		pricing: String(raw?.pricing || "免费额度"),
		access_mode: String(raw?.access_mode || "overseas_direct"),
		score: Number.isFinite(Number(raw?.score)) ? Math.trunc(Number(raw.score)) : 0,
		source_count: Array.isArray(raw?.sources) ? raw.sources.length : 0,
	};
	item.scenes = SCENE_MATCHERS.filter(([, matches]) => matches(item)).map(([id]) => id);
	return item;
}

const catalog = await loadCatalog(sourceArg);
if (!Array.isArray(catalog?.items) || catalog.items.length < 1000) {
	throw new Error(`目录数据异常：仅收到 ${catalog?.items?.length ?? 0} 款工具`);
}

const seen = new Set();
const items = catalog.items
	.map(normalizeItem)
	.filter(Boolean)
	.filter((item) => {
		const key = item.url.replace(/\/+$/, "").toLowerCase();
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	})
	.sort(
		(a, b) =>
			b.score - a.score ||
			b.source_count - a.source_count ||
			a.name.localeCompare(b.name, "zh-CN"),
	);

const sceneCounts = Object.fromEntries(
	SCENE_MATCHERS.map(([id]) => [id, items.filter((item) => item.scenes.includes(id)).length]),
);
const output = {
	version: 1,
	generatedAt: String(catalog.generated_at || new Date().toISOString()),
	source: DEFAULT_SOURCE,
	upstream: "https://github.com/biqiufeng/ai-nav-hub",
	license: "MIT",
	total: items.length,
	categories: Array.isArray(catalog.categories) ? catalog.categories : [],
	sceneCounts,
	items,
};

await mkdir(path.dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(output)}\n`);
console.log(
	`[build-ai-tools] 已生成 ${items.length} 款工具 -> ${outputPath}；场景分布 ${JSON.stringify(sceneCounts)}`,
);
