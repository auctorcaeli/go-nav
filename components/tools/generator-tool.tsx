"use client";

import { useState } from "react";
import { generatePassword, generateUuid, type PasswordOptions } from "@/lib/tools/generator";
import { BUTTON_CLASS, CARD_CLASS, ErrorNote, Field, INPUT_CLASS, ResultBlock } from "./tool-ui";

export function GeneratorTool() {
	const [options, setOptions] = useState<PasswordOptions>({
		lowercase: true,
		uppercase: true,
		numbers: true,
		symbols: false,
		length: 16,
	});
	const [password, setPassword] = useState("");
	const [uuid, setUuid] = useState("");

	const toggle = (key: keyof Omit<PasswordOptions, "length">) => {
		setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
	};

	const handleGenerate = () => {
		const result = generatePassword(options);
		setPassword(result.value);
	};

	return (
		<div className="grid gap-4">
			<div className={CARD_CLASS}>
				<h2 className="mb-3 text-sm font-semibold">随机密码</h2>
				<div className="flex flex-wrap gap-4">
					{(
						[
							["lowercase", "小写字母"],
							["uppercase", "大写字母"],
							["numbers", "数字"],
							["symbols", "符号"],
						] as Array<[keyof Omit<PasswordOptions, "length">, string]>
					).map(([key, label]) => (
						<label key={key} className="flex items-center gap-2 text-sm">
							<input
								type="checkbox"
								checked={options[key]}
								onChange={() => toggle(key)}
								className="h-4 w-4 accent-zinc-900 dark:accent-white"
							/>
							{label}
						</label>
					))}
				</div>

				<div className="mt-4 max-w-xs">
					<Field label={`长度：${options.length}`}>
						<input
							type="range"
							min={4}
							max={64}
							value={options.length}
							className="w-full accent-zinc-900 dark:accent-white"
							onChange={(event) =>
								setOptions((prev) => ({ ...prev, length: Number(event.target.value) }))
							}
						/>
					</Field>
				</div>

				<div className="mt-4 flex flex-wrap gap-2">
					<button type="button" className={BUTTON_CLASS} onClick={handleGenerate}>
						生成密码
					</button>
					<button
						type="button"
						className="rounded-lg border border-black/10 px-3 py-2 text-sm dark:border-white/10"
						onClick={() => setUuid(generateUuid())}
					>
						生成 UUID
					</button>
				</div>

				<div className="mt-3">
					<ErrorNote
						message={
							password === "" && Object.values(options).slice(0, 4).every((value) => value === false)
								? "至少选择一种字符类型"
								: null
						}
					/>
				</div>
			</div>

			<ResultBlock title="密码" value={password} />
			<ResultBlock title="UUID v4" value={uuid} />

			<p className="text-xs text-zinc-500 dark:text-zinc-400">
				使用浏览器 <code className="font-mono">crypto.getRandomValues</code>，全程本地生成，不上传。
			</p>
		</div>
	);
}
