import { getRuntimeKv } from "./runtime-bindings";

export async function readKvJson<T>(key: string): Promise<T | null> {
	const kv = getRuntimeKv();
	if (!kv) return null;
	try {
		return await kv.get<T>(key, "json");
	} catch (error) {
		console.warn(`[kv-cache] 读取失败 ${key}: ${(error as Error).message}`);
		return null;
	}
}

export async function writeKvJson(
	key: string,
	value: unknown,
	expirationTtl: number,
): Promise<void> {
	const kv = getRuntimeKv();
	if (!kv) return;
	try {
		await kv.put(key, JSON.stringify(value), { expirationTtl });
	} catch (error) {
		console.warn(`[kv-cache] 写入失败 ${key}: ${(error as Error).message}`);
	}
}

export async function writeKvJsonPersistent(
	key: string,
	value: unknown,
): Promise<void> {
	const kv = getRuntimeKv();
	if (!kv) return;
	try {
		await kv.put(key, JSON.stringify(value));
	} catch (error) {
		console.warn(`[kv-cache] 持久写入失败 ${key}: ${(error as Error).message}`);
		throw error;
	}
}

export async function deleteKvKey(key: string): Promise<void> {
	const kv = getRuntimeKv();
	if (!kv) return;
	try {
		await kv.delete(key);
	} catch (error) {
		console.warn(`[kv-cache] 删除失败 ${key}: ${(error as Error).message}`);
	}
}
