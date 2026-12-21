import { NextResponse } from "next/server";
import {
	AI_OVERRIDE_KV_KEY,
	createEmptyAiOverride,
	normalizeAiOverride,
} from "@/lib/ai/overrides";
import { requireAdminAuth } from "@/lib/server/api-auth";
import {
	readKvJson,
	writeKvJsonPersistent,
} from "@/lib/server/kv-cache";
import { getRuntimeKv } from "@/lib/server/runtime-bindings";

export const dynamic = "force-dynamic";

function json(body: unknown, status = 200) {
	return NextResponse.json(body, {
		status,
		headers: { "Cache-Control": "no-store" },
	});
}

export async function GET() {
	const override =
		(await readKvJson(AI_OVERRIDE_KV_KEY)) ?? createEmptyAiOverride();
	return json({
		configured: Boolean(getRuntimeKv()),
		override: normalizeAiOverride(override),
	});
}

export async function PUT(request: Request) {
	if (!(await requireAdminAuth())) {
		return json({ error: "未登录" }, 401);
	}
	if (!getRuntimeKv()) {
		return json({ error: "当前环境未配置 GO_NAV_KV" }, 503);
	}
	try {
		const text = await request.text();
		if (text.length > 1_500_000) {
			return json({ error: "AI 覆盖配置过大" }, 413);
		}
		const body = JSON.parse(text) as {
			override?: unknown;
			expectedUpdatedAt?: string;
		};
		const current = normalizeAiOverride(
			(await readKvJson(AI_OVERRIDE_KV_KEY)) ?? createEmptyAiOverride(),
		);
		if (
			body.expectedUpdatedAt !== undefined &&
			body.expectedUpdatedAt !== current.updatedAt
		) {
			return json(
				{
					error: "AI 配置已在其他窗口更新，请刷新后再保存",
					override: current,
				},
				409,
			);
		}
		const next = normalizeAiOverride(body.override);
		next.updatedAt = new Date().toISOString();
		await writeKvJsonPersistent(AI_OVERRIDE_KV_KEY, next);
		return json({ ok: true, override: next });
	} catch (error) {
		return json(
			{
				error:
					error instanceof Error ? error.message : "AI 配置保存失败",
			},
			400,
		);
	}
}
