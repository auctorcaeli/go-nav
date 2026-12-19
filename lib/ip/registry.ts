export interface IpToolMeta {
	slug: "home" | "quality" | "fingerprint" | "leak" | "reputation";
	title: string;
	description: string;
	label: string;
}

export const IP_TOOLS: IpToolMeta[] = [
	{
		slug: "home",
		title: "出口 IP 对比",
		label: "检测多个公开站点看到的出口 IP，发现代理或分流差异。",
		description: "对比本站边缘、ipwho.is 与 GeoJS 看到的外网 IP。",
	},
	{
		slug: "quality",
		title: "IP 质量与归属",
		label: "查询 IP 归属地、ASN、运营商、时区和 RDAP 注册信息。",
		description: "多源查询地理位置、网络归属与基础数据完整度。",
	},
	{
		slug: "fingerprint",
		title: "浏览器指纹",
		label: "读取浏览器公开特征并生成 SHA-256 指纹摘要，全程本地。",
		description: "查看 User-Agent、屏幕、时区、语言、WebGL 与画布特征。",
	},
	{
		slug: "leak",
		title: "WebRTC 与泄露检测",
		label: "检测 WebRTC 可见出口 IP，并说明 DNS 泄露检测的边界。",
		description: "通过 STUN 观察 WebRTC 候选地址，区分公网、内网和隐藏地址。",
	},
	{
		slug: "reputation",
		title: "IP 风险近似判断",
		label: "按公开归属、一致性及可配置信誉源给出近似风险线索。",
		description: "明确标注近似性质，不把免费来源包装成高精度商业风控。",
	},
];
