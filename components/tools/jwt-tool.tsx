"use client";

import { useState } from "react";
import { decodeJwt } from "@/lib/tools/jwt";
import { CARD_CLASS, ErrorNote, Field, INPUT_CLASS, ResultBlock } from "./tool-ui";

export function JwtTool() {
	const [token, setToken] = useState("");
	const result = decodeJwt(token);

	return (
		<div className="grid gap-4">
			<div className={CARD_CLASS}>
				<Field label="JWT（三段式，用 . 分隔）">
					<textarea
						className={`${INPUT_CLASS} min-h-24 resize-y font-mono text-xs`}
						value={token}
						placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
						onChange={(event) => setToken(event.target.value)}
					/>
				</Field>
				<div className="mt-3 flex flex-wrap gap-2">
					<button
						type="button"
						className="rounded-lg border border-black/10 px-3 py-2 text-sm dark:border-white/10"
						onClick={() => setToken("")}
					>
						清空
					</button>
				</div>
				<div className="mt-3">
					<ErrorNote
						message={result.error === "invalid-token" ? "无法解析：请确认是完整的 JWT" : null}
					/>
				</div>
			</div>

			<div className="grid gap-4 sm:grid-cols-2">
				<ResultBlock title="Header（头部）" value={result.header} />
				<ResultBlock title="Payload（载荷）" value={result.payload} />
			</div>

			<p className="text-xs text-zinc-500 dark:text-zinc-400">
				本工具只解码查看，<strong>不验证签名</strong>；所有解析都在浏览器本地完成。
			</p>
		</div>
	);
}
