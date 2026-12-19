"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FiCheck, FiLoader, FiSearch, FiX } from "react-icons/fi";
import {
	BUTTON_CLASS,
	CARD_CLASS,
	GHOST_BUTTON_CLASS,
	INPUT_CLASS,
} from "@/components/tools/tool-ui";
import type {
	IpGeoSource,
	IpLookupDetails,
	IpQualitySummary,
	IpReputationResponse,
} from "@/lib/ip/types";
import {
	buildIpMarkdownReport,
	downloadJsonReport,
	downloadTextFile,
} from "@/lib/ip/report";

interface LookupResponse {
	lookup: IpLookupDetails;
	quality: IpQualitySummary;
}

type LookupResult =
	| { mode: "quality"; data: LookupResponse }
	| { mode: "reputation"; data: IpReputationResponse };

async function detectCurrentIp(): Promise<string | null> {
	try {
		const response = await fetch("https://ipwho.is/", {
			cache: "no-store",
			credentials: "omit",
		});
		if (response.ok) {
			const data = (await response.json()) as { ip?: string; success?: boolean };
			if (data.success !== false && data.ip) return data.ip;
		}
	} catch {
		// 继续尝试第二个公开来源。
	}
	try {
		const response = await fetch("https://get.geojs.io/v1/ip.json", {
			cache: "no-store",
			credentials: "omit",
		});
		if (!response.ok) return null;
		const data = (await response.json()) as { ip?: string };
		return data.ip || null;
	} catch {
		return null;
	}
}

async function edgeIpFallback(): Promise<string | null> {
	try {
		const response = await fetch("/api/ip/me/", { cache: "no-store" });
		if (!response.ok) return null;
		const data = (await response.json()) as { available?: boolean; ip?: string };
		return data.available && data.ip ? data.ip : null;
	} catch {
		return null;
	}
}

function countryLabel(code?: string) {
	if (!code) return "";
	try {
		return new Intl.DisplayNames(["zh-CN"], { type: "region" }).of(code) || code;
	} catch {
		return code;
	}
}

function geoLabel(geo?: IpGeoSource) {
	return [countryLabel(geo?.countryCode) || geo?.country, geo?.region, geo?.city]
		.filter(Boolean)
		.join(" · ");
}

function Metric({
	label,
	value,
	mono = false,
}: {
	label: string;
	value?: string | number | null;
	mono?: boolean;
}) {
	return (
		<div className="rounded-lg bg-zinc-50 px-3 py-2.5 dark:bg-zinc-800/60">
			<dt className="text-[11px] text-zinc-500 dark:text-zinc-400">{label}</dt>
			<dd
				className={`mt-0.5 break-all text-sm font-medium ${mono ? "font-mono" : ""}`}
			>
				{value || "—"}
			</dd>
		</div>
	);
}

function statusIcon(passed: boolean | null) {
	if (passed === true) {
		return <FiCheck aria-label="通过" className="text-emerald-600" />;
	}
	if (passed === false) return <FiX aria-label="未通过" className="text-rose-600" />;
	return <span className="text-zinc-400">—</span>;
}

export function IpLookupPanel({
	mode,
}: {
	mode: "quality" | "reputation";
}) {
	const [input, setInput] = useState("");
	const [result, setResult] = useState<LookupResult | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const userEditedRef = useRef(false);

	const runLookup = useCallback(
		async (target: string) => {
			const value = target.trim();
			if (!value) {
				setError("请输入 IPv4 或 IPv6 地址");
				return;
			}
			setLoading(true);
			setError(null);
			try {
				const endpoint =
					mode === "quality" ? "/api/ip/lookup/" : "/api/ip/reputation/";
				const response = await fetch(
					`${endpoint}?ip=${encodeURIComponent(value)}`,
					{ cache: "no-store" },
				);
				const data = (await response.json()) as
					| LookupResponse
					| IpReputationResponse
					| { error?: string };
				if (!response.ok) {
					throw new Error("error" in data ? data.error || "查询失败" : "查询失败");
				}
				if (mode === "quality") {
					setResult({ mode: "quality", data: data as LookupResponse });
				} else {
					setResult({
						mode: "reputation",
						data: data as IpReputationResponse,
					});
				}
			} catch (caught) {
				setError(caught instanceof Error ? caught.message : "查询失败");
			} finally {
				setLoading(false);
			}
		},
		[mode],
	);

	const detectMine = useCallback(async () => {
		userEditedRef.current = true;
		setLoading(true);
		setError(null);
		const ip = (await detectCurrentIp()) || (await edgeIpFallback());
		if (!ip) {
			setLoading(false);
			setError("无法读取当前出口 IP，请手动输入一个公网 IP");
			return;
		}
		setInput(ip);
		setLoading(false);
		await runLookup(ip);
	}, [runLookup]);

	useEffect(() => {
		let cancelled = false;
		void detectCurrentIp().then((ip) => {
			if (!cancelled && ip && !userEditedRef.current) {
				setInput(ip);
				void runLookup(ip);
			}
		});
		return () => {
			cancelled = true;
		};
	}, [runLookup]);

	const lookup = result?.data.lookup;
	const primary = lookup?.ipwho ?? lookup?.geojs;
	const quality =
		result?.mode === "quality" ? result.data.quality : undefined;
	const reputation =
		result?.mode === "reputation" ? result.data.reputation : undefined;

	return (
		<div className="grid gap-4">
			<form
				className={CARD_CLASS}
				onSubmit={(event) => {
					event.preventDefault();
					userEditedRef.current = true;
					void runLookup(input);
				}}
			>
				<label className="block">
					<span className="mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
						IP 地址
					</span>
					<div className="flex flex-col gap-2 sm:flex-row">
						<input
							value={input}
							onChange={(event) => {
								userEditedRef.current = true;
								setInput(event.target.value);
							}}
							placeholder="例如 8.8.8.8 或 2001:4860:4860::8888"
							className={`${INPUT_CLASS} font-mono`}
							autoComplete="off"
							spellCheck={false}
						/>
						<button type="submit" className={BUTTON_CLASS} disabled={loading}>
							{loading ? (
								<FiLoader
									aria-hidden
									className="animate-spin motion-reduce:animate-none"
								/>
							) : (
								<FiSearch aria-hidden />
							)}
							查询
						</button>
						<button
							type="button"
							className={GHOST_BUTTON_CLASS}
							disabled={loading}
							onClick={() => void detectMine()}
						>
							检测当前 IP
						</button>
					</div>
				</label>
				<p className="mt-2 text-[11px] leading-5 text-zinc-500 dark:text-zinc-400">
					私网、回环、保留和文档示例地址只做本地分类，不会发送给外部数据源。
				</p>
				{error ? (
					<p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
						{error}
					</p>
				) : null}
			</form>

			{loading && !lookup ? (
				<div className="grid gap-3 sm:grid-cols-2">
					{Array.from({ length: 4 }, (_, index) => (
						<div
							key={index}
							className="h-28 animate-pulse rounded-xl border border-black/10 bg-zinc-100 motion-reduce:animate-none dark:border-white/10 dark:bg-zinc-900"
						/>
					))}
				</div>
			) : null}

			{result?.mode === "quality" && lookup && quality ? (
				<>
					<section className={CARD_CLASS}>
						<div className="flex flex-wrap items-start justify-between gap-3">
							<div>
								<p className="text-xs text-zinc-500 dark:text-zinc-400">
									公开数据完整度
								</p>
								<p className="mt-1 text-lg font-semibold">{quality.grade}</p>
							</div>
							<div className="text-right">
								<p className="font-mono text-3xl font-bold">{quality.score}</p>
								<p className="text-[11px] text-zinc-500">满分 100</p>
							</div>
						</div>
						<div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
							<div
								className="h-full rounded-full bg-sky-500"
								style={{ width: `${quality.score}%` }}
							/>
						</div>
						<p className="mt-3 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
							该分数只衡量公开字段的完整度与多源一致性，不代表 IP 安全、线路速度或商业信誉评分。
						</p>
					</section>

					<section className={CARD_CLASS}>
						<div className="mb-3 flex flex-wrap items-center justify-between gap-2">
							<h2 className="text-sm font-semibold">基础信息</h2>
							<span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
								{lookup.classification.label}
							</span>
						</div>
						<dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
							<Metric label="IP" value={lookup.ip} mono />
							<Metric label="IP 版本" value={`IPv${lookup.classification.version}`} />
							<Metric label="国家/地区" value={geoLabel(primary)} />
							<Metric
								label="ASN"
								value={primary?.asn ? `AS${primary.asn}` : "—"}
								mono
							/>
							<Metric label="运营商" value={primary?.isp} />
							<Metric label="机构" value={primary?.org} />
							<Metric label="时区" value={primary?.timezone} />
							<Metric
								label="坐标"
								value={
									primary?.latitude !== undefined &&
									primary?.longitude !== undefined
										? `${primary.latitude.toFixed(4)}, ${primary.longitude.toFixed(5)}`
										: "—"
								}
								mono
							/>
							<Metric
								label="多源国家一致"
								value={
									lookup.sourcesAgree === null
										? "来源不足"
										: lookup.sourcesAgree
											? "一致"
											: "不一致"
								}
							/>
						</dl>
					</section>

					<section className={CARD_CLASS}>
						<h2 className="mb-3 text-sm font-semibold">数据完整度检查</h2>
						<ul className="grid gap-2">
							{quality.checks.map((check) => (
								<li
									key={check.label}
									className="flex items-start gap-2 rounded-lg bg-zinc-50 px-3 py-2 dark:bg-zinc-800/60"
								>
									<span className="mt-0.5">{statusIcon(check.passed)}</span>
									<div className="min-w-0 flex-1">
										<div className="flex justify-between gap-2 text-xs font-medium">
											<span>{check.label}</span>
											<span className="shrink-0 text-zinc-400">
												{check.points} 分
											</span>
										</div>
										<p className="mt-0.5 break-all text-[11px] text-zinc-500 dark:text-zinc-400">
											{check.detail}
										</p>
									</div>
								</li>
							))}
						</ul>
					</section>

					{lookup.classification.isPublic ? (
						<section className={CARD_CLASS}>
							<h2 className="mb-3 text-sm font-semibold">RDAP 注册信息</h2>
							{lookup.rdap ? (
								<dl className="grid gap-2 sm:grid-cols-2">
									<Metric label="网络名称" value={lookup.rdap.name} />
									<Metric label="注册编号" value={lookup.rdap.handle} mono />
									<Metric
										label="地址范围"
										value={
											lookup.rdap.startAddress
												? `${lookup.rdap.startAddress} – ${lookup.rdap.endAddress || "?"}`
												: "—"
										}
										mono
									/>
									<Metric label="注册国家" value={lookup.rdap.country} />
								</dl>
							) : (
								<p className="text-xs text-zinc-500 dark:text-zinc-400">
									当前未取得 RDAP 注册信息：{lookup.errors.rdap || "来源不可用"}
								</p>
							)}
						</section>
					) : null}
				</>
			) : null}

			{result?.mode === "reputation" && lookup && reputation ? (
				<>
					<section
						className={`${CARD_CLASS} ${
							reputation.riskLevel === "high"
								? "border-rose-300 dark:border-rose-500/30"
								: reputation.riskLevel === "caution"
									? "border-amber-300 dark:border-amber-500/30"
									: ""
						}`}
					>
						<p className="text-xs text-zinc-500 dark:text-zinc-400">近似判断</p>
						<h2 className="mt-1 text-xl font-semibold">{reputation.label}</h2>
						<p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-300">
							{reputation.summary}
						</p>
						<div className="mt-3 flex flex-wrap gap-2 text-[11px]">
							<span className="rounded-full bg-zinc-100 px-2.5 py-1 dark:bg-zinc-800">
								低置信度
							</span>
							<span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
								近似结果
							</span>
							<span className="rounded-full bg-zinc-100 px-2.5 py-1 font-mono dark:bg-zinc-800">
								{lookup.ip}
							</span>
						</div>
					</section>

					<section className={CARD_CLASS}>
						<h2 className="mb-3 text-sm font-semibold">风险线索</h2>
						<ul className="grid gap-2 text-xs leading-5 text-zinc-600 dark:text-zinc-300">
							{reputation.signals.map((signal) => (
								<li
									key={signal}
									className="rounded-lg bg-zinc-50 px-3 py-2 dark:bg-zinc-800/60"
								>
									{signal}
								</li>
							))}
						</ul>
					</section>

					<section className={CARD_CLASS}>
						<h2 className="mb-3 text-sm font-semibold">基础归属</h2>
						<dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
							<Metric label="国家/地区" value={geoLabel(primary)} />
							<Metric
								label="ASN"
								value={primary?.asn ? `AS${primary.asn}` : "—"}
								mono
							/>
							<Metric label="运营商/机构" value={primary?.isp || primary?.org} />
							<Metric label="地址类型" value={lookup.classification.label} />
							<Metric
								label="多源一致性"
								value={
									lookup.sourcesAgree === null
										? "来源不足"
										: lookup.sourcesAgree
											? "一致"
											: "不一致"
								}
							/>
							<Metric label="RDAP" value={lookup.rdap?.name || lookup.rdap?.handle} />
						</dl>
					</section>

					<div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
						{reputation.limitation}
					</div>
				</>
			) : null}

			{lookup && result ? (
				<section className={`${CARD_CLASS} flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between`}>
					<div>
						<h2 className="text-sm font-semibold">报告导出</h2>
						<p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
							导出当前公开数据、完整度与近似判断，报告不会回传服务器。
						</p>
					</div>
					<div className="flex flex-wrap gap-2">
						<button
							type="button"
							className={GHOST_BUTTON_CLASS}
							onClick={() =>
								downloadJsonReport(
									`gonav-${reputation ? "ip-reputation" : "ip-quality"}-${lookup.ip.replace(/[^a-zA-Z0-9]/g, "-")}.json`,
									{
										reportType: reputation ? "ip-reputation" : "ip-quality",
										generatedAt: new Date().toISOString(),
										...result.data,
									},
								)
							}
						>
							导出 JSON
						</button>
						<button
							type="button"
							className={GHOST_BUTTON_CLASS}
							onClick={() =>
								downloadTextFile(
									`gonav-${reputation ? "ip-reputation" : "ip-quality"}-${lookup.ip.replace(/[^a-zA-Z0-9]/g, "-")}.md`,
									buildIpMarkdownReport({ lookup, quality, reputation }),
									"text/markdown;charset=utf-8",
								)
							}
						>
							导出 Markdown
						</button>
					</div>
				</section>
			) : null}
		</div>
	);
}
