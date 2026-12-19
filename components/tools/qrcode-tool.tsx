"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { BUTTON_CLASS, CARD_CLASS, ErrorNote, Field, INPUT_CLASS, LABEL_CLASS, ResultBlock } from "./tool-ui";

type ErrorCorrection = "L" | "M" | "Q" | "H";

const ERROR_TEXT: Record<string, string> = {
	"too-long": "内容过长，二维码塞不下，请精简后重试",
	"empty": "请输入要生成的内容",
};

export function QrcodeTool() {
	const [text, setText] = useState("https://8888023.xyz");
	const [level, setLevel] = useState<ErrorCorrection>("M");
	const [svg, setSvg] = useState("");
	const [dataUrl, setDataUrl] = useState("");
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (!text.trim()) {
			setSvg("");
			setDataUrl("");
			setError(null);
			return;
		}

		let cancelled = false;
		const timer = window.setTimeout(() => {
			void Promise.all([
				QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: level }),
				QRCode.toDataURL(text, {
					type: "image/png",
					margin: 1,
					width: 640,
					errorCorrectionLevel: level,
				}),
			])
				.then(([nextSvg, nextDataUrl]) => {
					if (cancelled) return;
					setSvg(nextSvg);
					setDataUrl(nextDataUrl);
					setError(null);
				})
				.catch((cause: unknown) => {
					if (cancelled) return;
					setSvg("");
					setDataUrl("");
					setError((cause as Error)?.message?.includes("too big") ? "too-long" : "too-long");
				});
		}, 200);

		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	}, [text, level]);

	const download = (format: "png" | "svg") => {
		if (format === "png") {
			if (!dataUrl) return;
			const link = document.createElement("a");
			link.href = dataUrl;
			link.download = "qrcode.png";
			link.click();
			return;
		}
		if (!svg) return;
		const blob = new Blob([svg], { type: "image/svg+xml" });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = "qrcode.svg";
		link.click();
		URL.revokeObjectURL(url);
	};

	return (
		<div className="grid gap-4">
			<div className={CARD_CLASS}>
				<Field label="要编码的内容">
					<textarea
						className={`${INPUT_CLASS} min-h-24 resize-y font-mono text-xs`}
						value={text}
						placeholder="网址、文本、Wi-Fi 配置串…"
						onChange={(event) => setText(event.target.value)}
					/>
				</Field>
				<div className="mt-3 flex flex-wrap items-end gap-3">
					<label className="block">
						<span className={LABEL_CLASS}>纠错等级</span>
						<select
							className={`${INPUT_CLASS} w-auto`}
							value={level}
							onChange={(event) => setLevel(event.target.value as ErrorCorrection)}
						>
							<option value="L">L（7%）容错最低</option>
							<option value="M">M（15%）推荐</option>
							<option value="Q">Q（25%）</option>
							<option value="H">H（30%）容错最高</option>
						</select>
					</label>
					<button type="button" className={BUTTON_CLASS} onClick={() => download("png")}>
						下载 PNG
					</button>
					<button type="button" className={BUTTON_CLASS} onClick={() => download("svg")}>
						下载 SVG
					</button>
				</div>
				{error ? (
					<div className="mt-3">
						<ErrorNote message={ERROR_TEXT[error] ?? error} />
					</div>
				) : null}
			</div>

			<div className={CARD_CLASS}>
				<h2 className="mb-3 text-sm font-semibold">二维码预览</h2>
				{svg ? (
					<div
						className="mx-auto w-full max-w-xs [&>svg]:h-auto [&>svg]:w-full"
						dangerouslySetInnerHTML={{ __html: svg }}
					/>
				) : (
					<p className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
						{text.trim() ? "生成中…" : "输入内容后这里出图"}
					</p>
				)}
				<div className="mt-3">
					<ResultBlock title="内容" value={text} onCopy={false} />
				</div>
			</div>
		</div>
	);
}
