// 自实现基于 LCS 的文本对比（行/词/字符），不引入 diff 依赖。
export type DiffMode = "lines" | "words" | "chars";

export interface DiffPart {
	value: string;
	type: "same" | "added" | "removed";
}

export const DIFF_MAX_TOKENS = 4000;

function tokenize(text: string, mode: DiffMode): string[] {
	if (mode === "lines") return text.split(/(\n)/).filter((part) => part !== "");
	if (mode === "words") return text.split(/(\s+)/).filter((part) => part !== "");
	return Array.from(text);
}

function toParts(original: string[], modified: string[], mode: DiffMode): DiffPart[] {
	const n = original.length;
	const m = modified.length;

	// 行级对比保留换行符语义：split(\n) 会把换行拆成独立 token，
	// 这里按"内容行"重算一次，避免空行错位。
	const a = mode === "lines" ? original.join("").split("\n") : original;
	const b = mode === "lines" ? modified.join("").split("\n") : modified;

	const dp: number[][] = Array.from({ length: a.length + 1 }, () =>
		new Array<number>(b.length + 1).fill(0),
	);
	for (let i = a.length - 1; i >= 0; i -= 1) {
		for (let j = b.length - 1; j >= 0; j -= 1) {
			dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
		}
	}

	const parts: DiffPart[] = [];
	let i = 0;
	let j = 0;
	const push = (value: string, type: DiffPart["type"]) => {
		const last = parts[parts.length - 1];
		if (last && last.type === type) last.value += value;
		else parts.push({ value, type });
	};

	while (i < a.length && j < b.length) {
		if (a[i] === b[j]) {
			push(mode === "lines" ? `${a[i]}\n` : a[i], "same");
			i += 1;
			j += 1;
		} else if (dp[i + 1][j] >= dp[i][j + 1]) {
			push(mode === "lines" ? `${a[i]}\n` : a[i], "removed");
			i += 1;
		} else {
			push(mode === "lines" ? `${b[j]}\n` : b[j], "added");
			j += 1;
		}
	}
	while (i < a.length) {
		push(mode === "lines" ? `${a[i]}\n` : a[i], "removed");
		i += 1;
	}
	while (j < b.length) {
		push(mode === "lines" ? `${b[j]}\n` : b[j], "added");
		j += 1;
	}

	void n;
	void m;
	return parts;
}

export function compareText(
	original: string,
	modified: string,
	mode: DiffMode = "lines",
): { error: string | null; parts: DiffPart[] } {
	if (!original && !modified) return { error: null, parts: [] };

	const originalTokens = tokenize(original, mode);
	const modifiedTokens = tokenize(modified, mode);
	if (originalTokens.length + modifiedTokens.length > DIFF_MAX_TOKENS * 2) {
		return { error: "too-large", parts: [] };
	}
	if (!["lines", "words", "chars"].includes(mode)) {
		return { error: "invalid-mode", parts: [] };
	}
	return { error: null, parts: toParts(originalTokens, modifiedTokens, mode) };
}
