declare global {
	interface KVNamespace {
	get(key: string, type?: "text"): Promise<string | null>;
	get<T = unknown>(key: string, type: "json"): Promise<T | null>;
	get(key: string, type: "arrayBuffer"): Promise<ArrayBuffer | null>;
	put(
		key: string,
		value: string | ArrayBuffer | ArrayBufferView,
		options?: { expirationTtl?: number; metadata?: unknown },
	): Promise<void>;
	delete(key: string): Promise<void>;
	getWithMetadata<Metadata = unknown>(
		key: string,
		type: "arrayBuffer",
	): Promise<{ value: ArrayBuffer | null; metadata: Metadata | null }>;
	list<Key extends boolean = false>(options?: {
		prefix?: string;
		limit?: number;
		cursor?: string;
	}): Promise<{
		keys: Array<{ name: string; metadata?: unknown }>;
		list_complete: boolean;
		cursor?: string;
	}>;
	}

	interface D1PreparedStatement {
	bind(...values: unknown[]): D1PreparedStatement;
	all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
	first<T = Record<string, unknown>>(): Promise<T | null>;
	run(): Promise<{ success: boolean; meta: { changes: number } }>;
	}

	interface D1Database {
	prepare(query: string): D1PreparedStatement;
	exec(query: string): Promise<unknown>;
	}

	interface CloudflareEnv {
		GO_NAV_KV?: KVNamespace;
		GO_NAV_DB?: D1Database;
	}
}

export {};
