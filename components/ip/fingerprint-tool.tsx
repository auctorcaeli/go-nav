"use client";

import { useCallback, useEffect, useState } from "react";
import { FiRefreshCw } from "react-icons/fi";
import {
	BUTTON_CLASS,
	CARD_CLASS,
	GHOST_BUTTON_CLASS,
} from "@/components/tools/tool-ui";
import { downloadJsonReport } from "@/lib/ip/report";

interface FingerprintSignal {
	label: string;
	value: string;
	stable: boolean;
}

function webglInfo() {
	try {
		const canvas = document.createElement("canvas");
		const gl =
			canvas.getContext("webgl") ||
			(canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);
		if (!gl) return "浏览器未提供 WebGL";
		const extension = gl.getExtension("WEBGL_debug_renderer_info");
		const vendor = extension
			? gl.getParameter(extension.UNMASKED_VENDOR_WEBGL)
			: gl.getParameter(gl.VENDOR);
		const renderer = extension
			? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL)
			: gl.getParameter(gl.RENDERER);
		return `${String(vendor)} / ${String(renderer)}`;
	} catch {
		return "WebGL 信息不可用";
	}
}

function canvasSignature() {
	try {
		const canvas = document.createElement("canvas");
		canvas.width = 260;
		canvas.height = 64;
		const context = canvas.getContext("2d");
		if (!context) return "Canvas 不可用";
		const gradient = context.createLinearGradient(0, 0, 260, 64);
		gradient.addColorStop(0, "#0ea5e9");
		gradient.addColorStop(1, "#8b5cf6");
		context.fillStyle = gradient;
		context.fillRect(0, 0, 260, 64);
		context.fillStyle = "#ffffff";
		context.font = "19px Arial";
		context.fillText("Go Nav 指纹 Aa 0123 🛡️", 12, 39);
		return canvas.toDataURL("image/png");
	} catch {
		return "Canvas 不可用";
	}
}

async function sha256(value: string) {
	if (!globalThis.crypto?.subtle) {
		throw new Error("当前环境不支持 Web Crypto，无法生成 SHA-256 摘要");
	}
	const buffer = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(value),
	);
	return Array.from(new Uint8Array(buffer), (byte) =>
		byte.toString(16).padStart(2, "0"),
	).join("");
}

async function collectFingerprint() {
	const nav = navigator as Navigator & { deviceMemory?: number };
	const webgl = webglInfo();
	const canvas = canvasSignature();
	const canvasDigest = canvas.startsWith("data:image")
		? await sha256(canvas)
		: canvas;
	const languages = Array.from(nav.languages ?? []);
	const timezone =
		Intl.DateTimeFormat().resolvedOptions().timeZone || "未提供";
	const screenInfo = `${screen.width}×${screen.height}`;
	const stableValues: Record<string, unknown> = {
		userAgent: nav.userAgent,
		platform: nav.platform,
		languages,
		timezone,
		screen: screenInfo,
		colorDepth: screen.colorDepth,
		devicePixelRatio: window.devicePixelRatio,
		hardwareConcurrency: nav.hardwareConcurrency,
		deviceMemory: nav.deviceMemory,
		maxTouchPoints: nav.maxTouchPoints,
		cookieEnabled: nav.cookieEnabled,
		webgl,
		canvasDigest,
	};
	const digest = await sha256(JSON.stringify(stableValues));
	const signals: FingerprintSignal[] = [
		{ label: "User-Agent", value: nav.userAgent, stable: true },
		{ label: "平台", value: nav.platform || "未提供", stable: true },
		{ label: "语言", value: languages.join(", ") || "未提供", stable: true },
		{ label: "时区", value: timezone, stable: true },
		{ label: "屏幕尺寸", value: screenInfo, stable: true },
		{
			label: "窗口尺寸",
			value: `${window.innerWidth}×${window.innerHeight}`,
			stable: false,
		},
		{
			label: "像素比 / 色深",
			value: `${window.devicePixelRatio} / ${screen.colorDepth} bit`,
			stable: true,
		},
		{
			label: "CPU 逻辑核心数",
			value: nav.hardwareConcurrency ? String(nav.hardwareConcurrency) : "未提供",
			stable: true,
		},
		{
			label: "设备内存",
			value: nav.deviceMemory ? `${nav.deviceMemory} GB（近似）` : "未提供",
			stable: true,
		},
		{
			label: "触控点数",
			value: String(nav.maxTouchPoints ?? 0),
			stable: true,
		},
		{
			label: "Cookie 可用",
			value: nav.cookieEnabled ? "是" : "否",
			stable: false,
		},
		{
			label: "WebDriver 标记",
			value:
				typeof nav.webdriver === "boolean" ? String(nav.webdriver) : "未提供",
			stable: false,
		},
		{ label: "WebGL", value: webgl, stable: true },
		{ label: "Canvas 摘要", value: canvasDigest, stable: true },
	];
	return { digest, signals };
}

export function FingerprintTool() {
	const [digest, setDigest] = useState("");
	const [signals, setSignals] = useState<FingerprintSignal[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [copied, setCopied] = useState(false);

	const run = useCallback(async () => {
		setLoading(true);
		setError(null);
		setCopied(false);
		try {
			const result = await collectFingerprint();
			setDigest(result.digest);
			setSignals(result.signals);
		} catch (caught) {
			setError(caught instanceof Error ? caught.message : "指纹采集失败");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void run();
	}, [run]);

	const copyDigest = async () => {
		if (!digest) return;
		try {
			await navigator.clipboard.writeText(digest);
			setCopied(true);
		} catch {
			setCopied(false);
		}
	};

	return (
		<div className="grid gap-4">
			<section className={CARD_CLASS}>
				<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
					<div className="min-w-0">
						<p className="text-xs text-zinc-500 dark:text-zinc-400">
							SHA-256 指纹摘要
						</p>
						<p className="mt-2 break-all font-mono text-xs leading-6 sm:text-sm">
							{digest || (loading ? "正在计算…" : "—")}
						</p>
					</div>
					<div className="flex shrink-0 gap-2">
						<button
							type="button"
							className={BUTTON_CLASS}
							disabled={!digest}
							onClick={() => void copyDigest()}
						>
							{copied ? "已复制" : "复制摘要"}
						</button>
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
							重新检测
						</button>
						<button
							type="button"
							className={GHOST_BUTTON_CLASS}
							disabled={!digest}
							onClick={() =>
								downloadJsonReport(
									`gonav-browser-fingerprint-${new Date().toISOString().slice(0, 10)}.json`,
									{
										reportType: "browser-fingerprint",
										generatedAt: new Date().toISOString(),
										digest,
										signals,
									},
								)
							}
						>
							导出 JSON
						</button>
					</div>
				</div>
				{error ? (
					<p className="mt-3 text-xs text-rose-600 dark:text-rose-300">{error}</p>
				) : null}
				<p className="mt-3 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
					摘要只在浏览器本地计算和展示，不会上传到服务器。它用于观察浏览器特征是否稳定，不保证唯一识别真实身份。
				</p>
			</section>

			<section className={CARD_CLASS}>
				<h2 className="mb-3 text-sm font-semibold">公开浏览器特征</h2>
				<dl className="grid gap-2">
					{signals.map((signal) => (
						<div
							key={signal.label}
							className="grid gap-1 rounded-lg bg-zinc-50 px-3 py-2.5 dark:bg-zinc-800/60 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-3"
						>
							<dt className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
								{signal.label}
								{!signal.stable ? (
									<span className="ml-1.5 text-[10px] text-zinc-400">
										不计入摘要
									</span>
								) : null}
							</dt>
							<dd className="break-all font-mono text-[11px] leading-5 text-zinc-700 dark:text-zinc-300">
								{signal.value}
							</dd>
						</div>
					))}
				</dl>
			</section>
		</div>
	);
}
