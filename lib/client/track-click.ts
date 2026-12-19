export interface ClickTrackPayload {
	kind: "site" | "ai" | "command";
	path?: string;
	title?: string;
	url?: string;
	siteId?: string;
	categoryId?: string;
}

/** 异步上报外链点击，不阻塞跳转；不包含 IP、Cookie 或用户标识。 */
export function trackClick(payload: ClickTrackPayload) {
	if (typeof window === "undefined") return;
	const body = JSON.stringify({
		...payload,
		path: payload.path || window.location.pathname,
	});
	try {
		if (navigator.sendBeacon) {
			const blob = new Blob([body], { type: "application/json" });
			if (navigator.sendBeacon("/api/track/", blob)) return;
		}
	} catch {
		// 继续使用 fetch keepalive 回退。
	}
	void fetch("/api/track/", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body,
		keepalive: true,
		cache: "no-store",
	}).catch(() => undefined);
}
