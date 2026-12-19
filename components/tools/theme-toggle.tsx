"use client";

import { useEffect, useState } from "react";

/** 工具区独立的深浅色切换：直接操作 <html> 的 dark class */
export function ThemeToggle() {
	const [dark, setDark] = useState(false);

	useEffect(() => {
		setDark(document.documentElement.classList.contains("dark"));
	}, []);

	const toggle = () => {
		const next = !dark;
		const root = document.documentElement;
		root.classList.toggle("dark", next);
		root.style.colorScheme = next ? "dark" : "light";
		setDark(next);
	};

	return (
		<button
			type="button"
			aria-label={dark ? "切换到浅色模式" : "切换到深色模式"}
			className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-black/10 text-sm transition hover:bg-zinc-50 dark:border-white/10 dark:hover:bg-zinc-800"
			onClick={toggle}
		>
			<span aria-hidden="true">{dark ? "☀️" : "🌙"}</span>
		</button>
	);
}
