"use client";

import { AI_SCENES, type AiCatalog, type AiSceneId } from "@/lib/ai/catalog";

export function AiSceneChips({
	catalog,
	value,
	onChange,
}: {
	catalog: AiCatalog | null;
	value: AiSceneId | "";
	onChange: (value: AiSceneId | "") => void;
}) {
	return (
		<div className="flex flex-wrap gap-2" role="group" aria-label="AI 使用场景">
			<button
				type="button"
				aria-pressed={!value}
				onClick={() => onChange("")}
				className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
					!value
						? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
						: "border-black/10 bg-white text-zinc-600 hover:border-zinc-400 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300"
				}`}
			>
				全部场景
				{catalog ? (
					<span className="ml-1 opacity-65">
						{catalog.total.toLocaleString("zh-CN")}
					</span>
				) : null}
			</button>
			{AI_SCENES.map((scene) => (
				<button
					key={scene.id}
					id={`scene-${scene.id}`}
					type="button"
					aria-pressed={value === scene.id}
					title={scene.description}
					onClick={() => onChange(scene.id)}
					className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
						value === scene.id
							? "border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-zinc-950"
							: "border-black/10 bg-white text-zinc-600 hover:border-sky-400 hover:text-sky-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-sky-300"
					}`}
				>
					{scene.shortTitle}
					{catalog ? (
						<span className="ml-1 opacity-65">
							{catalog.sceneCounts[scene.id]?.toLocaleString("zh-CN")}
						</span>
					) : null}
				</button>
			))}
		</div>
	);
}
