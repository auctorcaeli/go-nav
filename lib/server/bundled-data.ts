import navJson from "../../data/nav.json";
import websiteJson from "../../data/website.json";
import type { NavConfig, WebsiteData } from "@/types";

/**
 * 构建期打包进产物的数据快照。
 *
 * Cloudflare Workers 运行时没有可读的本地文件系统，`data/*.json` 无法在
 * 运行时通过 fs 读取；因此以构建时的 JSON 作为兜底数据，保证前台分类、
 * 站点、广告配置完整可渲染。本地 / Docker 部署仍优先读取实时文件，
 * 后台保存继续写入 data/（Cloudflare 上的写入迁移见 M2 KV 方案）。
 */
export const BUNDLED_NAV = navJson as unknown as NavConfig;
export const BUNDLED_WEBSITE = websiteJson as unknown as WebsiteData;
