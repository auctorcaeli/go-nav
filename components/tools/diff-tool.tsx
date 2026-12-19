"use client";

import { useState } from "react";
import { compareText, type DiffMode } from "@/lib/tools/diff";
import { CARD_CLASS, ErrorNote, Field, GHOST_BUTTON_CLASS, INPUT_CLASS, LABEL_CLASS } from "./tool-ui";

const ERROR_TEXT: Record<string, string> = {
	"too-large": "文本过长，已超出本地对比上限（约 4000 个对比单元），请拆分后重试",
	"invalid-mode": "对比模式不正确",
};

export function DiffTool() {
	const [original, setOriginal] = useState("");
	const [modified, setModified] = useState("");
	const [mode, setMode] = useState<DiffMode>("lines");

	const result = compareText(original, modified, mode);
	const added = result.parts.filter((part) => part.type === "added").length;
	const removed = result.parts.filter((part) => part.type === "removed").length;

	return (
		<div className="grid gap-4">
			<div className="grid gap-4 lg:grid-cols-2">
				<div className={CARD_CLASS}>
					<Field label="原文">
						<textarea
							className={`${INPUT_CLASS} min-h-48 resize-y font-mono text-xs`}
							value={original}
							placeholder="粘贴原始文本"
							onChange={(event) => setOriginal(event.target.value)}
						/>
					</Field>
				</div>
				<div className={CARD_CLASS}>
					<Field label="修改后">
						<textarea
							className={`${INPUT_CLASS} min-h-48 resize-y font-mono text-xs`}
							value={modified}
							placeholder="粘贴修改后的文本"
							onChange={(event) => setModified(event.target.value)}
						/>
					</Field>
				</div>
			</div>

			<div className="flex flex-wrap items-end gap-3">
				<label className="block">
					<span className={LABEL_CLASS}>对比粒度</span>
					<select
						className={`${INPUT_CLASS} w-auto`}
						value={mode}
						onChange={(event) => setMode(event.target.value as DiffMode)}
					>
						<option value="lines">逐行</option>
						<option value="words">逐词</option>
						<option value="chars">逐字符</option>
					</select>
				</label>
				<button
					type="button"
					className={GHOST_BUTTON_CLASS}
					onClick={() => {
						setOriginal(modified);
						setModified(original);
					}}
				>
					交换两侧
				</button>
				<button
					type="button"
					className={GHOST_BUTTON_CLASS}
					onClick={() => {
						setOriginal("");
						setModified("");
					}}
				>
					清空
				</button>
			</div>

			<div className={CARD_CLASS}>
				<div className="mb-3 flex flex-wrap items-center justify-between gap-2">
					<h2 className="text-sm font-semibold">对比结果</h2>
					<p className="text-xs text-zinc-500 dark:text-zinc-400">
						<span className="text-emerald-600 dark:text-emerald-400">+{added} 新增</span>
						{" · "}
						<span className="text-red-600 dark:text-red-400">-{removed} 删除</span>
					</p>
				</div>
				<ErrorNote message={result.error ? ERROR_TEXT[result.error] : null} />
				{!result.error && result.parts.length === 0 ? (
					<p className="text-sm text-zinc-500 dark:text-zinc-400">两侧都为空，等你粘贴文本。</p>
				) : null}
				{!result.error && result.parts.length > 0 ? (
					<pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-zinc-50 p-3 font-mono text-xs leading-5 dark:bg-zinc-950">
						{result.parts.map((part, index) => (
							<span
								key={index}
								className={
									part.type === "added"
										? "bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200"
										: part.type === "removed"
											? "bg-red-100 text-red-900 line-through dark:bg-red-500/20 dark:text-red-200"
											: ""
								}
							>
								{part.value}
							</span>
						))}
					</pre>
				) : null}
			</div>
		</div>
	);
}
