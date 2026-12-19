"use client";

import { useState } from "react";
import { STRUCTURED_FORMATS, transformData, type StructuredFormat } from "@/lib/tools/data";
import { BUTTON_CLASS, CARD_CLASS, ErrorNote, Field, INPUT_CLASS, LABEL_CLASS, ResultBlock } from "./tool-ui";

const FORMAT_LABEL: Record<StructuredFormat, string> = {
	json: "JSON",
	yaml: "YAML",
	csv: "CSV",
};

const SAMPLE = `name,category,url
Go Nav,导航,https://8888023.xyz
FlareTools,开发,https://github.com/arctan303/FlareTools`;

export function DataTool() {
	const [input, setInput] = useState("");
	const [inputType, setInputType] = useState<StructuredFormat>("csv");
	const [outputType, setOutputType] = useState<StructuredFormat>("json");
	const [indent, setIndent] = useState(2);

	const result = transformData({
		input,
		inputType,
		outputType,
		indentSize: indent,
	});

	return (
		<div className="grid gap-4">
			<div className={CARD_CLASS}>
				<Field label="输入内容">
					<textarea
						className={`${INPUT_CLASS} min-h-48 resize-y font-mono text-xs`}
						value={input}
						placeholder="粘贴 JSON / YAML / CSV"
						onChange={(event) => setInput(event.target.value)}
					/>
				</Field>
				<div className="mt-3 flex flex-wrap items-end gap-3">
					<label className="block">
						<span className={LABEL_CLASS}>输入格式</span>
						<select
							className={`${INPUT_CLASS} w-auto`}
							value={inputType}
							onChange={(event) => setInputType(event.target.value as StructuredFormat)}
						>
							{STRUCTURED_FORMATS.map((format) => (
								<option key={format} value={format}>
									{FORMAT_LABEL[format]}
								</option>
							))}
						</select>
					</label>
					<label className="block">
						<span className={LABEL_CLASS}>输出格式</span>
						<select
							className={`${INPUT_CLASS} w-auto`}
							value={outputType}
							onChange={(event) => setOutputType(event.target.value as StructuredFormat)}
						>
							{STRUCTURED_FORMATS.map((format) => (
								<option key={format} value={format}>
									{FORMAT_LABEL[format]}
								</option>
							))}
						</select>
					</label>
					{outputType === "json" ? (
						<label className="block">
							<span className={LABEL_CLASS}>缩进</span>
							<select
								className={`${INPUT_CLASS} w-auto`}
								value={indent}
								onChange={(event) => setIndent(Number(event.target.value))}
							>
								<option value={2}>2 空格</option>
								<option value={4}>4 空格</option>
								<option value={8}>8 空格</option>
							</select>
						</label>
					) : null}
					<button type="button" className={BUTTON_CLASS} onClick={() => setInput(SAMPLE)}>
						填入示例
					</button>
					<button type="button" className={BUTTON_CLASS} onClick={() => setInput("")}>
						清空
					</button>
				</div>
			</div>

			<ErrorNote message={result.error || null} />
			<ResultBlock
				title={`输出 · ${FORMAT_LABEL[outputType]}`}
				value={result.output}
			/>
		</div>
	);
}
