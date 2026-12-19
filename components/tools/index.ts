import type { ComponentType } from "react";
import { ColorTool } from "./color-tool";
import { DataTool } from "./data-tool";
import { DiffTool } from "./diff-tool";
import { GeneratorTool } from "./generator-tool";
import { JwtTool } from "./jwt-tool";
import { MarkdownTool } from "./markdown-tool";
import { QrcodeTool } from "./qrcode-tool";
import { StringTool } from "./string-tool";
import { TimestampTool } from "./timestamp-tool";

/** 可用工具：路由名 → 渲染组件（全部为客户端组件） */
export const TOOL_COMPONENTS: Record<string, ComponentType> = {
	transformer: DataTool,
	string: StringTool,
	generator: GeneratorTool,
	color: ColorTool,
	timestamp: TimestampTool,
	jwt: JwtTool,
	markdown: MarkdownTool,
	diff: DiffTool,
	qrcode: QrcodeTool,
};

export {
	ColorTool,
	DataTool,
	DiffTool,
	GeneratorTool,
	JwtTool,
	MarkdownTool,
	QrcodeTool,
	StringTool,
	TimestampTool,
};
