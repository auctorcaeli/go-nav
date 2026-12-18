"use client";

import { memo } from "react";
import { Button } from "@heroui/react";
import type { LayoutConfig } from "@/types";
import { useFavorites } from "@/hooks/use-favorites";
import { useSiteLinkMode } from "@/lib/client/site-link";
import type { CardGridModel } from "../layout.types";
import { SiteCard } from "../site-card";

const MAX_FAVORITES = 20;

/** 首页"我的收藏"区块：由卡片右上角星标写入，localStorage 持久化。 */
export const Favorites = memo(function Favorites({
	cards,
	layout,
}: {
	cards: CardGridModel;
	layout?: Required<LayoutConfig>;
}) {
	const { favorites, mounted, clearFavorites } = useFavorites();
	const siteLinkMode = useSiteLinkMode();

	if (!mounted || favorites.length === 0) return null;

	const visible = favorites.slice(0, MAX_FAVORITES);

	return (
		<section className="pb-4">
			<div className="mb-3 flex items-center justify-between px-3">
				<h2 className="font-semibold text-nowrap text-xl">我的收藏</h2>
				<Button
					variant="tertiary"
					size="sm"
					className="text-xs text-muted"
					onPress={clearFavorites}
				>
					清空
				</Button>
			</div>
			<div style={{ padding: `8px ${cards.padding}` }}>
				<div
					className="grid gap-3"
					style={{
						gridTemplateColumns: `repeat(auto-fill, minmax(${cards.minWidth}, 1fr))`,
						gridAutoRows:
							layout?.cardStyle === "preview"
								? `calc(${cards.height} * 2)`
								: cards.height,
					}}
				>
					{visible.map((favorite) => (
						<SiteCard
							key={`fav-${favorite.url}`}
							site={favorite}
							trackVisit={false}
							layout={layout}
							siteLinkMode={siteLinkMode}
						/>
					))}
				</div>
			</div>
		</section>
	);
});
