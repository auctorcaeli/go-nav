"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { getIconImageSrc } from "@/lib/icon";
import type { LayoutConfig, NavSite } from "@/types";

const BASE_ICON_SIZE = 40;

type IconLayout = Pick<LayoutConfig, "defaultIconPadding" | "iconBorderRadius">;

/** 将数字自动补 px */
export function toPx(v: string | undefined): string | undefined {
	if (!v) return undefined;
	return /^\d+$/.test(v) ? `${v}px` : v;
}

/** 仅将 undefined / null / 空字符串 / 全空格视为未配置，"0" 仍算有效值 */
export function resolveConfiguredValue(
	value: string | undefined,
	fallback?: string,
): string | undefined {
	if (typeof value === "string" && value.trim().length > 0) {
		return value.trim();
	}
	if (typeof fallback === "string" && fallback.trim().length > 0) {
		return fallback.trim();
	}
	return undefined;
}

export function isTransparentColor(value: string | undefined): boolean {
	const color = value?.trim().toLowerCase();
	if (!color) return true;
	if (color === "transparent") return true;

	const functionalMatch = color.match(/^rgba?\((.*)\)$|^hsla?\((.*)\)$/);
	if (functionalMatch) {
		const rawChannels = functionalMatch[1] ?? functionalMatch[2] ?? "";
		const alpha = rawChannels.includes("/")
			? rawChannels.split("/").at(-1)?.trim()
			: rawChannels.split(",").at(-1)?.trim();
		if (!alpha || (!rawChannels.includes("/") && !rawChannels.includes(","))) {
			return false;
		}
		const numericAlpha = alpha.endsWith("%")
			? Number.parseFloat(alpha) / 100
			: Number.parseFloat(alpha);
		return Number.isFinite(numericAlpha) && numericAlpha <= 0;
	}

	if (/^#[0-9a-f]{4}$/i.test(color)) return color.at(-1) === "0";
	if (/^#[0-9a-f]{8}$/i.test(color)) return color.slice(-2) === "00";

	return false;
}

export function resolveSiteBackgroundColor(
	bgColor: string | undefined,
	showDefaultBackgroundColor?: boolean,
): string {
	return isTransparentColor(bgColor)
		? showDefaultBackgroundColor
			? "var(--surface-secondary)"
			: "transparent"
		: bgColor!.trim();
}

/**
 * 图标加载失败后的第二级回退：按图标域名请求高清 Favicon。
 * 仍失败时由组件回退到标题首字母（第三级）。
 */
function buildFaviconFallback(src: string): string | null {
	try {
		const base =
			typeof window !== "undefined" ? window.location.origin : "https://example.com";
		const url = new URL(src, base);
		if (url.protocol !== "http:" && url.protocol !== "https:") return null;
		if (!url.hostname) return null;
		return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(url.hostname)}&sz=128`;
	} catch {
		return null;
	}
}

function scalePx(value: string | undefined, scale: number) {
	const px = toPx(value);
	const match = px?.match(/^(-?\d+(?:\.\d+)?)px$/);
	if (!match) return px;
	const scaled = Number.parseFloat(match[1]) * scale;
	return `${Number(scaled.toFixed(3))}px`;
}

export function resolveSiteIconStyle({
	site,
	layout,
	size,
	showDefaultBackgroundColor,
}: {
	site: Pick<NavSite, "bgColor" | "iconPadding">;
	layout?: IconLayout;
	size: number;
	showDefaultBackgroundColor?: boolean;
}): CSSProperties {
	const scale = size / BASE_ICON_SIZE;
	const iconPadding = resolveConfiguredValue(
		site.iconPadding,
		layout?.defaultIconPadding,
	);

	return {
		width: size,
		height: size,
		backgroundColor: resolveSiteBackgroundColor(
			site.bgColor,
			showDefaultBackgroundColor,
		),
		padding: scalePx(iconPadding, scale) || undefined,
		borderRadius:
			layout?.iconBorderRadius !== "full" && layout?.iconBorderRadius
				? scalePx(layout.iconBorderRadius, scale)
				: "9999px",
	};
}

export function SiteIcon({
	site,
	layout,
	size = BASE_ICON_SIZE,
	className = "",
	imageClassName = "",
	textClassName = "",
	initialClassName = "",
	loading = "lazy",
	showDefaultBackgroundColor = true,
}: {
	site: Pick<NavSite, "title" | "icon" | "bgColor" | "iconPadding">;
	layout?: IconLayout;
	size?: number;
	className?: string;
	imageClassName?: string;
	textClassName?: string;
	initialClassName?: string;
	loading?: "eager" | "lazy";
	showDefaultBackgroundColor?: boolean;
}) {
	const iconSrc = getIconImageSrc(site.icon);
	// 三级回退：原始图标 → 高清 Favicon → 标题首字母
	const [resolvedSrc, setResolvedSrc] = useState<string | null>(iconSrc);
	const [stage, setStage] = useState<0 | 1 | 2>(0);

	useEffect(() => {
		setResolvedSrc(iconSrc);
		setStage(0);
	}, [iconSrc]);

	const handleImageError = () => {
		if (stage === 0 && iconSrc) {
			const fallback = buildFaviconFallback(iconSrc);
			if (fallback && fallback !== resolvedSrc) {
				setResolvedSrc(fallback);
				setStage(1);
				return;
			}
		}
		setResolvedSrc(null);
		setStage(2);
	};

	const style = resolveSiteIconStyle({
		site,
		layout,
		size,
		showDefaultBackgroundColor,
	});

	const showImage = Boolean(site.icon) && Boolean(resolvedSrc);
	const showRawText = Boolean(site.icon) && !iconSrc;

	return (
		<span
			aria-hidden
			className={`flex shrink-0 items-center justify-center overflow-hidden text-center leading-none ${className}`.trim()}
			style={style}
		>
			{showImage ? (
				// eslint-disable-next-line @next/next/no-img-element
				<img
					alt=""
					src={resolvedSrc as string}
					width={size}
					height={size}
					className={`h-full w-full object-contain ${imageClassName}`.trim()}
					loading={loading}
					decoding="async"
					onError={handleImageError}
				/>
			) : showRawText ? (
				<span className={textClassName}>{site.icon}</span>
			) : (
				<span className={`font-semibold text-muted ${initialClassName}`.trim()}>
					{site.title.charAt(0)}
				</span>
			)}
		</span>
	);
}
