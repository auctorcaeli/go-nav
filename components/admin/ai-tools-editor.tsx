"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
	BUTTON_CLASS,
	CARD_CLASS,
	GHOST_BUTTON_CLASS,
	INPUT_CLASS,
} from "@/components/tools/tool-ui";
import {
	AI_PRICING_OPTIONS,
	AI_SCENES,
	type AiCatalog,
	type AiSceneId,
	type AiTool,
} from "@/lib/ai/catalog";
import {
	createEmptyAiOverride,
	getDefaultFeaturedIds,
	mergeAiCatalog,
	normalizeAiOverride,
	type AiCatalogOverride,
	type AiToolPatch,
} from "@/lib/ai/overrides";

const PAGE_SIZE = 30;
type StatusFilter = "all" | "featured" | "hidden" | "custom" | "modified";

function deriveDomain(url: string) {
	try {
		return new URL(url).hostname.toLowerCase();
	} catch {
		return "";
	}
}

function makeCustomId() {
	if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
		return `custom-${crypto.randomUUID().slice(0, 12)}`;
	}
	return `custom-${Date.now().toString(36)}`;
}

function blankCustomItem(defaultCategory: string): AiTool {
	const id = makeCustomId();
	return {
		id,
		slug: id,
		name: "",
		url: "https://",
		domain: "",
		description: "",
		icon: "",
		category: defaultCategory || "其他工具",
		region: "overseas",
		pricing: "免费额度",
		access_mode: "overseas_direct",
		score: 500,
		source_count: 1,
		scenes: [],
		custom: true,
	};
}

function customPayload(item: AiTool): AiTool {
	return {
		id: item.id,
		slug: item.slug || item.id,
		name: item.name.trim(),
		url: item.url.trim(),
		domain: deriveDomain(item.url),
		description: item.description.trim() || "后台新增 AI 工具",
		icon: item.icon?.trim() || "",
		category: item.category.trim() || "其他工具",
		region: item.region || "overseas",
		pricing: item.pricing || "免费额度",
		access_mode: item.access_mode || "overseas_direct",
		score: 500,
		source_count: 1,
		scenes: item.scenes,
		custom: true,
	};
}

function normalizeFeatureMode(
	override: AiCatalogOverride,
	base: AiCatalog,
	featuredIds: Set<string>,
): AiCatalogOverride {
	const defaultIds = getDefaultFeaturedIds(base);
	const sameAsDefault =
		defaultIds.length === featuredIds.size &&
		defaultIds.every((id) => featuredIds.has(id));
	return {
		...override,
		featuredMode: sameAsDefault ? "default" : "custom",
		featuredIds: sameAsDefault ? [] : Array.from(featuredIds),
	};
}

function Badge({
	children,
	tone = "neutral",
}: {
	children: React.ReactNode;
	tone?: "neutral" | "gold" | "blue" | "red";
}) {
	const className =
		tone === "gold"
			? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
			: tone === "blue"
				? "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300"
				: tone === "red"
					? "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
					: "bg-default-100 text-default-600";
	return (
		<span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${className}`}>
			{children}
		</span>
	);
}

export function AiToolsEditor() {
	const [base, setBase] = useState<AiCatalog | null>(null);
	const [override, setOverride] = useState<AiCatalogOverride>(
		createEmptyAiOverride(),
	);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [status, setStatus] = useState("");
	const [query, setQuery] = useState("");
	const [category, setCategory] = useState("");
	const [filter, setFilter] = useState<StatusFilter>("all");
	const [page, setPage] = useState(0);
	const [editing, setEditing] = useState<AiTool | null>(null);
	const [isNew, setIsNew] = useState(false);

	const load = useCallback(async () => {
		setLoading(true);
		setError(null);
		try {
			const [baseResponse, overrideResponse] = await Promise.all([
				fetch("/data/ai-tools.json", { cache: "force-cache" }),
				fetch("/api/ai/overrides/", { cache: "no-store" }),
			]);
			if (!baseResponse.ok) throw new Error(`基础目录 HTTP ${baseResponse.status}`);
			if (!overrideResponse.ok) {
				throw new Error(`覆盖配置 HTTP ${overrideResponse.status}`);
			}
			const baseData = (await baseResponse.json()) as AiCatalog;
			const overrideData = (await overrideResponse.json()) as {
				override?: unknown;
			};
			setBase(baseData);
			setOverride(normalizeAiOverride(overrideData.override));
		} catch (caught) {
			setError(caught instanceof Error ? caught.message : "AI 工具管理加载失败");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void load();
	}, [load]);

	const persist = useCallback(
		async (next: AiCatalogOverride) => {
			setSaving(true);
			setStatus("");
			try {
				const response = await fetch("/api/ai/overrides/", {
					method: "PUT",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						override: next,
						expectedUpdatedAt: override.updatedAt,
					}),
				});
				const payload = (await response.json()) as {
					ok?: boolean;
					override?: unknown;
					error?: string;
				};
				if (!response.ok) {
					if (response.status === 409 && payload.override) {
						setOverride(normalizeAiOverride(payload.override));
					}
					throw new Error(payload.error || `保存失败 (${response.status})`);
				}
				setOverride(normalizeAiOverride(payload.override));
				setStatus("已保存到 KV，刷新前台即可看到最新内容");
				return true;
			} catch (caught) {
				setError(caught instanceof Error ? caught.message : "保存失败");
				return false;
			} finally {
				setSaving(false);
			}
		},
		[override.updatedAt],
	);

	const merged = useMemo(
		() =>
			base
				? mergeAiCatalog(base, override, { includeHidden: true })
				: null,
		[base, override],
	);
	const defaultFeatured = useMemo(
		() => (base ? getDefaultFeaturedIds(base) : []),
		[base],
	);

	const filtered = useMemo(() => {
		const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
		return (merged?.items ?? []).filter((item) => {
			if (category && item.category !== category) return false;
			if (filter === "featured" && !item.featured) return false;
			if (filter === "hidden" && !item.hidden) return false;
			if (filter === "custom" && !item.custom) return false;
			if (filter === "modified" && !item.modified) return false;
			if (tokens.length === 0) return true;
			const haystack =
				`${item.name} ${item.domain} ${item.description} ${item.category}`.toLowerCase();
			return tokens.every((token) => haystack.includes(token));
		});
	}, [category, filter, merged, query]);

	const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
	const safePage = Math.min(page, pageCount - 1);
	const pageItems = filtered.slice(
		safePage * PAGE_SIZE,
		(safePage + 1) * PAGE_SIZE,
	);

	useEffect(() => {
		setPage(0);
	}, [category, filter, query]);

	if (loading) {
		return (
			<div className="grid gap-3">
				{Array.from({ length: 4 }, (_, index) => (
					<div
						key={index}
						className="h-24 animate-pulse rounded-xl border border-default-200 bg-default-100"
					/>
				))}
			</div>
		);
	}

	if (error && !base) {
		return (
			<div className="rounded-xl border border-danger-200 bg-danger-50 p-5 text-sm text-danger-700">
				<p>AI 工具管理加载失败：{error}</p>
				<button
					type="button"
					onClick={() => void load()}
					className="mt-3 rounded-lg border border-current px-3 py-1.5 text-xs font-medium"
				>
					重新加载
				</button>
			</div>
		);
	}

	const counts = {
		total: merged?.total ?? 0,
		featured: merged?.items.filter((item) => item.featured).length ?? 0,
		hidden: merged?.items.filter((item) => item.hidden).length ?? 0,
		custom: merged?.items.filter((item) => item.custom).length ?? 0,
		modified: merged?.items.filter((item) => item.modified).length ?? 0,
	};

	const toggleFeatured = async (item: AiTool) => {
		if (!base || !merged) return;
		const nextFeatured =
			override.featuredMode === "custom"
				? new Set(override.featuredIds)
				: new Set(defaultFeatured);
		if (nextFeatured.has(item.id)) nextFeatured.delete(item.id);
		else nextFeatured.add(item.id);
		await persist(normalizeFeatureMode(override, base, nextFeatured));
	};

	const toggleHidden = async (item: AiTool) => {
		const nextHidden = new Set(override.hiddenIds);
		if (nextHidden.has(item.id)) nextHidden.delete(item.id);
		else nextHidden.add(item.id);
		await persist({
			...override,
			hiddenIds: Array.from(nextHidden),
		});
	};

	const restoreItem = async (item: AiTool) => {
		if (!base) return;
		const nextPatches = { ...override.patches };
		delete nextPatches[item.id];
		const nextHidden = new Set(override.hiddenIds);
		nextHidden.delete(item.id);
		const nextFeatured =
			override.featuredMode === "custom"
				? new Set(override.featuredIds)
				: new Set(defaultFeatured);
		if (defaultFeatured.includes(item.id)) nextFeatured.add(item.id);
		else nextFeatured.delete(item.id);
		const nextCustomItems = item.custom
			? override.customItems.filter((custom) => custom.id !== item.id)
			: override.customItems;
		const next: AiCatalogOverride = {
			...override,
			hiddenIds: Array.from(nextHidden),
			patches: nextPatches,
			customItems: nextCustomItems,
		};
		await persist(normalizeFeatureMode(next, base, nextFeatured));
	};

	const resetAll = async () => {
		if (
			!window.confirm(
				"确定恢复全部 AI 工具默认配置吗？这会清除后台新增、隐藏、精选和字段修改。",
			)
		) {
			return;
		}
		await persist(createEmptyAiOverride());
	};

	const saveEditing = async (event: React.FormEvent) => {
		event.preventDefault();
		if (!editing || !base) return;
		const name = editing.name.trim();
		const url = editing.url.trim();
		if (!name) {
			setError("工具名称不能为空");
			return;
		}
		if (!/^https?:\/\//i.test(url) || !deriveDomain(url)) {
			setError("工具链接必须是合法的 http/https 地址");
			return;
		}
		setError(null);
		let saved = false;
		if (isNew || editing.custom) {
			const custom = customPayload(editing);
			const customItems = isNew
				? [...override.customItems, custom]
				: override.customItems.map((item) =>
						item.id === custom.id ? custom : item,
					);
			saved = await persist({ ...override, customItems });
		} else {
			const patch: AiToolPatch = {
				name: editing.name.trim(),
				description: editing.description.trim(),
				url: editing.url.trim(),
				icon: editing.icon?.trim() || "",
				category: editing.category.trim() || "其他工具",
				pricing: editing.pricing,
				scenes: editing.scenes,
			};
			saved = await persist({
				...override,
				patches: { ...override.patches, [editing.id]: patch },
			});
		}
		if (!saved) return;
		setEditing(null);
		setIsNew(false);
	};

	const openEdit = (item: AiTool) => {
		setEditing({ ...item, scenes: [...item.scenes] });
		setIsNew(false);
		setError(null);
	};

	const openAdd = () => {
		setEditing(blankCustomItem(base?.categories[0] || "其他工具"));
		setIsNew(true);
		setError(null);
	};

	const toggleScene = (scene: AiSceneId) => {
		if (!editing) return;
		setEditing({
			...editing,
			scenes: editing.scenes.includes(scene)
				? editing.scenes.filter((item) => item !== scene)
				: [...editing.scenes, scene],
		});
	};

	return (
		<div className="grid gap-5">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<h2 className="text-xl font-semibold">AI 工具管理</h2>
					<p className="mt-1 text-xs leading-5 text-default-500">
						统一管理后台新增、精选、隐藏和字段修改；基础目录更新不会覆盖这里的 KV 覆盖层。
					</p>
				</div>
				<div className="flex flex-wrap gap-2">
					<button
						type="button"
						className={BUTTON_CLASS}
						onClick={openAdd}
					>
						新增 AI 工具
					</button>
					<button
						type="button"
						className={GHOST_BUTTON_CLASS}
						disabled={saving}
						onClick={() => void resetAll()}
					>
						恢复全部默认
					</button>
				</div>
			</div>

			<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
				{[
					["工具总数", counts.total],
					["精选", counts.featured],
					["已隐藏", counts.hidden],
					["自定义", counts.custom],
					["已修改", counts.modified],
				].map(([label, value]) => (
					<div
						key={String(label)}
						className="rounded-xl border border-default-200 bg-content1 p-3"
					>
						<p className="text-xs text-default-500">{label}</p>
						<p className="mt-1 text-2xl font-semibold tabular-nums">
							{Number(value).toLocaleString("zh-CN")}
						</p>
					</div>
				))}
			</div>

			<div className={`${CARD_CLASS} grid gap-3`}>
				<div className="flex flex-col gap-2 sm:flex-row">
					<input
						value={query}
						onChange={(event) => setQuery(event.target.value)}
						placeholder="搜索 AI 工具名称、域名或分类"
						className={`${INPUT_CLASS} flex-1`}
					/>
					<select
						value={category}
						onChange={(event) => setCategory(event.target.value)}
						className={`${INPUT_CLASS} sm:w-48`}
					>
						<option value="">全部分类</option>
						{(base?.categories ?? []).map((name) => (
							<option key={name} value={name}>
								{name}
							</option>
						))}
					</select>
					<select
						value={filter}
						onChange={(event) =>
							setFilter(event.target.value as StatusFilter)
						}
						className={`${INPUT_CLASS} sm:w-44`}
					>
						<option value="all">全部状态</option>
						<option value="featured">只看精选</option>
						<option value="hidden">只看隐藏</option>
						<option value="custom">只看自定义</option>
						<option value="modified">只看已修改</option>
					</select>
				</div>
				<div className="flex flex-wrap items-center justify-between gap-2 text-xs text-default-500">
					<span>匹配 {filtered.length.toLocaleString("zh-CN")} 款</span>
					<span>
						{status || (override.updatedAt ? `上次保存：${override.updatedAt}` : "")}
					</span>
				</div>
				{error ? (
					<p className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-xs text-danger-700">
						{error}
					</p>
				) : null}
			</div>

			<div className="overflow-x-auto rounded-xl border border-default-200 bg-content1">
				<table className="w-full min-w-[980px] text-left text-xs">
					<thead className="bg-default-100/80 text-default-600">
						<tr>
							<th className="px-3 py-2 font-medium">工具</th>
							<th className="px-3 py-2 font-medium">分类</th>
							<th className="px-3 py-2 font-medium">收费</th>
							<th className="px-3 py-2 font-medium">场景</th>
							<th className="px-3 py-2 font-medium">状态</th>
							<th className="px-3 py-2 text-right font-medium">操作</th>
						</tr>
					</thead>
					<tbody>
						{pageItems.map((item) => (
							<tr key={item.id} className="border-t border-default-100">
								<td className="max-w-[300px] px-3 py-2.5">
									<p className="truncate font-medium">{item.name}</p>
									<p className="mt-0.5 truncate text-[11px] text-default-400">
										{item.domain || item.url}
									</p>
								</td>
								<td className="px-3 py-2.5 text-default-600">{item.category}</td>
								<td className="px-3 py-2.5 text-default-600">{item.pricing}</td>
								<td className="px-3 py-2.5 text-default-600">{item.scenes.length}</td>
								<td className="px-3 py-2.5">
									<div className="flex flex-wrap gap-1">
										{item.featured ? <Badge tone="gold">精选</Badge> : null}
										{item.custom ? <Badge tone="blue">自定义</Badge> : null}
										{item.modified && !item.custom ? (
											<Badge tone="blue">已修改</Badge>
										) : null}
										{item.hidden ? <Badge tone="red">已隐藏</Badge> : null}
									</div>
								</td>
								<td className="px-3 py-2.5">
									<div className="flex flex-wrap justify-end gap-1.5">
										<button
											type="button"
											disabled={saving}
											onClick={() => openEdit(item)}
											className="rounded-md border border-default-200 px-2 py-1 font-medium hover:bg-default-100 disabled:opacity-50"
										>
											编辑
										</button>
										<button
											type="button"
											disabled={saving}
											onClick={() => void toggleFeatured(item)}
											className="rounded-md border border-default-200 px-2 py-1 font-medium hover:bg-default-100 disabled:opacity-50"
										>
											{item.featured ? "取消置顶" : "设为精选"}
										</button>
										<button
											type="button"
											disabled={saving}
											onClick={() => void toggleHidden(item)}
											className="rounded-md border border-default-200 px-2 py-1 font-medium hover:bg-default-100 disabled:opacity-50"
										>
											{item.hidden ? "恢复显示" : "隐藏"}
										</button>
										<button
											type="button"
											disabled={
												saving ||
												(!item.modified &&
													!item.hidden &&
													!item.custom)
											}
											onClick={() => void restoreItem(item)}
											className="rounded-md border border-default-200 px-2 py-1 font-medium hover:bg-default-100 disabled:opacity-35"
										>
											恢复默认
										</button>
									</div>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>

			<div className="flex items-center justify-center gap-2">
				<button
					type="button"
					disabled={safePage === 0}
					onClick={() => setPage((value) => Math.max(0, value - 1))}
					className={GHOST_BUTTON_CLASS}
				>
					上一页
				</button>
				<span className="text-xs text-default-500">
					{safePage + 1} / {pageCount}
				</span>
				<button
					type="button"
					disabled={safePage >= pageCount - 1}
					onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))}
					className={GHOST_BUTTON_CLASS}
				>
					下一页
				</button>
			</div>

			{editing ? (
				<div
					role="dialog"
					aria-modal="true"
					aria-label={isNew ? "新增 AI 工具" : "编辑 AI 工具"}
					className="fixed inset-0 z-[120] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
				>
					<form
						onSubmit={saveEditing}
						className="grid max-h-[90dvh] w-full max-w-2xl gap-4 overflow-y-auto rounded-2xl border border-default-200 bg-content1 p-5 shadow-2xl"
					>
						<div className="flex items-center justify-between gap-3">
							<h3 className="text-lg font-semibold">
								{isNew ? "新增 AI 工具" : `编辑：${editing.name}`}
							</h3>
							<button
								type="button"
								onClick={() => {
									setEditing(null);
									setIsNew(false);
								}}
								className="rounded-md px-2 py-1 text-xs text-default-500 hover:bg-default-100"
							>
								关闭
							</button>
						</div>
						<div className="grid gap-3 sm:grid-cols-2">
							<label className="block">
								<span className="mb-1.5 block text-xs text-default-500">名称</span>
								<input
									required
									value={editing.name}
									onChange={(event) =>
										setEditing({ ...editing, name: event.target.value })
									}
									className={INPUT_CLASS}
								/>
							</label>
							<label className="block">
								<span className="mb-1.5 block text-xs text-default-500">跳转链接</span>
								<input
									required
									type="url"
									value={editing.url}
									onChange={(event) =>
										setEditing({ ...editing, url: event.target.value })
									}
									className={INPUT_CLASS}
									placeholder="https://example.com"
								/>
							</label>
							<label className="block">
								<span className="mb-1.5 block text-xs text-default-500">分类</span>
								<input
									list="ai-tool-categories"
									value={editing.category}
									onChange={(event) =>
										setEditing({ ...editing, category: event.target.value })
									}
									className={INPUT_CLASS}
								/>
								<datalist id="ai-tool-categories">
									{(base?.categories ?? []).map((name) => (
										<option key={name} value={name} />
									))}
								</datalist>
							</label>
							<label className="block">
								<span className="mb-1.5 block text-xs text-default-500">收费方式</span>
								<select
									value={editing.pricing}
									onChange={(event) =>
										setEditing({ ...editing, pricing: event.target.value })
									}
									className={INPUT_CLASS}
								>
									{AI_PRICING_OPTIONS.map((option) => (
										<option key={option}>{option}</option>
									))}
								</select>
							</label>
							<label className="block sm:col-span-2">
								<span className="mb-1.5 block text-xs text-default-500">简介</span>
								<textarea
									value={editing.description}
									onChange={(event) =>
										setEditing({ ...editing, description: event.target.value })
									}
									className={`${INPUT_CLASS} min-h-24`}
								/>
							</label>
							<label className="block sm:col-span-2">
								<span className="mb-1.5 block text-xs text-default-500">
									图标 URL（留空使用域名 favicon）
								</span>
								<input
									value={editing.icon || ""}
									onChange={(event) =>
										setEditing({ ...editing, icon: event.target.value })
									}
									className={INPUT_CLASS}
									placeholder="https://..."
								/>
							</label>
						</div>
						<fieldset className="grid gap-2">
							<legend className="mb-1 text-xs text-default-500">场景标签</legend>
							<div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
								{AI_SCENES.map((scene) => (
									<label
										key={scene.id}
										className="flex items-center gap-2 rounded-lg border border-default-200 px-3 py-2 text-xs"
									>
										<input
											type="checkbox"
											checked={editing.scenes.includes(scene.id)}
											onChange={() => toggleScene(scene.id)}
											className="accent-zinc-900 dark:accent-white"
										/>
										{scene.shortTitle}
									</label>
								))}
							</div>
						</fieldset>
						{error ? (
							<p className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-xs text-danger-700">
								{error}
							</p>
						) : null}
						<div className="flex justify-end gap-2">
							<button
								type="button"
								className={GHOST_BUTTON_CLASS}
								onClick={() => {
									setEditing(null);
									setIsNew(false);
								}}
							>
								取消
							</button>
							<button type="submit" className={BUTTON_CLASS} disabled={saving}>
								{saving ? "保存中…" : "保存 AI 工具"}
							</button>
						</div>
					</form>
				</div>
			) : null}
		</div>
	);
}
