import type {
	IpLookupDetails,
	IpQualitySummary,
	IpReputationSummary,
} from "./types";

export function downloadTextFile(
	fileName: string,
	content: string,
	contentType: string,
) {
	const blob = new Blob([content], { type: contentType });
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = fileName;
	document.body.append(anchor);
	anchor.click();
	anchor.remove();
	window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export function downloadJsonReport(fileName: string, data: unknown) {
	downloadTextFile(
		fileName,
		JSON.stringify(data, null, 2),
		"application/json;charset=utf-8",
	);
}

function cell(value: unknown) {
	const text = value === null || value === undefined ? "—" : String(value);
	return text.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

export function buildIpMarkdownReport({
	lookup,
	quality,
	reputation,
}: {
	lookup: IpLookupDetails;
	quality?: IpQualitySummary;
	reputation?: IpReputationSummary;
}) {
	const primary = lookup.ipwho ?? lookup.geojs;
	const lines = [
		`# IP 检测报告：${lookup.ip}`,
		"",
		`- 生成时间：${new Date().toISOString()}`,
		`- 地址类型：${lookup.classification.label}（IPv${lookup.classification.version}）`,
		`- 数据来源：${[lookup.ipwho && "ipwho.is", lookup.geojs && "GeoJS", lookup.rdap && "RDAP"]
			.filter(Boolean)
			.join("、") || "无"}`,
		"",
		"## 基础信息",
		"",
		"| 字段 | 值 |",
		"|---|---|",
		`| 国家/地区 | ${cell(primary?.country || primary?.countryCode)} |`,
		`| 省/州 | ${cell(primary?.region)} |`,
		`| 城市 | ${cell(primary?.city)} |`,
		`| ASN | ${cell(primary?.asn ? `AS${primary.asn}` : null)} |`,
		`| 运营商 | ${cell(primary?.isp)} |`,
		`| 机构 | ${cell(primary?.org)} |`,
		`| 时区 | ${cell(primary?.timezone)} |`,
		`| 多源国家一致 | ${lookup.sourcesAgree === null ? "来源不足" : lookup.sourcesAgree ? "一致" : "不一致"} |`,
	];

	if (lookup.rdap) {
		lines.push(
			"",
			"## RDAP 注册信息",
			"",
			`- 网络名称：${lookup.rdap.name || "—"}`,
			`- 注册编号：${lookup.rdap.handle || "—"}`,
			`- 地址范围：${lookup.rdap.startAddress || "—"} – ${lookup.rdap.endAddress || "—"}`,
			`- 注册国家：${lookup.rdap.country || "—"}`,
		);
	}

	if (quality) {
		lines.push(
			"",
			"## 公开数据完整度",
			"",
			`- 评分：${quality.score} / 100`,
			`- 等级：${quality.grade}`,
			"",
			"| 检查项 | 状态 | 详情 | 分值 |",
			"|---|---|---|---|",
			...quality.checks.map(
				(check) =>
					`| ${cell(check.label)} | ${check.passed === null ? "未知" : check.passed ? "通过" : "未通过"} | ${cell(check.detail)} | ${check.points} |`,
			),
		);
	}

	if (reputation) {
		lines.push(
			"",
			"## 近似风险判断",
			"",
			`- 结论：${reputation.label}`,
			`- 风险级别：${reputation.riskLevel}`,
			`- 置信度：低（近似结果）`,
			`- 摘要：${reputation.summary}`,
			"",
			"### 线索",
			"",
			...reputation.signals.map((signal) => `- ${signal}`),
			"",
			`> ${reputation.limitation}`,
		);
	}

	lines.push(
		"",
		"---",
		"",
		"本报告来自 Go Nav 公开数据聚合，仅用于辅助排查，不代表平台官方判定或安全认证。",
	);
	return lines.join("\n");
}
