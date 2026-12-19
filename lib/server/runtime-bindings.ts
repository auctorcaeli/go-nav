import { getCloudflareContext } from "@opennextjs/cloudflare";

function runtimeEnv(): CloudflareEnv | null {
	try {
		return getCloudflareContext().env;
	} catch {
		return null;
	}
}

export function getRuntimeKv(): KVNamespace | null {
	return runtimeEnv()?.GO_NAV_KV ?? null;
}

export function getRuntimeDb(): D1Database | null {
	return runtimeEnv()?.GO_NAV_DB ?? null;
}
