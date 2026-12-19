"use client";

import { useState } from "react";
import {
	BUTTON_CLASS,
	CARD_CLASS,
	ErrorNote,
	Field,
	INPUT_CLASS,
	ResultBlock,
} from "./tool-ui";

interface DnsResult {
	status: number;
	cached?: boolean;
	answers: Array<{ name: string; type?: number; ttl?: number; data: string }>;
}

interface HeaderResult {
	finalUrl: string;
	status: number;
	statusText: string;
	headers: Record<string, string>;
}

function formatNumberType(type?: number) {
	const map: Record<number, string> = {
		1: "A",
		2: "NS",
		5: "CNAME",
		6: "SOA",
		15: "MX",
		16: "TXT",
		28: "AAAA",
	};
	return type ? (map[type] ?? String(type)) : "";
}

export function NetworkTool() {
	const [current, setCurrent] = useState("");
	const [currentError, setCurrentError] = useState<string | null>(null);
	const [currentLoading, setCurrentLoading] = useState(false);
	const [domain, setDomain] = useState("example.com");
	const [dnsType, setDnsType] = useState("A");
	const [dnsResult, setDnsResult] = useState<DnsResult | null>(null);
	const [dnsError, setDnsError] = useState<string | null>(null);
	const [dnsLoading, setDnsLoading] = useState(false);
	const [url, setUrl] = useState("https://example.com");
	const [headerResult, setHeaderResult] = useState<HeaderResult | null>(null);
	const [headerError, setHeaderError] = useState<string | null>(null);
	const [headerLoading, setHeaderLoading] = useState(false);

	const checkCurrent = async () => {
		setCurrentLoading(true);
		setCurrentError(null);
		setCurrent("");
		try {
			const meRes = await fetch("/api/ip/me/", { cache: "no-store" });
			const me = (await meRes.json()) as {
				available?: boolean;
				ip?: string;
				reason?: string;
			};
			if (!me.available || !me.ip) throw new Error(me.reason || "无法读取当前 IP");
			const lookupRes = await fetch(
				`/api/ip/lookup/?ip=${encodeURIComponent(me.ip)}`,
				{ cache: "no-store" },
			);
			const lookup = await lookupRes.json();
			if (!lookupRes.ok) throw new Error(lookup.error || "查询失败");
			const geo = lookup.lookup?.ipwho ?? lookup.lookup?.geojs;
			setCurrent(
				JSON.stringify(
					{
						ip: me.ip,
						country: geo?.country,
						asn: geo?.asn ? `AS${geo.asn}` : null,
						isp: geo?.isp || geo?.org,
						confidence: lookup.quality?.grade,
					},
					null,
					2,
				),
			);
		} catch (error) {
			setCurrentError(error instanceof Error ? error.message : "查询失败");
		} finally {
			setCurrentLoading(false);
		}
	};

	const queryDns = async () => {
		setDnsLoading(true);
		setDnsError(null);
		try {
			const response = await fetch(
				`/api/tools/network/?action=dns&name=${encodeURIComponent(domain)}&type=${encodeURIComponent(dnsType)}`,
				{ cache: "no-store" },
			);
			const data = (await response.json()) as DnsResult & { error?: string };
			if (!response.ok) throw new Error(data.error || "DNS 查询失败");
			setDnsResult(data);
		} catch (error) {
			setDnsError(error instanceof Error ? error.message : "DNS 查询失败");
			setDnsResult(null);
		} finally {
			setDnsLoading(false);
		}
	};

	const inspectHeaders = async () => {
		setHeaderLoading(true);
		setHeaderError(null);
		try {
			const response = await fetch(
				`/api/tools/network/?action=headers&url=${encodeURIComponent(url)}`,
				{ cache: "no-store" },
			);
			const data = (await response.json()) as HeaderResult & { error?: string };
			if (!response.ok) throw new Error(data.error || "响应头检查失败");
			setHeaderResult(data);
		} catch (error) {
			setHeaderError(error instanceof Error ? error.message : "响应头检查失败");
			setHeaderResult(null);
		} finally {
			setHeaderLoading(false);
		}
	};

	return (
		<div className="grid gap-4">
			<div className={CARD_CLASS}>
				<h2 className="mb-3 text-sm font-semibold">当前公网 IP 与 ASN</h2>
				<button
					type="button"
					className={BUTTON_CLASS}
					disabled={currentLoading}
					onClick={() => void checkCurrent()}
				>
					{currentLoading ? "查询中…" : "检测当前 IP / ASN"}
				</button>
				<div className="mt-3">
					<ErrorNote message={currentError} />
				</div>
				{current ? (
					<pre className="mt-3 overflow-auto rounded-lg bg-zinc-50 p-3 font-mono text-xs leading-5 dark:bg-zinc-800/60">
						{current}
					</pre>
				) : null}
			</div>

			<div className={CARD_CLASS}>
				<h2 className="mb-3 text-sm font-semibold">DNS 查询</h2>
				<div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_130px_auto] sm:items-end">
					<Field label="域名">
						<input
							className={INPUT_CLASS}
							value={domain}
							onChange={(event) => setDomain(event.target.value)}
						/>
					</Field>
					<Field label="记录类型">
						<select
							className={INPUT_CLASS}
							value={dnsType}
							onChange={(event) => setDnsType(event.target.value)}
						>
							{["A", "AAAA", "CNAME", "MX", "NS", "TXT", "SOA"].map((type) => (
								<option key={type}>{type}</option>
							))}
						</select>
					</Field>
					<button
						type="button"
						className={BUTTON_CLASS}
						disabled={dnsLoading}
						onClick={() => void queryDns()}
					>
						{dnsLoading ? "查询中…" : "查询 DNS"}
					</button>
				</div>
				<div className="mt-3">
					<ErrorNote message={dnsError} />
				</div>
				{dnsResult ? (
					<div className="mt-3">
						<ResultBlock
							title={`DNS 状态码 ${dnsResult.status}${dnsResult.cached ? " · KV 缓存" : ""}`}
							value={
								dnsResult.answers.length
									? dnsResult.answers
											.map(
												(answer) =>
													`${formatNumberType(answer.type)}\tTTL ${answer.ttl ?? "?"}\t${answer.data}`,
											)
											.join("\n")
									: "没有返回记录"
							}
						/>
					</div>
				) : null}
			</div>

			<div className={CARD_CLASS}>
				<h2 className="mb-3 text-sm font-semibold">HTTP 响应头检查</h2>
				<div className="flex flex-col gap-2 sm:flex-row sm:items-end">
					<div className="flex-1">
						<Field label="公网网址">
							<input
								className={INPUT_CLASS}
								value={url}
								onChange={(event) => setUrl(event.target.value)}
								placeholder="https://example.com"
							/>
						</Field>
					</div>
					<button
						type="button"
						className={BUTTON_CLASS}
						disabled={headerLoading}
						onClick={() => void inspectHeaders()}
					>
						{headerLoading ? "检查中…" : "检查响应头"}
					</button>
				</div>
				<div className="mt-3">
					<ErrorNote message={headerError} />
				</div>
				{headerResult ? (
					<div className="mt-3 grid gap-3">
						<ResultBlock
							title={`HTTP ${headerResult.status} ${headerResult.statusText}`}
							value={`请求地址：${url}\n最终地址：${headerResult.finalUrl}`}
						/>
						<ResultBlock
							title="响应头（已隐藏 Set-Cookie 等敏感头）"
							value={JSON.stringify(headerResult.headers, null, 2)}
						/>
					</div>
				) : null}
			</div>
		</div>
	);
}
