"use client";

import { useEffect, useState } from "react";
import { analyzeString, decodeString, encodeString, hashString } from "@/lib/tools/string";
import { BUTTON_CLASS, CARD_CLASS, ErrorNote, Field, INPUT_CLASS, ResultBlock } from "./tool-ui";

type Format = "base64" | "url";

const ERROR_TEXT: Record<string, string> = {
	"invalid-base64": "不是合法的 Base64",
	"invalid-url-encoding": "不是合法的 URL 编码",
	"invalid-utf8": "Base64 解出的不是合法 UTF-8 文本",
};

export function StringTool() {
	const [input, setInput] = useState("");
	const [format, setFormat] = useState<Format>("base64");
	const [decoded, setDecoded] = useState<{ error: string | null; value: string }>({
		error: null,
		value: "",
	});
	const [hashes, setHashes] = useState<{ sha1: string; sha256: string }>({
		sha1: "",
		sha256: "",
	});
	const [hashing, setHashing] = useState(false);

	useEffect(() => {
		setDecoded(decodeString(input, format));
	}, [input, format]);

	useEffect(() => {
		if (!input) {
			setHashes({ sha1: "", sha256: "" });
			return;
		}
		let cancelled = false;
		setHashing(true);
		const timer = window.setTimeout(() => {
			void hashString(input).then((value) => {
				if (cancelled) return;
				setHashes(value);
				setHashing(false);
			});
		}, 200);
		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	}, [input]);

	const analysis = analyzeString(input);

	return (
		<div className="grid gap-4">
			<div className={CARD_CLASS}>
				<Field label="输入文本">
					<textarea
						className={`${INPUT_CLASS} min-h-32 resize-y font-mono text-xs`}
						value={input}
						placeholder="任意文本，编码与统计都在浏览器本地完成"
						onChange={(event) => setInput(event.target.value)}
					/>
				</Field>
				<div className="mt-3 flex flex-wrap items-end gap-3">
					<label className="block">
						<span className="mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
							编码格式
						</span>
						<select
							className={`${INPUT_CLASS} w-auto`}
							value={format}
							onChange={(event) => setFormat(event.target.value as Format)}
						>
							<option value="base64">Base64</option>
							<option value="url">URL（百分号编码）</option>
						</select>
					</label>
					<button
						type="button"
						className={BUTTON_CLASS}
						onClick={() => setInput(encodeString(input, format))}
					>
						编码当前输入
					</button>
					<button type="button" className={BUTTON_CLASS} onClick={() => setInput("")}>
						清空
					</button>
				</div>
			</div>

			<div className="grid gap-4 sm:grid-cols-2">
				<ResultBlock title={`${format === "base64" ? "Base64" : "URL"} 编码结果`} value={encodeString(input, format)} />
				<div className="grid gap-3">
					<ErrorNote message={decoded.error ? ERROR_TEXT[decoded.error] : null} />
					<ResultBlock title="解码结果" value={decoded.value} />
				</div>
			</div>

			<div className={CARD_CLASS}>
				<h2 className="mb-3 text-sm font-semibold">字数统计</h2>
				<dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
					{[
						{ label: "字符数", value: analysis.stats.chars },
						{ label: "字节数（UTF-8）", value: analysis.stats.bytes },
						{ label: "行数", value: analysis.stats.lines },
						{ label: "词数", value: analysis.stats.words },
					].map((item) => (
						<div key={item.label} className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800/60">
							<dt className="text-[11px] text-zinc-500 dark:text-zinc-400">{item.label}</dt>
							<dd className="mt-0.5 text-lg font-semibold tabular-nums">{item.value}</dd>
						</div>
					))}
				</dl>
			</div>

			<div className={CARD_CLASS}>
				<h2 className="mb-3 text-sm font-semibold">SHA 摘要</h2>
				<div className="grid gap-3">
					<ResultBlock title={hashing ? "计算中…" : "SHA-1"} value={hashes.sha1} />
					<ResultBlock title={hashing ? "计算中…" : "SHA-256"} value={hashes.sha256} />
				</div>
			</div>
		</div>
	);
}
