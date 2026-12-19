# 第三方声明与修改记录

本仓库整体以 GNU Affero General Public License v3.0 only（AGPL-3.0-only）发布，完整许可文本见根目录 `LICENSE`。

## 修改声明

- 修改日期：2026-12-17 至 2026-12-19。
- 基础项目：[dengxiwang/go-nav](https://github.com/dengxiwang/go-nav)，MIT License，Copyright (c) 2026 dengxiwang。原始 MIT 许可文本保存在 `LICENSES/go-nav-MIT.txt`。
- 本次修改范围：在线工具箱、AI 场景导航、IP 与浏览器检测、Cloudflare Workers 部署、D1 点击统计、KV 配置与上传持久化、后台统计看板、SEO 与 sitemap 扩展。对应源码主要位于 `app/`、`components/`、`lib/`、`scripts/`、`data/`、`schema.sql` 与 `wrangler.jsonc`。
- 本仓库公开源码地址：[auctorcaeli/go-nav](https://github.com/auctorcaeli/go-nav)。网络交互用户可通过该仓库获取对应源码。

## 参考项目与许可

### FlareTools

- 来源：[arctan303/FlareTools](https://github.com/arctan303/FlareTools)，参考提交 `f6965b2`。
- 许可：MIT License，Copyright (c) 2026 FlareTools Contributors。
- 用途：参考工具算法与功能形态，使用 TypeScript 重新实现。MIT 原文保存在 `LICENSES/FlareTools-MIT.txt`。

### AI Nav Hub

- 来源：[biqiufeng/ai-nav-hub](https://github.com/biqiufeng/ai-nav-hub)，参考提交 `a60debc`。
- 许可：MIT License，Copyright (c) 2026 biqiufeng。
- 用途：参考分类与场景筛选思路，并转换其公开目录数据到 `data/ai-tools.json`。MIT 原文保存在 `LICENSES/ai-nav-hub-MIT.txt`。
- 说明：目录中的第三方产品名称、商标和链接归各自权利人所有，本站只作索引与跳转。

### One IP

- 来源：[zhihui-hu/one-ip](https://github.com/zhihui-hu/one-ip)，本地参考 Fork 为 `auctorcaeli/one-ip`，参考提交 `bc4dec8`。
- 许可：AGPL-3.0-only。
- 用途：参考 IP 检测、浏览器指纹与 WebRTC/泄露检测的功能边界，本项目采用 Next.js 与公开数据源重新实现；没有打包 MaxMind `.mmdb`、`qqwry.dat` 或商业风控数据库。

## 数据与外部服务

- 公开 IP 归属数据：ipwho.is、GeoJS、RDAP/RIR。
- AI 工具目录：AI Nav Hub 公开 `catalog.json`，仅保存公开名称、简介、链接与基础标签。
- 可选信誉源：AbuseIPDB、GreyNoise、IP2Location；只有部署者配置对应 API Key 后才会启用。
- 外部服务的条款、额度与可用性由各服务方决定；本项目不保证其持续可用。

## 无担保

本项目按“现状”提供，不附带任何明示或默示担保。IP 质量、浏览器指纹、WebRTC 与近似风险结果仅用于辅助排查，不构成安全认证、法律意见或平台官方判定。
