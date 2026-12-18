"use client";

import { memo } from "react";
import { AiFillStar, AiOutlineStar } from "react-icons/ai";
import { useFavorites, type FavoriteInput } from "@/hooks/use-favorites";

/**
 * 卡片角上的收藏按钮。
 * 必须放在卡片链接的外层（兄弟节点），避免嵌套可交互元素。
 */
export const FavoriteButton = memo(function FavoriteButton({
	site,
	className = "",
}: {
	site: FavoriteInput;
	className?: string;
}) {
	const { isFavorite, toggleFavorite } = useFavorites();
	const active = isFavorite(site.url);

	return (
		<button
			type="button"
			aria-label={active ? "取消收藏" : "加入收藏"}
			aria-pressed={active}
			title={active ? "取消收藏" : "加入收藏"}
			className={`pointer-events-auto z-10 flex items-center justify-center rounded-md p-1.5 text-sm leading-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring ${
				active
					? "text-amber-500 hover:text-amber-600"
					: "text-zinc-400 opacity-0 hover:text-amber-500 group-hover:opacity-100 focus-visible:opacity-100 dark:text-zinc-500"
			} ${className}`.trim()}
			onClick={(event) => {
				event.preventDefault();
				event.stopPropagation();
				toggleFavorite(site);
			}}
		>
			{active ? <AiFillStar aria-hidden /> : <AiOutlineStar aria-hidden />}
		</button>
	);
});
