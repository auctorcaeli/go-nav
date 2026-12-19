CREATE TABLE IF NOT EXISTS click_logs (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	kind TEXT NOT NULL DEFAULT 'site',
	path TEXT NOT NULL,
	title TEXT,
	url TEXT,
	site_id TEXT,
	category_id TEXT,
	referrer_host TEXT,
	country TEXT,
	created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_click_logs_created_at
	ON click_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_click_logs_url
	ON click_logs (url);

CREATE INDEX IF NOT EXISTS idx_click_logs_path
	ON click_logs (path);
