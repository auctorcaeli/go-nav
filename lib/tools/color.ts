// 自实现 HEX/RGB/HSL 互转，避免引入 color-convert 依赖。
export interface ColorResult {
	error: string | null;
	hex: string;
	rgb: string;
	hsl: string;
}

function clamp(value: number, min: number, max: number) {
	return Math.min(max, Math.max(min, value));
}

export function rgbToHex(r: number, g: number, b: number) {
	const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
	return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsl(r: number, g: number, b: number) {
	const rn = r / 255;
	const gn = g / 255;
	const bn = b / 255;
	const max = Math.max(rn, gn, bn);
	const min = Math.min(rn, gn, bn);
	const delta = max - min;

	let h = 0;
	if (delta !== 0) {
		if (max === rn) h = ((gn - bn) / delta) % 6;
		else if (max === gn) h = (bn - rn) / delta + 2;
		else h = (rn - gn) / delta + 4;
		h *= 60;
		if (h < 0) h += 360;
	}

	const l = (max + min) / 2;
	const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
	return [Math.round(h), Math.round(s * 100), Math.round(l * 100)] as const;
}

export function hslToRgb(h: number, s: number, l: number) {
	const sn = s / 100;
	const ln = l / 100;
	const c = (1 - Math.abs(2 * ln - 1)) * sn;
	const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
	const m = ln - c / 2;
	let r = 0;
	let g = 0;
	let b = 0;
	if (h < 60) [r, g, b] = [c, x, 0];
	else if (h < 120) [r, g, b] = [x, c, 0];
	else if (h < 180) [r, g, b] = [0, c, x];
	else if (h < 240) [r, g, b] = [0, x, c];
	else if (h < 300) [r, g, b] = [x, 0, c];
	else [r, g, b] = [c, 0, x];
	return [(r + m) * 255, (g + m) * 255, (b + m) * 255] as const;
}

function build(r: number, g: number, b: number): ColorResult {
	const [h, s, l] = rgbToHsl(r, g, b);
	return {
		error: null,
		hex: rgbToHex(r, g, b),
		rgb: `${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}`,
		hsl: `${h}, ${s}%, ${l}%`,
	};
}

export function fromHex(value: string): ColorResult {
	const clean = value.trim().replace(/^#/, "");
	if (/^[0-9a-fA-F]{3}$/.test(clean)) {
		const expanded = clean
			.split("")
			.map((char) => char + char)
			.join("");
		return build(
			Number.parseInt(expanded.slice(0, 2), 16),
			Number.parseInt(expanded.slice(2, 4), 16),
			Number.parseInt(expanded.slice(4, 6), 16),
		);
	}
	if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
		return { error: "invalid-hex", hex: "", rgb: "", hsl: "" };
	}
	return build(
		Number.parseInt(clean.slice(0, 2), 16),
		Number.parseInt(clean.slice(2, 4), 16),
		Number.parseInt(clean.slice(4, 6), 16),
	);
}

export function fromRgb(value: string): ColorResult {
	const channels = value.split(",").map((part) => Number(part.trim()));
	if (
		channels.length !== 3 ||
		channels.some((channel) => !Number.isInteger(channel) || channel < 0 || channel > 255)
	) {
		return { error: "invalid-rgb", hex: "", rgb: "", hsl: "" };
	}
	return build(channels[0], channels[1], channels[2]);
}

export function fromHsl(value: string): ColorResult {
	const channels = value
		.replace(/%/g, "")
		.split(/[, ]+/)
		.filter(Boolean)
		.map(Number);
	if (
		channels.length !== 3 ||
		channels.some((channel) => !Number.isFinite(channel)) ||
		channels[0] < 0 ||
		channels[0] > 360 ||
		channels[1] < 0 ||
		channels[1] > 100 ||
		channels[2] < 0 ||
		channels[2] > 100
	) {
		return { error: "invalid-hsl", hex: "", rgb: "", hsl: "" };
	}
	const [r, g, b] = hslToRgb(channels[0], channels[1], channels[2]);
	return build(r, g, b);
}
