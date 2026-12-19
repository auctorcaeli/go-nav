/**
 * 工具注册表：12 款工具的元信息。
 * 算法参考 arctan303/FlareTools（MIT License），
 * 本项目以 AGPL-3.0 发布，保留原作者版权声明并在各算法文件标注来源。
 */
export type ToolStatus = "available" | "planned";

export interface ToolMeta {
	/** 路由名：/tools/[name] */
	name: string;
	title: string;
	description: string;
	/** 分类，用于工具箱分组 */
	category: "开发" | "文本" | "安全" | "网络";
	keywords: string[];
	status: ToolStatus;
	/** 本地运行（无需服务端） */
	local: boolean;
}

export const TOOLS: ToolMeta[] = [
	{
		name: "transformer",
		title: "数据万能工作台",
		description: "JSON / YAML / CSV 互转，JSON 与代码格式化",
		category: "开发",
		keywords: ["json", "yaml", "csv", "格式化", "转换", "convert"],
		status: "available",
		local: true,
	},
	{
		name: "string",
		title: "字符串全能看板",
		description: "Base64 / URL 编解码、SHA 摘要、字数统计",
		category: "开发",
		keywords: ["base64", "url", "hash", "sha256", "编码", "统计"],
		status: "available",
		local: true,
	},
	{
		name: "generator",
		title: "凭证生成中心",
		description: "随机密码与 UUID 生成，本地加密随机",
		category: "安全",
		keywords: ["密码", "password", "uuid", "随机", "generator"],
		status: "available",
		local: true,
	},
	{
		name: "color",
		title: "颜色转换器",
		description: "HEX / RGB / HSL 互转与实时色块预览",
		category: "开发",
		keywords: ["color", "hex", "rgb", "hsl", "颜色"],
		status: "available",
		local: true,
	},
	{
		name: "timestamp",
		title: "时间戳转换",
		description: "秒 / 毫秒时间戳与日期互转，含当前时间",
		category: "开发",
		keywords: ["timestamp", "时间戳", "日期", "unix"],
		status: "available",
		local: true,
	},
	{
		name: "jwt",
		title: "JWT 解码器",
		description: "查看 JWT 头部与载荷（不验证签名）",
		category: "安全",
		keywords: ["jwt", "token", "解码", "payload"],
		status: "available",
		local: true,
	},
	{
		name: "markdown",
		title: "Markdown 预览",
		description: "实时渲染 Markdown，禁用原始 HTML",
		category: "文本",
		keywords: ["markdown", "md", "预览", "render"],
		status: "available",
		local: true,
	},
	{
		name: "diff",
		title: "文本对比",
		description: "逐行 / 逐词 / 逐字符对比两段文本",
		category: "文本",
		keywords: ["diff", "对比", "比较", "compare"],
		status: "available",
		local: true,
	},
	{
		name: "qrcode",
		title: "二维码生成器",
		description: "文本生成二维码，支持 PNG / SVG 导出",
		category: "开发",
		keywords: ["qrcode", "二维码", "qr"],
		status: "available",
		local: true,
	},
	{
		name: "network-inspector",
		title: "网络诊断",
		description: "公网 IP / ASN、DNS 查询、HTTP 响应头检查",
		category: "网络",
		keywords: ["network", "dns", "ip", "网络", "诊断"],
		status: "available",
		local: false,
	},
	{
		name: "text-share",
		title: "文本共享",
		description: "生成房间号，多端实时共享一段文本",
		category: "文本",
		keywords: ["share", "共享", "文本", "协作"],
		status: "available",
		local: false,
	},
	{
		name: "mock-api",
		title: "JSON Mock API",
		description: "发布临时 JSON 接口，带过期时间",
		category: "开发",
		keywords: ["mock", "api", "json", "接口"],
		status: "available",
		local: false,
	},
];

export function getTool(name: string): ToolMeta | undefined {
	return TOOLS.find((tool) => tool.name === name);
}

export const AVAILABLE_TOOLS = TOOLS.filter((tool) => tool.status === "available");
