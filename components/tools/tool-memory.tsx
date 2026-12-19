"use client";

import {
	useCallback,
	useEffect,
	useRef,
	useState,
	type ReactNode,
} from "react";
import { CARD_CLASS, GHOST_BUTTON_CLASS } from "./tool-ui";

const STORAGE_PREFIX = "go-nav:tool-memory:v1:";
const SHARE_PARAM = "s";
const MAX_SHARE_BYTES = 6_000;
const MAX_STORAGE_BYTES = 200_000;
const DEFAULT_OFF_TOOLS = new Set([
	"string",
	"jwt",
	"markdown",
	"diff",
	"text-share",
	"mock-api",
]);

interface SavedControl {
	key: string;
	value: string;
	checked: boolean;
}

interface SharedState {
	v: 1;
	values: SavedControl[];
}

function isFormControl(element: Element): element is HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement {
	return (
		element instanceof HTMLInputElement ||
		element instanceof HTMLTextAreaElement ||
		element instanceof HTMLSelectElement
	);
}

function controlsIn(container: HTMLElement | null) {
	if (!container) return [];
	return Array.from(
		container.querySelectorAll("input, textarea, select"),
	).filter(
		(element): element is HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement =>
			isFormControl(element) &&
			!(element instanceof HTMLInputElement && ["hidden", "button", "submit"].includes(element.type)),
	);
}

function controlKey(element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, occurrence: number) {
	const type = element instanceof HTMLInputElement ? element.type : element.tagName.toLowerCase();
	const name = element.getAttribute("name") || "";
	const placeholder = element.getAttribute("placeholder") || "";
	const aria = element.getAttribute("aria-label") || "";
	return `${element.tagName.toLowerCase()}:${type}:${name}:${placeholder}:${aria}#${occurrence}`;
}

function captureSnapshot(container: HTMLElement | null): SavedControl[] {
	const occurrences = new Map<string, number>();
	return controlsIn(container).map((element) => {
		const signature = controlKey(element, 0).replace(/#0$/, "");
		const occurrence = occurrences.get(signature) ?? 0;
		occurrences.set(signature, occurrence + 1);
		return {
			key: controlKey(element, occurrence),
			value: element.value,
			checked:
				element instanceof HTMLInputElement && element.type === "checkbox"
					? element.checked
					: false,
		};
	});
}

function applySnapshot(container: HTMLElement | null, values: SavedControl[]) {
	if (!container) return;
	const byKey = new Map(values.map((item) => [item.key, item]));
	const occurrences = new Map<string, number>();
	for (const element of controlsIn(container)) {
		const signature = controlKey(element, 0).replace(/#0$/, "");
		const occurrence = occurrences.get(signature) ?? 0;
		occurrences.set(signature, occurrence + 1);
		const saved = byKey.get(controlKey(element, occurrence));
		if (!saved) continue;

		if (element instanceof HTMLInputElement) {
			const setter = Object.getOwnPropertyDescriptor(
				HTMLInputElement.prototype,
				element.type === "checkbox" ? "checked" : "value",
			)?.set;
			setter?.call(
				element,
				element.type === "checkbox" ? saved.checked : saved.value,
			);
			element.dispatchEvent(new Event("input", { bubbles: true }));
			element.dispatchEvent(new Event("change", { bubbles: true }));
		} else if (element instanceof HTMLTextAreaElement) {
			const setter = Object.getOwnPropertyDescriptor(
				HTMLTextAreaElement.prototype,
				"value",
			)?.set;
			setter?.call(element, saved.value);
			element.dispatchEvent(new Event("input", { bubbles: true }));
			element.dispatchEvent(new Event("change", { bubbles: true }));
		} else {
			const setter = Object.getOwnPropertyDescriptor(
				HTMLSelectElement.prototype,
				"value",
			)?.set;
			setter?.call(element, saved.value);
			element.dispatchEvent(new Event("change", { bubbles: true }));
		}
	}
}

function toBase64Url(value: string) {
	const bytes = new TextEncoder().encode(value);
	let binary = "";
	for (const byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string) {
	const padded = value.replace(/-/g, "+").replace(/_/g, "/");
	const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
	return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

export function ToolMemory({
	tool,
	children,
}: {
	tool: string;
	children: ReactNode;
}) {
	const containerRef = useRef<HTMLDivElement>(null);
	const defaultsRef = useRef<SavedControl[]>([]);
	const enabledRef = useRef(false);
	const defaultEnabled = !DEFAULT_OFF_TOOLS.has(tool);
	const [enabled, setEnabled] = useState(defaultEnabled);
	const [ready, setReady] = useState(false);
	const [status, setStatus] = useState("");
	const [shareLink, setShareLink] = useState("");

	const storageKey = `${STORAGE_PREFIX}state:${tool}`;
	const enabledKey = `${STORAGE_PREFIX}enabled:${tool}`;

	const saveCurrent = useCallback(() => {
		if (!enabledRef.current || !containerRef.current) return;
		const json = JSON.stringify({
			v: 1,
			values: captureSnapshot(containerRef.current),
		} satisfies SharedState);
		if (new TextEncoder().encode(json).byteLength > MAX_STORAGE_BYTES) {
			setStatus("参数过大，未写入本地记忆");
			return;
		}
		try {
			window.localStorage.setItem(storageKey, json);
		} catch {
			setStatus("浏览器禁止写入本地记忆");
		}
	}, [storageKey]);

	useEffect(() => {
		enabledRef.current = enabled;
	}, [enabled]);

	useEffect(() => {
		const container = containerRef.current;
		defaultsRef.current = captureSnapshot(container);
		const savedEnabled = window.localStorage.getItem(enabledKey);
		const shouldEnable =
			savedEnabled === null ? defaultEnabled : savedEnabled === "1";
		setEnabled(shouldEnable);
		enabledRef.current = shouldEnable;

		const shared = new URLSearchParams(window.location.search).get(SHARE_PARAM);
		if (shared) {
			try {
				const decoded = JSON.parse(fromBase64Url(shared)) as SharedState;
				if (decoded?.v === 1 && Array.isArray(decoded.values)) {
					applySnapshot(container, decoded.values);
					setStatus("已从分享链接恢复参数");
				}
			} catch {
				setStatus("分享链接中的参数无法解析");
			}
		} else if (shouldEnable) {
			const stored = window.localStorage.getItem(storageKey);
			if (stored) {
				try {
					const decoded = JSON.parse(stored) as SharedState;
					if (decoded?.v === 1 && Array.isArray(decoded.values)) {
						applySnapshot(container, decoded.values);
						setStatus("已恢复上次参数");
					}
				} catch {
					window.localStorage.removeItem(storageKey);
				}
			}
		}
		setReady(true);
	}, [defaultEnabled, enabledKey, storageKey]);

	useEffect(() => {
		if (!ready || !containerRef.current) return;
		const container = containerRef.current;
		const onInput = () => saveCurrent();
		container.addEventListener("input", onInput, true);
		container.addEventListener("change", onInput, true);
		return () => {
			container.removeEventListener("input", onInput, true);
			container.removeEventListener("change", onInput, true);
		};
	}, [ready, saveCurrent]);

	const toggleMemory = () => {
		const next = !enabled;
		setEnabled(next);
		enabledRef.current = next;
		window.localStorage.setItem(enabledKey, next ? "1" : "0");
		if (next) {
			saveCurrent();
			setStatus("已开启参数记忆");
		} else {
			window.localStorage.removeItem(storageKey);
			setStatus("已关闭并清除参数记忆");
		}
	};

	const copyShareLink = async () => {
		try {
			const state = {
				v: 1,
				values: captureSnapshot(containerRef.current),
			} satisfies SharedState;
			const encoded = toBase64Url(JSON.stringify(state));
			if (new TextEncoder().encode(encoded).byteLength > MAX_SHARE_BYTES) {
				setStatus("参数过大，无法生成分享链接，请减少文本内容");
				return;
			}
			const url = new URL(window.location.href);
			url.searchParams.set(SHARE_PARAM, encoded);
			setShareLink(url.toString());
			await navigator.clipboard.writeText(url.toString());
			setStatus("分享链接已复制；链接包含当前表单内容，请勿分享敏感信息");
		} catch {
			setStatus("分享链接已生成但复制失败，可手动复制下方链接");
		}
	};

	const clearMemory = () => {
		window.localStorage.removeItem(storageKey);
		applySnapshot(containerRef.current, defaultsRef.current);
		setStatus("已清除记忆并恢复默认参数");
	};

	return (
		<div className="grid gap-4">
			<div className={`${CARD_CLASS} grid gap-3`}>
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<div>
						<h2 className="text-sm font-semibold">工具参数记忆</h2>
						<p className="mt-1 text-[11px] leading-5 text-zinc-500 dark:text-zinc-400">
							开启后只把表单参数保存在当前浏览器；含自由文本的工具默认关闭。
						</p>
					</div>
					<div className="flex flex-wrap gap-2">
						<button
							type="button"
							aria-pressed={enabled}
							disabled={!ready}
							onClick={toggleMemory}
							className={`${GHOST_BUTTON_CLASS} ${enabled ? "border-sky-400 text-sky-700 dark:text-sky-300" : ""}`}
						>
							{enabled ? "参数记忆：开" : "参数记忆：关"}
						</button>
						<button
							type="button"
							disabled={!ready}
							className={GHOST_BUTTON_CLASS}
							onClick={() => void copyShareLink()}
						>
							复制分享链接
						</button>
						<button
							type="button"
							disabled={!ready}
							className={GHOST_BUTTON_CLASS}
							onClick={clearMemory}
						>
							清除记忆
						</button>
					</div>
				</div>
				{status ? (
					<p role="status" className="text-[11px] text-zinc-500 dark:text-zinc-400">
						{status}
					</p>
				) : null}
				{shareLink ? (
					<input
						readOnly
						aria-label="工具分享链接"
						value={shareLink}
						onFocus={(event) => event.currentTarget.select()}
						className="w-full rounded-lg border border-black/10 bg-zinc-50 px-3 py-2 font-mono text-[11px] text-zinc-600 outline-none dark:border-white/10 dark:bg-zinc-800/60 dark:text-zinc-300"
					/>
				) : null}
			</div>
			<div ref={containerRef}>{children}</div>
		</div>
	);
}
