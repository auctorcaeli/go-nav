"use client";

import { useMemo, useState } from "react";
import { dateToTimestamp, timestampToDate } from "@/lib/tools/timestamp";
import { BUTTON_CLASS, CARD_CLASS, ErrorNote, Field, GHOST_BUTTON_CLASS, INPUT_CLASS, LABEL_CLASS, ResultBlock } from "./tool-ui";

const ERROR_TEXT: Record<string, string> = {
	"invalid-timestamp": "不是有效的时间戳",
	"invalid-date": "不是有效日期",
	"invalid-unit": "单位不正确",
};

export function TimestampTool() {
	const [timestamp, setTimestamp] = useState("");
	const [unit, setUnit] = useState<"auto" | "seconds" | "milliseconds">("auto");
	const [dateText, setDateText] = useState("");
	const [dateUnit, setDateUnit] = useState<"seconds" | "milliseconds">("seconds");

	const now = useMemo(() => Date.now(), []);
	const converted = timestampToDate(timestamp, unit);
	const convertedDate = dateToTimestamp(dateText, dateUnit);

	return (
		<div className="grid gap-4">
			<div className={CARD_CLASS}>
				<h2 className="mb-3 text-sm font-semibold">时间戳 → 日期</h2>
				<div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
					<Field label="时间戳">
						<input
							className={INPUT_CLASS}
							value={timestamp}
							inputMode="numeric"
							placeholder="例如 1700000000"
							onChange={(event) => setTimestamp(event.target.value)}
						/>
					</Field>
					<Field label="单位">
						<select
							className={INPUT_CLASS}
							value={unit}
							onChange={(event) =>
								setUnit(event.target.value as "auto" | "seconds" | "milliseconds")
							}
						>
							<option value="auto">自动识别</option>
							<option value="seconds">秒</option>
							<option value="milliseconds">毫秒</option>
						</select>
					</Field>
				</div>
				<div className="mt-3 flex flex-wrap gap-2">
					<button
						type="button"
						className={GHOST_BUTTON_CLASS}
						onClick={() => setTimestamp(String(Math.floor(now / 1000)))}
					>
						填入当前秒
					</button>
					<button
						type="button"
						className={GHOST_BUTTON_CLASS}
						onClick={() => setTimestamp(String(now))}
					>
						填入当前毫秒
					</button>
				</div>
				<div className="mt-3">
					<ErrorNote message={converted.error ? ERROR_TEXT[converted.error] : null} />
				</div>
				<div className="mt-3 grid gap-3 sm:grid-cols-2">
					<ResultBlock
						title="本地时间"
						value={
							converted.value
								? converted.value.toLocaleString(undefined, { hour12: false })
								: ""
						}
					/>
					<ResultBlock
						title="UTC / ISO"
						value={converted.value ? converted.value.toISOString() : ""}
					/>
				</div>
			</div>

			<div className={CARD_CLASS}>
				<h2 className="mb-3 text-sm font-semibold">日期 → 时间戳</h2>
				<div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
					<Field label="日期时间">
						<input
							className={INPUT_CLASS}
							value={dateText}
							placeholder="例如 2026-12-19 10:30:00"
							onChange={(event) => setDateText(event.target.value)}
						/>
					</Field>
					<Field label="输出单位">
						<select
							className={INPUT_CLASS}
							value={dateUnit}
							onChange={(event) =>
								setDateUnit(event.target.value as "seconds" | "milliseconds")
							}
						>
							<option value="seconds">秒</option>
							<option value="milliseconds">毫秒</option>
						</select>
					</Field>
				</div>
				<div className="mt-3">
					<ErrorNote message={convertedDate.error ? ERROR_TEXT[convertedDate.error] : null} />
				</div>
				<div className="mt-3">
					<ResultBlock title="时间戳" value={convertedDate.value} />
				</div>
			</div>
		</div>
	);
}
