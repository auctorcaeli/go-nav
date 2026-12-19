"use client";

import { useCallback, useEffect, useState } from "react";
import {
	BUTTON_CLASS,
	CARD_CLASS,
	ErrorNote,
	Field,
	GHOST_BUTTON_CLASS,
	INPUT_CLASS,
} from "./tool-ui";

interface ShareResponse {
	room: string;
	text: string;
	updatedAt: number;
	createdAt?: number;
	expiresIn?: number;
	error?: string;
}

export function TextShareTool() {
	const [room, setRoom] = useState("");
	const [text, setText] = useState("");
	const [updatedAt, setUpdatedAt] = useState(0);
	const [status, setStatus] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	const loadRoom = useCallback(
		async (target: string, silent = false) => {
			const value = target.trim().toUpperCase();
			if (!value) return;
			if (!silent) {
				setLoading(true);
				setError(null);
			}
			try {
				const response = await fetch(
					`/api/tools/text-share/?room=${encodeURIComponent(value)}`,
					{ cache: "no-store" },
				);
				const data = (await response.json()) as ShareResponse;
				if (!response.ok) throw new Error(data.error || "读取失败");
				setRoom(data.room);
				setUpdatedAt(data.updatedAt);
				setText((current) => (silent && document.activeElement?.tagName === "TEXTAREA" ? current : data.text));
				if (!silent) {
					window.history.replaceState(null, "", `?room=${data.room}`);
					setStatus("已载入房间内容");
				}
			} catch (caught) {
				if (!silent) setError(caught instanceof Error ? caught.message : "读取失败");
			} finally {
				if (!silent) setLoading(false);
			}
		},
		[],
	);

	useEffect(() => {
		const initialRoom = new URLSearchParams(window.location.search).get("room");
		if (initialRoom) void loadRoom(initialRoom);
	}, [loadRoom]);

	useEffect(() => {
		if (!room) return;
		const timer = window.setInterval(() => {
			void loadRoom(room, true);
		}, 3_000);
		return () => window.clearInterval(timer);
	}, [loadRoom, room]);

	const createRoom = async () => {
		setLoading(true);
		setError(null);
		try {
			const response = await fetch("/api/tools/text-share/", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ action: "create", text }),
			});
			const data = (await response.json()) as ShareResponse;
			if (!response.ok) throw new Error(data.error || "创建失败");
			setRoom(data.room);
			setUpdatedAt(data.updatedAt);
			window.history.replaceState(null, "", `?room=${data.room}`);
			setStatus("房间已创建，24 小时内有效");
		} catch (caught) {
			setError(caught instanceof Error ? caught.message : "创建失败");
		} finally {
			setLoading(false);
		}
	};

	const saveRoom = async () => {
		if (!room) {
			await createRoom();
			return;
		}
		setLoading(true);
		setError(null);
		try {
			const response = await fetch("/api/tools/text-share/", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ action: "update", room, text }),
			});
			const data = (await response.json()) as ShareResponse;
			if (!response.ok) throw new Error(data.error || "保存失败");
			setUpdatedAt(data.updatedAt);
			setStatus("已保存到共享房间");
		} catch (caught) {
			setError(caught instanceof Error ? caught.message : "保存失败");
		} finally {
			setLoading(false);
		}
	};

	const shareUrl =
		room && typeof window !== "undefined"
			? `${window.location.origin}/tools/text-share/?room=${room}`
			: "";

	return (
		<div className="grid gap-4">
			<div className={CARD_CLASS}>
				<div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
					<Field label="房间号（6 位，不区分大小写）">
						<input
							className={`${INPUT_CLASS} font-mono uppercase`}
							value={room}
							onChange={(event) => setRoom(event.target.value.toUpperCase())}
							placeholder="输入已有房间号，或点击新建"
							maxLength={6}
						/>
					</Field>
					<div className="flex gap-2">
						<button
							type="button"
							className={GHOST_BUTTON_CLASS}
							disabled={loading || !room}
							onClick={() => void loadRoom(room)}
						>
							打开房间
						</button>
						<button
							type="button"
							className={BUTTON_CLASS}
							disabled={loading}
							onClick={() => void createRoom()}
						>
							新建房间
						</button>
					</div>
				</div>
				{shareUrl ? (
					<div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800/60">
						<span className="text-xs text-zinc-500">分享链接</span>
						<a
							href={shareUrl}
							className="min-w-0 flex-1 truncate font-mono text-xs text-sky-700 dark:text-sky-300"
						>
							{shareUrl}
						</a>
						<button
							type="button"
							className={GHOST_BUTTON_CLASS}
							onClick={() => void navigator.clipboard?.writeText(shareUrl)}
						>
							复制
						</button>
					</div>
				) : null}
				<div className="mt-3">
					<ErrorNote message={error} />
				</div>
				{status ? (
					<p className="mt-2 text-xs text-emerald-700 dark:text-emerald-300">
						{status}
						{updatedAt ? ` · 更新于 ${new Date(updatedAt).toLocaleTimeString("zh-CN", { hour12: false })}` : ""}
					</p>
				) : null}
			</div>

			<div className={CARD_CLASS}>
				<Field label="共享文本（最多 24KB）">
					<textarea
						value={text}
						onChange={(event) => setText(event.target.value)}
						placeholder="粘贴需要在多个设备间共享的文本…"
						className={`${INPUT_CLASS} min-h-64 resize-y font-mono text-xs`}
					/>
				</Field>
				<button
					type="button"
					className={`${BUTTON_CLASS} mt-3`}
					disabled={loading}
					onClick={() => void saveRoom()}
				>
					{loading ? "保存中…" : room ? "保存到当前房间" : "创建并保存"}
				</button>
			</div>

			<p className="text-xs leading-5 text-zinc-500 dark:text-zinc-400">
				共享数据存放在 Cloudflare KV，24 小时未更新自动过期；页面每 3 秒轮询一次。任何拿到房间号的人都能读取和修改，请不要共享密钥或隐私信息。
			</p>
		</div>
	);
}
