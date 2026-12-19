// 自实现 JWT 解码（不验证签名），避免引入 jwt-decode。
function base64UrlDecode(input: string): string {
	const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
	const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
	const binary = atob(padded);
	const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
	return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

export function decodeJwt(token: string): {
	error: string | null;
	header: string;
	payload: string;
} {
	const trimmed = token.trim();
	if (!trimmed) return { error: null, header: "", payload: "" };

	const parts = trimmed.split(".");
	if (parts.length < 2) return { error: "invalid-token", header: "", payload: "" };

	try {
		const header = JSON.parse(base64UrlDecode(parts[0]));
		const payload = JSON.parse(base64UrlDecode(parts[1]));
		return {
			error: null,
			header: JSON.stringify(header, null, 2),
			payload: JSON.stringify(payload, null, 2),
		};
	} catch {
		return { error: "invalid-token", header: "", payload: "" };
	}
}
