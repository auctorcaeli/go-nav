// Base64 / URL 编解码与统计；摘要使用 Web Crypto（不引入 crypto-js）。
export interface StringStats {
	bytes: number;
	chars: number;
	lines: number;
	words: number;
}

export function utf8ToBase64(input: string): string {
	const bytes = new TextEncoder().encode(input);
	let binary = "";
	bytes.forEach((byte) => {
		binary += String.fromCharCode(byte);
	});
	return btoa(binary);
}

export function decodeString(
	input: string,
	format: "base64" | "url" = "base64",
): { error: string | null; value: string } {
	if (!input) return { error: null, value: "" };

	if (format === "url") {
		try {
			return { error: null, value: decodeURIComponent(input) };
		} catch {
			return { error: "invalid-url-encoding", value: "" };
		}
	}

	const encoded = input.replace(/[\t\r\n ]/g, "");
	if (!/^[A-Za-z0-9+/]*={0,2}$/.test(encoded) || encoded.length % 4 === 1) {
		return { error: "invalid-base64", value: "" };
	}
	try {
		const binary = atob(encoded);
		if (btoa(binary).replace(/=+$/, "") !== encoded.replace(/=+$/, "")) {
			return { error: "invalid-base64", value: "" };
		}
		const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
		return {
			error: null,
			value: new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes),
		};
	} catch (error) {
		return {
			error: (error as Error).name === "TypeError" ? "invalid-utf8" : "invalid-base64",
			value: "",
		};
	}
}

export function encodeString(input: string, format: "base64" | "url" = "base64"): string {
	if (!input) return "";
	return format === "url" ? encodeURIComponent(input) : utf8ToBase64(input);
}

export function analyzeString(input: string): {
	stats: StringStats;
	results: { base64: string; url: string };
} {
	const stats: StringStats = {
		bytes: new TextEncoder().encode(input).length,
		chars: input.length,
		lines: input.split(/\r\n|\r|\n/).length,
		words: input.trim() === "" ? 0 : input.trim().split(/\s+/).length,
	};
	return {
		stats,
		results: { base64: utf8ToBase64(input), url: encodeURIComponent(input) },
	};
}

async function digest(algorithm: "SHA-1" | "SHA-256", input: string): Promise<string> {
	const data = new TextEncoder().encode(input);
	const buffer = await crypto.subtle.digest(algorithm, data);
	return Array.from(new Uint8Array(buffer), (byte) =>
		byte.toString(16).padStart(2, "0"),
	).join("");
}

export async function hashString(input: string): Promise<{
	sha1: string;
	sha256: string;
}> {
	const [sha1, sha256] = await Promise.all([
		digest("SHA-1", input),
		digest("SHA-256", input),
	]);
	return { sha1, sha256 };
}
