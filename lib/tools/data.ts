// JSON / YAML / CSV 互转；TOML 与代码美化暂不引入第三方依赖（见待确认清单）。
import { parse as parseYaml, stringify as stringifyYaml } from "yaml";

export type StructuredFormat = "json" | "yaml" | "csv";
export const STRUCTURED_FORMATS: StructuredFormat[] = ["json", "yaml", "csv"];

/** RFC4180 风格的极简 CSV 解析（支持引号、逗号、换行）。 */
export function parseCsv(input: string): Record<string, string>[] {
	const rows: string[][] = [];
	let row: string[] = [];
	let field = "";
	let inQuotes = false;

	for (let index = 0; index < input.length; index += 1) {
		const char = input[index];
		const next = input[index + 1];

		if (inQuotes) {
			if (char === '"' && next === '"') {
				field += '"';
				index += 1;
			} else if (char === '"') {
				inQuotes = false;
			} else {
				field += char;
			}
			continue;
		}

		if (char === '"') {
			inQuotes = true;
		} else if (char === ",") {
			row.push(field);
			field = "";
		} else if (char === "\n") {
			row.push(field);
			rows.push(row);
			row = [];
			field = "";
		} else if (char !== "\r") {
			field += char;
		}
	}
	if (field !== "" || row.length > 0) {
		row.push(field);
		rows.push(row);
	}

	if (rows.length === 0) return [];
	const headers = rows[0].map((header) => header.trim());
	return rows.slice(1).filter((cells) => cells.some((cell) => cell.trim() !== "")).map((cells) => {
		const record: Record<string, string> = {};
		headers.forEach((header, index) => {
			record[header] = cells[index] ?? "";
		});
		return record;
	});
}

export function stringifyCsv(data: unknown): string {
	const isRecord = (value: unknown): value is Record<string, unknown> =>
		typeof value === "object" && value !== null && !Array.isArray(value);
	const rows = Array.isArray(data) ? data : isRecord(data) ? [data] : [];
	if (rows.length === 0) return "";
	const objectRows = rows.filter(isRecord);
	if (objectRows.length === 0) {
		return rows.map((value) => String(value)).join("\n");
	}
	const headers = Array.from(new Set(objectRows.flatMap((row) => Object.keys(row))));
	const escape = (value: unknown) => {
		const text =
			value === null || value === undefined
				? ""
				: typeof value === "object"
					? (JSON.stringify(value) ?? "")
					: String(value);
		return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
	};
	const lines = [headers.join(",")];
	for (const row of rows) {
		if (!isRecord(row)) {
			lines.push(escape(row));
			continue;
		}
		lines.push(headers.map((header) => escape(row[header])).join(","));
	}
	return lines.join("\n");
}

export function transformData({
	input,
	inputType,
	outputType,
	indentSize = 2,
}: {
	input: string;
	inputType: StructuredFormat;
	outputType: StructuredFormat;
	indentSize?: number;
}): { error: string | null; output: string } {
	if (!input.trim()) return { error: null, output: "" };

	try {
		let parsed: unknown;
		if (inputType === "json") parsed = JSON.parse(input);
		else if (inputType === "yaml") parsed = parseYaml(input);
		else if (inputType === "csv") parsed = parseCsv(input);
		else return { error: "unsupported-input", output: "" };

		if (outputType === "json") {
			return { error: null, output: JSON.stringify(parsed, null, indentSize) };
		}
		if (outputType === "yaml") {
			return { error: null, output: stringifyYaml(parsed) };
		}
		if (outputType === "csv") {
			return { error: null, output: stringifyCsv(parsed) };
		}
		return { error: "unsupported-conversion", output: "" };
	} catch (error) {
		return { error: (error as Error).message || "invalid-input", output: "" };
	}
}
