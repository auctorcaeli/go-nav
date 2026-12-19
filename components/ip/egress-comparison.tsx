"use client";

import { useCallback, useEffect, useState } from "react";
import { FiRefreshCw } from "react-icons/fi";
import {
	BUTTON_CLASS,
	CARD_CLASS,
	GHOST_BUTTON_CLASS,
} from "@/components/tools/tool-ui";
import type { IpGeoSource } from "@/lib/ip/types";
import { downloadJsonReport } from "@/lib/ip/report";

type ObservationState = "ok" | "error" | "unavailable";

interface Observation {
	source: string;
	state: ObservationState;
	ip?: string;
	geo?: Partial<IpGeoSource>;
	note?: string;
}

interface EdgeResponse {
	available: boolean;
	ip?: string;
	geo?: Partial<IpGeoSource>;
	reason?: string;
}

async function fetchJson<T>(url: string, timeoutMs = 9_000): Promise<T> {
	const controller = new AbortController();
	const timer = window.setTimeout(() => controller.abort(), timeoutMs);
	try {
		const response = await fetch(url, {
			cache: "no-store",
			credentials: "omit",
			signal: controller.signal,
		});
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		return (await response.json()) as T;
	} finally {
		window.clearTimeout(timer);
	}
}

async function observeEdge(): Promise<Observation> {
	try {
		const data = await fetchJson<EdgeResponse>("/api/ip/me/");
		if (!data.available || !data.ip) {
			return {
				source: "站点边缘",
				state: "unavailable",
				note: data.reason || "无法读取访客 IP",
			};
		}
		return {
			source: "站点边缘",
			state: "ok",
			ip: data.ip,
			geo: data.geo,
		};
	} catch (error) {
		return {
			source: "站点边缘",
			state: "error",
			note: error instanceof Error ? error.message : "请求失败",
		};
	}
}

async function observeIpwho(): Promise<Observation> {
	try {
		const data = await fetchJson<{
			success?: boolean;
			ip?: string;
			country?: string;
			country_code?: string;
			region?: string;
			city?: string;
			timezone?: { id?: string };
			connection?: { asn?: number; isp?: string; org?: string };
			message?: string;
		}>("https://ipwho.is/");
		if (data.success === false || !data.ip) {
			throw new Error(data.message || "未返回 IP");
		}
		return {
			source: "ipwho.is",
			state: "ok",
			ip: data.ip,
			geo: {
				country: data.country,
				countryCode: data.country_code,
				region: data.region,
				city: data.city,
				timezone: data.timezone?.id,
				asn: data.connection?.asn,
				isp: data.connection?.isp,
				org: data.connection?.org,
			},
		};
	} catch (error) {
		return {
			source: "ipwho.is",
			state: "error",
			note: error instanceof Error ? error.message : "请求失败",
		};
	}
}

async function observeGeojs(): Promise<Observation> {
	try {
		const data = await fetchJson<{ ip?: string }>(
			"https://get.geojs.io/v1/ip.json",
		);
		if (!data.ip) throw new Error("未返回 IP");
		return { source: "GeoJS", state: "ok", ip: data.ip };
	} catch (error) {
		return {
			source: "GeoJS",
			state: "error",
			note: error instanceof Error ? error.message : "请求失败",
		};
	}
}

function locationText(geo?: Partial<IpGeoSource>) {
	if (!geo) return "";
	return [geo.country, geo.region, geo.city].filter(Boolean).join(" · ");
}

function countryLabel(code?: string) {
	if (!code) return "";
	try {
		return new Intl.DisplayNames(["zh-CN"], { type: "region" }).of(code) || code;
	} catch {
		return code;
	}
}

export function EgressComparison() {
	const [loading, setLoading] = useState(true);
	const [observations, setObservations] = useState<Observation[]>([]);
	const [checkedAt, setCheckedAt] = useState("");

	const run = useCallback(async () => {
		setLoading(true);
		try {
			const results = await Promise.all([
				observeEdge(),
				observeIpwho(),
				observeGeojs(),
			]);
			setObservations(results);
			setCheckedAt(
				new Intl.DateTimeFormat("zh-CN", {
					dateStyle: "short",
					timeStyle: "medium",
				}).format(new Date()),
			);
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void run();
	}, [run]);

	const successful = observations.filter(
		(item): item is Observation & { ip: string } =>
			item.state === "ok" && Boolean(item.ip),
	);
	const uniqueIps = new Set(successful.map((item) => item.ip));
	const summary = loading
		? "正在向三个独立观测点查询当前出口 IP…"
		: uniqueIps.size > 1
			? `发现 ${uniqueIps.size} 个不同出口 IP，可能存在代理分流、负载均衡或测试路径差异。`
			: uniqueIps.size === 1 && successful.length === observations.length
				? "三个观测点看到的出口 IP 一致。"
				: successful.length > 0
					? `已取得 ${successful.length} 个观测结果，其余来源暂不可用。`
					: "所有观测点均暂不可用，请稍后重试。";

	return (
		<div className="grid gap-4">
			<div
				className={`${CARD_CLASS} flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between`}
			>
				<div>
					<p className="text-sm font-semibold">{summary}</p>
					<p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
						{checkedAt ? `检测时间：${checkedAt}` : "首次检测会自动进行"}
					</p>
				</div>
				<button
					type="button"
					className={BUTTON_CLASS}
					disabled={loading}
					onClick={() => void run()}
				>
					<FiRefreshCw
						aria-hidden
						className={loading ? "animate-spin motion-reduce:animate-none" : ""}
					/>
					{loading ? "检测中…" : "重新检测"}
				</button>
				{observations.length > 0 ? (
					<button
						type="button"
						className={GHOST_BUTTON_CLASS}
						onClick={() =>
							downloadJsonReport(
								`gonav-egress-report-${new Date().toISOString().slice(0, 10)}.json`,
								{
									reportType: "egress-comparison",
									generatedAt: new Date().toISOString(),
									checkedAt,
									summary,
									observations,
								},
							)
						}
					>
						导出报告
					</button>
				) : null}
			</div>

			<div className="grid gap-3 md:grid-cols-3">
				{loading && observations.length === 0
					? Array.from({ length: 3 }, (_, index) => (
							<div
								key={index}
								className="h-40 animate-pulse rounded-xl border border-black/10 bg-zinc-100 motion-reduce:animate-none dark:border-white/10 dark:bg-zinc-900"
							/>
						))
					: observations.map((item) => (
							<article key={item.source} className={CARD_CLASS}>
								<div className="flex items-center justify-between gap-2">
									<h2 className="text-sm font-semibold">{item.source}</h2>
									<span
										className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
											item.state === "ok"
												? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
												: item.state === "unavailable"
													? "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
													: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
										}`}
									>
										{item.state === "ok"
											? "已取得"
											: item.state === "unavailable"
												? "当前不可用"
												: "请求失败"}
									</span>
								</div>
								<p className="mt-4 break-all font-mono text-lg font-semibold">
									{item.ip || "—"}
								</p>
								<p className="mt-2 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
									{locationText(item.geo) ||
										item.note ||
										"该来源只返回 IP 地址"}
								</p>
								{item.geo?.countryCode ? (
									<p className="mt-1 text-[11px] text-zinc-400 dark:text-zinc-500">
										{countryLabel(item.geo.countryCode)}
										{item.geo.asn ? ` · AS${item.geo.asn}` : ""}
									</p>
								) : null}
							</article>
						))}
			</div>

			<div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
				出口对比只能反映公开站点当下看到的地址，不等同于线路质量或匿名性检测。检测会分别请求本站边缘、ipwho.is 与 GeoJS；不会上传浏览器指纹或账号信息。
			</div>
		</div>
	);
}
