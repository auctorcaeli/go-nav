export type AiSceneId =
	| "free-ai-tools"
	| "open-source-ai"
	| "china-direct-ai"
	| "academic-paper-ai"
	| "indie-dev-stack"
	| "short-video-creator"
	| "ppt-office-report"
	| "ecommerce-design"
	| "ai-search-engines"
	| "ai-agent-mcp"
	| "voice-tts-music"
	| "job-interview-resume";

export interface AiScene {
	id: AiSceneId;
	title: string;
	shortTitle: string;
	description: string;
}

export const AI_SCENES: AiScene[] = [
	{
		id: "free-ai-tools",
		title: "完全免费 AI 工具精选",
		shortTitle: "完全免费",
		description: "零付费门槛，优先展示可免费使用的国内外 AI 工具。",
	},
	{
		id: "open-source-ai",
		title: "开源可本地部署",
		shortTitle: "开源可部署",
		description: "源码开放、可自部署或本地运行，适合重视数据隐私的场景。",
	},
	{
		id: "china-direct-ai",
		title: "国内网络直连",
		shortTitle: "国内直连",
		description: "国内网络环境可直接访问，减少跨境加载和登录阻碍。",
	},
	{
		id: "academic-paper-ai",
		title: "论文文献与科研",
		shortTitle: "论文科研",
		description: "覆盖文献检索、论文阅读、学术写作、润色与查重。",
	},
	{
		id: "indie-dev-stack",
		title: "独立开发与编程",
		shortTitle: "独立开发",
		description: "从需求拆解、写代码、生成界面到测试部署的开发工具栈。",
	},
	{
		id: "short-video-creator",
		title: "短视频与自媒体",
		shortTitle: "短视频创作",
		description: "覆盖脚本、画面生成、数字人、口播、字幕和剪辑流程。",
	},
	{
		id: "ppt-office-report",
		title: "PPT 与日常办公",
		shortTitle: "PPT 办公",
		description: "快速处理演示文稿、会议纪要、表格数据和公文周报。",
	},
	{
		id: "ecommerce-design",
		title: "电商设计与商品图",
		shortTitle: "电商设计",
		description: "商品抠图、换背景、海报、模特和营销素材生成。",
	},
	{
		id: "ai-search-engines",
		title: "AI 搜索与深度研究",
		shortTitle: "AI 搜索",
		description: "直接给出结构化答案并附来源，适合检索、核验和调研。",
	},
	{
		id: "ai-agent-mcp",
		title: "Agent 与自动化",
		shortTitle: "Agent 自动化",
		description: "智能体搭建、工作流编排、MCP 工具和跨应用自动化。",
	},
	{
		id: "voice-tts-music",
		title: "配音、声音克隆与音乐",
		shortTitle: "配音音乐",
		description: "语音合成、声音克隆、降噪、播客和原创音乐生成。",
	},
	{
		id: "job-interview-resume",
		title: "简历优化与模拟面试",
		shortTitle: "简历求职",
		description: "简历改写、岗位匹配、面试演练和求职准备。",
	},
];

export const AI_PRICING_OPTIONS = [
	"完全免费",
	"开源免费",
	"免费额度",
	"付费订阅",
] as const;

export const AI_CATEGORY_ID = "krfcj1";

export interface AiTool {
	id: string;
	slug: string;
	name: string;
	url: string;
	domain: string;
	description: string;
	icon: string;
	category: string;
	region: "domestic" | "overseas" | string;
	pricing: string;
	access_mode: string;
	score: number;
	source_count: number;
	scenes: AiSceneId[];
	/** 由后台或默认规则标记的精选工具 */
	featured?: boolean;
	/** 仅后台列表使用：是否被隐藏 */
	hidden?: boolean;
	/** 仅后台列表使用：是否为后台新增工具 */
	custom?: boolean;
	/** 仅后台列表使用：是否覆盖了上游字段 */
	modified?: boolean;
}

export interface AiCatalog {
	version: number;
	generatedAt: string;
	source: string;
	upstream: string;
	license: string;
	total: number;
	featuredIds?: string[];
	categories: string[];
	sceneCounts: Record<AiSceneId, number>;
	items: AiTool[];
}
