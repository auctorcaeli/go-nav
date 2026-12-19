"use client";

import { useState } from "react";
import { fromHex, fromHsl, fromRgb, type ColorResult } from "@/lib/tools/color";
import { CARD_CLASS, ErrorNote, Field, INPUT_CLASS, LABEL_CLASS, ResultBlock } from "./tool-ui";

const ERROR_TEXT: Record<string, string> = {
	"invalid-hex": "HEX 格式应为 #abc 或 #aabbcc",
	"invalid-rgb": "RGB 格式应为 0-255 的三个整数，例如 30, 144, 255",
	"invalid-hsl": "HSL 格式应为 0-360, 0-100%, 0-100%",
};

function empty(): ColorResult {
	return { error: null, hex: "", rgb: "", hsl: "" };
}

export function ColorTool() {
	const [hex, setHex] = useState("#3b82f6");
	const [rgb, setRgb] = useState("59, 130, 246");
	const [hsl, setHsl] = useState("217, 91%, 60%");

	const fromHexResult = hex.trim() ? fromHex(hex) : empty();
	const fromRgbResult = rgb.trim() ? fromRgb(rgb) : empty();
	const fromHslResult = hsl.trim() ? fromHsl(hsl) : empty();

	const preview =
		(fromHexResult.error === null && fromHexResult.hex) ||
		(fromRgbResult.error === null && fromRgbResult.hex) ||
		(fromHslResult.error === null && fromHslResult.hex) ||
		"#000000";

	return (
		<div className="grid gap-4">
			<div className={CARD_CLASS}>
				<div className="flex items-center gap-4">
					<div
						className="h-16 w-16 shrink-0 rounded-xl border border-black/10 shadow-inner dark:border-white/10"
						style={{ backgroundColor: preview }}
						aria-label="颜色预览"
					/>
					<div className="min-w-0">
						<p className="text-xs text-zinc-500 dark:text-zinc-400">实时预览</p>
						<p className="truncate font-mono text-sm">{preview}</p>
					</div>
				</div>
			</div>

			<div className="grid gap-4 sm:grid-cols-3">
				<div className={CARD_CLASS}>
					<Field label="HEX">
						<input
							className={INPUT_CLASS}
							value={hex}
							onChange={(event) => setHex(event.target.value)}
							placeholder="#3b82f6"
						/>
					</Field>
					<div className="mt-3">
						<ErrorNote message={fromHexResult.error ? ERROR_TEXT[fromHexResult.error] : null} />
					</div>
					<div className="mt-3 grid gap-2">
						<ResultBlock title="RGB" value={fromHexResult.rgb} />
						<ResultBlock title="HSL" value={fromHexResult.hsl} />
					</div>
				</div>

				<div className={CARD_CLASS}>
					<Field label="RGB">
						<input
							className={INPUT_CLASS}
							value={rgb}
							onChange={(event) => setRgb(event.target.value)}
							placeholder="59, 130, 246"
						/>
					</Field>
					<div className="mt-3">
						<ErrorNote message={fromRgbResult.error ? ERROR_TEXT[fromRgbResult.error] : null} />
					</div>
					<div className="mt-3 grid gap-2">
						<ResultBlock title="HEX" value={fromRgbResult.hex} />
						<ResultBlock title="HSL" value={fromRgbResult.hsl} />
					</div>
				</div>

				<div className={CARD_CLASS}>
					<Field label="HSL">
						<input
							className={INPUT_CLASS}
							value={hsl}
							onChange={(event) => setHsl(event.target.value)}
							placeholder="217, 91%, 60%"
						/>
					</Field>
					<div className="mt-3">
						<ErrorNote message={fromHslResult.error ? ERROR_TEXT[fromHslResult.error] : null} />
					</div>
					<div className="mt-3 grid gap-2">
						<ResultBlock title="HEX" value={fromHslResult.hex} />
						<ResultBlock title="RGB" value={fromHslResult.rgb} />
					</div>
				</div>
			</div>
		</div>
	);
}
