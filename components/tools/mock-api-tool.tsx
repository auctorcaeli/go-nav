"use client";

import { useState } from "react";
import {
	BUTTON_CLASS,
	CARD_CLASS,
	ErrorNote,
	Field,
	GHOST_BUTTON_CLASS,
	INPUT_CLASS,
} from "./tool-ui";

interface PublishResult {
	ok: boolean;
	slug: string;
	path: string;
	expiresAt: number;
	error?: string;
}

const TTL_OPTIONS = [
	{ value: 3600, label: "1 小时" },
	{ value: 86400, label: "1 天" },
	{ value: 604800, label: "7 天" },
];

export function MockApiTool() {
	const [data, setData] = useState(
		'{\n  "ok": true,\n  "message": "Hello from Go Nav",\n  "items": [1, 2, 3]\n}',
	);
	const [ttl, setTtl] = useState(3600);
	const [result, setResult] = useState<PublishResult | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	const publish = async () => {
		setLoading(true);
		setError(null);
		setResult(null);
		try {
			const parsed = JSON.parse(data) as unknown;
			const response = await fetch("/api/tools/mock/", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ data: parsed, ttlSeconds: ttl }),
			});
			const payload = (await response.json()) as PublishResult;
			if (!response.ok) throw new Error(payload.error || "发布失败");
			setResult(payload);
		} catch (caught) {
			setError(caught instanceof SyntaxError ? "JSON 格式不正确" : caught instanceof Error ? caught.message : "发布失败");
		} finally {
			setLoading(false);
		}
	};

	const fullUrl =
		result && typeof window !== "undefined"
			? `${window.location.origin}${result.path}`
			: "";

	return (
		<div className="grid gap-4">
			<div className={CARD_CLASS}>
				<div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_150px_auto] sm:items-end">
					<Field label="JSON 数据（最多 32KB）">
						<textarea
							value={data}
							onChange={(event) => setData(event.target.value)}
							className={`${INPUT_CLASS} min-h-56 resize-y font-mono text-xs`}
						/>
					</Field>
					<Field label="有效时间">
						<select
							className={INPUT_CLASS}
							value={ttl}
							onChange={(event) => setTtl(Number(event.target.value))}
						>
							{TTL_OPTIONS.map((option) => (
								<option key={option.value} value={option.value}>
									{option.label}
								</option>
							))}
						</select>
					</Field>
					<button
						type="button"
						className={BUTTON_CLASS}
						disabled={loading}
						onClick={() => void publish()}
					>
						{loading ? "发布中…" : "发布 Mock API"}
					</button>
				</div>
				<div className="mt-3">
					<ErrorNote message={error} />
				</div>
			</div>

			{result ? (
				<div className={CARD_CLASS}>
					<h2 className="text-sm font-semibold">接口已发布</h2>
					<p className="mt-2 break-all rounded-lg bg-zinc-50 p-3 font-mono text-xs dark:bg-zinc-800/60">
						GET {fullUrl}
					</p>
					<p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
						过期时间：{new Date(result.expiresAt).toLocaleString("zh-CN", { hour12: false })}
					</p>
					<div className="mt-3 flex flex-wrap gap-2">
						<button
							type="button"
							className={GHOST_BUTTON_CLASS}
							onClick={() => void navigator.clipboard?.writeText(fullUrl)}
						>
							复制接口地址
						</button>
						<a
							href={result.path}
							target="_blank"
							rel="noopener noreferrer"
							className={BUTTON_CLASS}
						>
							打开 JSON
						</a>
					</div>
				</div>
			) : null}

			<p className="text-xs leading-5 text-zinc-500 dark:text-zinc-400">
				数据存放在 Cloudflare KV 并按选择的时间自动过期；接口允许跨域 GET，不需要登录。请勿发布密钥、个人信息或违法内容。
			</p>
		</div>
	);
}
