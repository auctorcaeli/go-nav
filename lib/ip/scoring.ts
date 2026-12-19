import type {
	AbuseIpdbSummary,
	GreyNoiseSummary,
	Ip2LocationSummary,
	IpLookupDetails,
	IpQualitySummary,
	IpReputationResponse,
	ReputationProviderResults,
} from "./types";

export function summarizeIpQuality(details: IpLookupDetails): IpQualitySummary {
	const primary = details.ipwho ?? details.geojs;
	const checks: IpQualitySummary["checks"] = [
		{
			label: "公网地址",
			passed: details.classification.isPublic,
			points: 30,
			detail: details.classification.label,
		},
		{
			label: "国家或地区",
			passed: Boolean(primary?.countryCode),
			points: 15,
			detail:
				[primary?.country, primary?.region, primary?.city]
					.filter(Boolean)
					.join(" · ") || "未取得",
		},
		{
			label: "ASN",
			passed: Boolean(primary?.asn),
			points: 20,
			detail: primary?.asn ? `AS${primary.asn}` : "未取得",
		},
		{
			label: "运营商 / 机构",
			passed: Boolean(primary?.isp || primary?.org),
			points: 15,
			detail: primary?.isp || primary?.org || "未取得",
		},
		{
			label: "时区",
			passed: Boolean(primary?.timezone),
			points: 5,
			detail: primary?.timezone || "未取得",
		},
		{
			label: "RDAP 注册信息",
			passed: Boolean(details.rdap),
			points: 10,
			detail: details.rdap?.name || details.rdap?.handle || "未取得",
		},
		{
			label: "多源国家一致",
			passed: details.sourcesAgree,
			points: 5,
			detail:
				details.sourcesAgree === null
					? "至少一个来源不可用"
					: details.sourcesAgree
						? "一致"
						: "不一致",
		},
	];
	const score = checks.reduce(
		(total, check) => total + (check.passed === true ? check.points : 0),
		0,
	);
	const grade = !details.classification.isPublic
		? "非公网地址"
		: score >= 90
			? "公开信息完整"
			: score >= 70
				? "公开信息较完整"
				: score >= 50
					? "公开信息有限"
					: "公开信息不足";
	return { score, grade, checks };
}

function detectExternalRisk(providers: ReputationProviderResults) {
	const abuse = providers.abuseipdb;
	const greynoise = providers.greynoise;
	const ip2 = providers.ip2location;
	if (
		(abuse?.abuseConfidenceScore ?? 0) >= 75 ||
		greynoise?.classification?.toLowerCase() === "malicious"
	) {
		return "high" as const;
	}
	if (
		(abuse?.abuseConfidenceScore ?? 0) >= 25 ||
		greynoise?.noise === true ||
		ip2?.isProxy === true
	) {
		return "caution" as const;
	}
	return null;
}

export function buildReputation(
	details: IpLookupDetails,
	providers: ReputationProviderResults,
	providerErrors: IpReputationResponse["reputation"]["providerErrors"],
): IpReputationResponse["reputation"] {
	const signals: string[] = [];
	const providerCount = Object.keys(providers).length;
	let riskLevel: IpReputationResponse["reputation"]["riskLevel"] = "unknown";
	let label = "信息不足";
	let summary =
		"当前只能根据公开归属信息做近似判断，不能据此确认 IP 安全或恶意。";

	if (!details.classification.isPublic) {
		riskLevel = "high";
		label = "非公网地址";
		summary = `${details.classification.label}不应作为公网用户信誉查询目标。`;
		signals.push(`${details.classification.label}，不进行外部信誉请求`);
	} else {
		const externalRisk = detectExternalRisk(providers);
		if (externalRisk === "high") {
			riskLevel = "high";
			label = "发现高风险信号";
			summary = "至少一个已配置的信誉源给出较高风险结果，请结合原站语义复核。";
		} else if (externalRisk === "caution") {
			riskLevel = "caution";
			label = "发现需复核信号";
			summary = "已配置来源返回代理、扫描噪声或中等风险提示，建议进一步核验。";
		} else if (providerCount > 0) {
			riskLevel = "limited";
			label = "已配置来源未见明显异常";
			summary = "已配置来源没有返回高风险标记，但来源数量有限，不能等同于安全认证。";
		} else {
			riskLevel = "limited";
			label = "仅有基础近似信息";
			summary =
				"未配置需要 API Key 的信誉数据源，当前仅展示公开归属和一致性线索。";
		}

		if (details.sourcesAgree === false) {
			signals.push("两个地理来源返回的国家不一致，可能存在数据库差异或代理链路");
		}
		if (!(details.ipwho ?? details.geojs)?.asn) {
			signals.push("未取得 ASN，网络归属信息不完整");
		}
	}

	const abuse = providers.abuseipdb;
	if (abuse) {
		signals.push(
			`AbuseIPDB 滥用置信度 ${abuse.abuseConfidenceScore}/100，报告数 ${abuse.totalReports}`,
		);
	}
	const greynoise = providers.greynoise;
	if (greynoise) {
		signals.push(
			`GreyNoise：${greynoise.classification || (greynoise.noise ? "已观测到扫描噪声" : "未发现明显噪声")}${greynoise.name ? `（${greynoise.name}）` : ""}`,
		);
	}
	const ip2 = providers.ip2location;
	if (ip2) {
		signals.push(
			`IP2Location：${ip2.isProxy ? `检测到代理${ip2.proxyType ? `（${ip2.proxyType}）` : ""}` : "未标记为代理"}`,
		);
	}
	if (providerCount === 0) {
		signals.push(
			"未配置 AbuseIPDB、GreyNoise 或 IP2Location API Key，无法读取第三方信誉评分",
		);
	}
	if (Object.keys(providerErrors).length > 0) {
		signals.push("部分可选信誉源请求失败，结果可能不完整");
	}

	return {
		riskLevel,
		label,
		summary,
		signals,
		confidence: "low",
		approximate: true,
		limitation:
			"高精度 IP 风控没有公开免费接口。本结果只用于辅助排查，不等同于 AbuseIPDB、Scamalytics、GreyNoise 等商业风控结论。",
		providers,
		providerErrors,
	};
}

export function normalizeAbuseIpdb(data: {
	data?: {
		abuseConfidenceScore?: number;
		totalReports?: number;
		numDistinctUsers?: number;
		lastReportedAt?: string;
		usageType?: string;
		countryCode?: string;
	};
}): AbuseIpdbSummary | null {
	const item = data.data;
	if (!item || typeof item.abuseConfidenceScore !== "number") return null;
	return {
		abuseConfidenceScore: item.abuseConfidenceScore,
		totalReports: item.totalReports ?? 0,
		numDistinctUsers: item.numDistinctUsers ?? 0,
		lastReportedAt: item.lastReportedAt,
		usageType: item.usageType,
		countryCode: item.countryCode,
	};
}

export function normalizeGreynoise(data: {
	noise?: boolean;
	riot?: boolean;
	classification?: string;
	name?: string;
	last_seen?: string;
}): GreyNoiseSummary | null {
	if (typeof data.noise !== "boolean" && typeof data.riot !== "boolean") return null;
	return {
		noise: data.noise ?? false,
		riot: data.riot ?? false,
		classification: data.classification,
		name: data.name,
		lastSeen: data.last_seen,
	};
}

export function normalizeIp2Location(data: {
	country_code?: string;
	as?: string;
	is_proxy?: boolean;
	proxy_type?: string;
	proxy_provider?: string;
}): Ip2LocationSummary | null {
	if (typeof data.is_proxy !== "boolean") return null;
	return {
		countryCode: data.country_code,
		as: data.as,
		isProxy: data.is_proxy,
		proxyType: data.proxy_type,
		proxyProvider: data.proxy_provider,
	};
}
