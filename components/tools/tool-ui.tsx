"use client";

import type { ReactNode } from "react";

export const INPUT_CLASS =
	"w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm outline-none transition focus:border-zinc-400 dark:border-white/10 dark:bg-zinc-950 dark:focus:border-zinc-600";

export const BUTTON_CLASS =
	"inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-500 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200";

export const GHOST_BUTTON_CLASS =
	"inline-flex items-center justify-center gap-1.5 rounded-lg border border-black/10 px-3 py-2 text-sm font-medium transition hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-500 dark:border-white/10 dark:hover:bg-zinc-800";

export const LABEL_CLASS = "mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400";

export const CARD_CLASS =
	"rounded-xl border border-black/10 bg-white p-4 dark:border-white/10 dark:bg-zinc-900";

export function Field({
	label,
	children,
}: {
	label: string;
	children: ReactNode;
}) {
	return (
		<label className="block">
			<span className={LABEL_CLASS}>{label}</span>
			{children}
		</label>
	);
}

export function ResultBlock({
	title,
	value,
	onCopy = true,
}: {
	title: string;
	value: string;
	onCopy?: boolean;
}) {
	return (
		<div className={CARD_CLASS}>
			<div className="mb-2 flex items-center justify-between gap-2">
				<span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{title}</span>
				{onCopy && value ? (
					<button
						type="button"
						className="rounded border border-black/10 px-2 py-0.5 text-[11px] text-zinc-500 hover:bg-zinc-50 dark:border-white/10 dark:hover:bg-zinc-800"
						onClick={() => {
							void navigator.clipboard?.writeText(value);
						}}
					>
						复制
					</button>
				) : null}
			</div>
			<pre className="max-h-72 overflow-auto whitespace-pre-wrap break-all font-mono text-xs leading-5 text-zinc-800 dark:text-zinc-200">
				{value || "—"}
			</pre>
		</div>
	);
}

export function ErrorNote({ message }: { message?: string | null }) {
	if (!message) return null;
	return (
		<p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
			{message}
		</p>
	);
}
