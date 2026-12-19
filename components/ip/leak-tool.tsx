"use client";

import { useState } from "react";
import { FiLoader, FiShield } from "react-icons/fi";
import {
	BUTTON_CLASS,
	CARD_CLASS,
} from "@/components/tools/tool-ui";
import { classifyIp } from "@/lib/ip/address";
import { downloadJsonReport } from "@/lib/ip/report";

interface IceCandidateResult {
	address: string;
	protocol: string;
	type: string;
	isPublic: boolean;
	hidden: boolean;
}

interface LeakResult {
	candidates: IceCandidateResult[];
	publicAddresses: string[];
	edgeIp: string | null;
	edgeUnavailableReason: string | null;
	conclusion: string;
}

function parseCandidate(value: string): IceCandidateResult | null {
	const match =
		/candidate:\S+\s+\d+\s+(tcp|udp)\s+\d+\s+(\S+)\s+\d+\s+typ\s+(\S+)/i.exec(
			value,
		);
	if (!match) return null;
	const address = match[2];
	const classification = classifyIp(address);
	return {
		address,
		protocol: match[1].toLowerCase(),
		type: match[3].toLowerCase(),
		isPublic: classification?.isPublic === true,
		hidden: !classification,
	};
}

async function gatherWebRtcCandidates() {
	if (typeof RTCPeerConnection === "undefined") {
		throw new Error("当前浏览器不支持 RTCPeerConnection");
	}
	const connection = new RTCPeerConnection({
		iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }],
	});
	const rawCandidates: string[] = [];
	try {
		connection.createDataChannel("go-nav-leak-check");
		await connection.setLocalDescription(await connection.createOffer());
		await new Promise<void>((resolve) => {
			let done = false;
			const finish = () => {
				if (done) return;
				done = true;
				window.clearTimeout(timer);
				connection.removeEventListener("icecandidate", onCandidate);
				connection.removeEventListener("icegatheringstatechange", onState);
				resolve();
			};
			const onCandidate = (event: RTCPeerConnectionIceEvent) => {
				if (!event.candidate) {
					finish();
					return;
				}
				rawCandidates.push(event.candidate.candidate);
			};
			const onState = () => {
				if (connection.iceGatheringState === "complete") finish();
			};
			const timer = window.setTimeout(finish, 8_000);
			connection.addEventListener("icecandidate", onCandidate);
			connection.addEventListener("icegatheringstatechange", onState);
			onState();
		});
	} finally {
		connection.close();
	}
	const seen = new Set<string>();
	const candidates = rawCandidates
		.map(parseCandidate)
		.filter((item): item is IceCandidateResult => Boolean(item))
		.filter((item) => {
			const key = `${item.type}:${item.address}`;
			if (seen.has(key)) return false;
			seen.add(key);
			return true;
		});
	return candidates;
}

async function readEdgeIp() {
	try {
		const response = await fetch("/api/ip/me/", { cache: "no-store" });
		const data = (await response.json()) as {
			available?: boolean;
			ip?: string;
			reason?: string;
		};
		return {
			ip: data.available && data.ip ? data.ip : null,
			reason: data.available ? null : data.reason || "无法读取站点边缘 IP",
		};
	} catch {
		return { ip: null, reason: "站点边缘接口请求失败" };
	}
}

export function LeakTool() {
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [result, setResult] = useState<LeakResult | null>(null);

	const run = async () => {
		setLoading(true);
		setError(null);
		try {
			const [candidates, edge] = await Promise.all([
				gatherWebRtcCandidates(),
				readEdgeIp(),
			]);
			const publicAddresses = Array.from(
				new Set(
					candidates
						.filter((candidate) => candidate.isPublic)
						.map((candidate) => candidate.address),
				),
			);
			let conclusion = "未发现 WebRTC 暴露的公网候选地址。";
			if (publicAddresses.length > 0) {
				conclusion = edge.ip
					? publicAddresses.every((address) => address === edge.ip)
						? `WebRTC 暴露的公网地址与站点出口 ${edge.ip} 一致。`
						: `WebRTC 公网地址（${publicAddresses.join("、")}）与站点出口 ${edge.ip} 不一致，可能存在代理分流。`
					: `WebRTC 暴露了公网地址：${publicAddresses.join("、")}。`;
			}
			setResult({
				candidates,
				publicAddresses,
				edgeIp: edge.ip,
				edgeUnavailableReason: edge.reason,
				conclusion,
			});
		} catch (caught) {
			setError(caught instanceof Error ? caught.message : "WebRTC 检测失败");
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="grid gap-4">
			<section className={CARD_CLASS}>
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<div>
						<h2 className="text-sm font-semibold">WebRTC 候选地址检测</h2>
						<p className="mt-1 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
							点击后会连接 Cloudflare 的公共 STUN 服务，检查浏览器是否暴露公网或内网候选地址。
						</p>
					</div>
					<button
						type="button"
						className={BUTTON_CLASS}
						disabled={loading}
						onClick={() => void run()}
					>
						{loading ? (
							<FiLoader
								aria-hidden
								className="animate-spin motion-reduce:animate-none"
							/>
						) : (
							<FiShield aria-hidden />
						)}
						{loading ? "检测中…" : "开始检测"}
					</button>
				</div>
				{error ? (
					<p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
						{error}
					</p>
				) : null}
			</section>

			{result ? (
				<>
					<section className={CARD_CLASS}>
						<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
							<div>
								<p className="text-xs text-zinc-500 dark:text-zinc-400">检测结论</p>
								<p className="mt-2 text-sm font-medium leading-6">
									{result.conclusion}
								</p>
								<p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
									本站边缘 IP：{result.edgeIp || result.edgeUnavailableReason || "不可用"}
								</p>
							</div>
							<button
								type="button"
								className={BUTTON_CLASS}
								onClick={() =>
									downloadJsonReport(
										`gonav-webrtc-report-${new Date().toISOString().slice(0, 10)}.json`,
										{
											reportType: "webrtc-leak",
											generatedAt: new Date().toISOString(),
											...result,
											dnsLeakTest: "not-tested-missing-authoritative-dns-domain",
										},
									)
								}
							>
								导出 JSON
							</button>
						</div>
					</section>

					<section className={CARD_CLASS}>
						<h2 className="mb-3 text-sm font-semibold">ICE 候选地址</h2>
						{result.candidates.length === 0 ? (
							<p className="text-xs text-zinc-500 dark:text-zinc-400">
								没有收集到可解析的候选地址，可能是浏览器隐藏了本地地址、STUN 被拦截或网络限制。
							</p>
						) : (
							<div className="overflow-x-auto">
								<table className="w-full min-w-[520px] text-left text-xs">
									<thead className="text-zinc-500 dark:text-zinc-400">
										<tr>
											<th className="border-b border-black/10 py-2 pr-3 font-medium dark:border-white/10">
												地址
											</th>
											<th className="border-b border-black/10 py-2 pr-3 font-medium dark:border-white/10">
												类型
											</th>
											<th className="border-b border-black/10 py-2 pr-3 font-medium dark:border-white/10">
												协议
											</th>
											<th className="border-b border-black/10 py-2 font-medium dark:border-white/10">
												分类
											</th>
										</tr>
									</thead>
									<tbody>
										{result.candidates.map((candidate) => (
											<tr key={`${candidate.type}:${candidate.address}`}>
												<td className="border-b border-black/5 py-2 pr-3 font-mono dark:border-white/5">
													{candidate.hidden ? "隐藏 / mDNS" : candidate.address}
												</td>
												<td className="border-b border-black/5 py-2 pr-3 dark:border-white/5">
													{candidate.type}
												</td>
												<td className="border-b border-black/5 py-2 pr-3 uppercase dark:border-white/5">
													{candidate.protocol}
												</td>
												<td className="border-b border-black/5 py-2 dark:border-white/5">
													{candidate.isPublic
														? "公网"
														: candidate.hidden
															? "不可解析"
															: "内网 / 本地"}
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						)}
					</section>
				</>
			) : null}

			<section className={CARD_CLASS}>
				<h2 className="text-sm font-semibold">DNS 泄露检测</h2>
				<p className="mt-2 text-xs leading-6 text-zinc-500 dark:text-zinc-400">
					真实 DNS 泄露检测需要网站拥有可记录解析请求的权威 DNS 域名。当前阶段没有接入这类域名，因此这里不伪造结果，状态明确标为“未检测”。
				</p>
				<div className="mt-3 rounded-lg bg-zinc-50 px-3 py-2 text-xs dark:bg-zinc-800/60">
					<span className="font-medium">当前状态：</span>
					未检测 DNS 解析器出口
				</div>
			</section>
		</div>
	);
}
