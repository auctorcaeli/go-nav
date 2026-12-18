"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "go-nav-favorites";
const EVENT_KEY = "go-nav-favorites-update";
const MAX_ITEMS = 100;

/** 收藏条目只保存卡片展示所需字段，避免整站数据进 localStorage。 */
export interface FavoriteSite {
	url: string;
	intranetUrl?: string;
	title: string;
	description?: string;
	icon?: string;
	previewImage?: string;
	bgColor?: string;
	iconPadding?: string;
	timestamp: number;
}

export type FavoriteInput = Omit<FavoriteSite, "timestamp">;

const EMPTY_FAVORITES: FavoriteSite[] = [];
let cachedFavorites: FavoriteSite[] = EMPTY_FAVORITES;

function readFavorites(): FavoriteSite[] {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) {
			cachedFavorites = EMPTY_FAVORITES;
			return EMPTY_FAVORITES;
		}
		const parsed = JSON.parse(raw);
		cachedFavorites = Array.isArray(parsed) ? parsed : EMPTY_FAVORITES;
		return cachedFavorites;
	} catch {
		cachedFavorites = EMPTY_FAVORITES;
		return EMPTY_FAVORITES;
	}
}

function writeFavorites(list: FavoriteSite[]) {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
	} catch {
		// ignore quota errors
	}
}

function sameFavorites(a: FavoriteSite[], b: FavoriteSite[]) {
	if (a.length !== b.length) return false;
	return a.every((item, index) => item.url === b[index]?.url);
}

/** 切换收藏，返回切换后的状态（true=已收藏）。 */
export function toggleFavorite(site: FavoriteInput): boolean {
	if (typeof window === "undefined") return false;
	const current = readFavorites();
	const exists = current.some((item) => item.url === site.url);
	const next = exists
		? current.filter((item) => item.url !== site.url)
		: [
				{
					url: site.url,
					intranetUrl: site.intranetUrl,
					title: site.title,
					description: site.description,
					icon: site.icon,
					previewImage: site.previewImage,
					bgColor: site.bgColor,
					iconPadding: site.iconPadding,
					timestamp: Date.now(),
				},
				...current,
			].slice(0, MAX_ITEMS);

	cachedFavorites = next;
	writeFavorites(next);
	window.dispatchEvent(new CustomEvent(EVENT_KEY, { detail: next }));
	return !exists;
}

export function useFavorites() {
	const [favorites, setFavorites] = useState<FavoriteSite[]>(() => cachedFavorites);
	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		setMounted(true);
		const next = readFavorites();
		setFavorites((prev) => (sameFavorites(prev, next) ? prev : next));
	}, []);

	useEffect(() => {
		const handler = (event: Event) => {
			const next = (event as CustomEvent<FavoriteSite[]>).detail;
			if (!Array.isArray(next)) return;
			cachedFavorites = next;
			setFavorites((prev) => (sameFavorites(prev, next) ? prev : next));
		};
		window.addEventListener(EVENT_KEY, handler);
		return () => window.removeEventListener(EVENT_KEY, handler);
	}, []);

	const clearFavorites = useCallback(() => {
		cachedFavorites = EMPTY_FAVORITES;
		writeFavorites(EMPTY_FAVORITES);
		setFavorites(EMPTY_FAVORITES);
		window.dispatchEvent(new CustomEvent(EVENT_KEY, { detail: EMPTY_FAVORITES }));
	}, []);

	const isFavorite = useCallback(
		(url: string) => favorites.some((item) => item.url === url),
		[favorites],
	);

	return { favorites, mounted, isFavorite, toggleFavorite, clearFavorites };
}
