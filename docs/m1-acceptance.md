# M1 验收对照表：主站骨架 + SEO + 域名 + 站长平台

> 验收日期：2026-12-19
> 分支：`m0-cloudflare`
> 线上地址：https://8888023.xyz （www → 主域名 301）

## 1. M1 任务项

| # | 任务 | 状态 | 证据 |
|---|---|---|---|
| 1 | go-nav 导航前台可访问、分类完整 | ✅ | 线上首页 200，6 大分类 / 55 站点渲染正常 |
| 2 | 后台管理可访问 | ✅ | `/admin/login/` 200；**写入能力见第 3 节限制** |
| 3 | 广告位插入 layout、showAds 可开关 | ✅ | go-nav 原生 `ads / showAds / homeAdsEnabled` 保留，后台广告编辑器可用 |
| 4 | AdSense 接入 | ⏸ 预留完成 | `components/adsense-script.tsx` 仅在配置 `NEXT_PUBLIC_ADSENSE_CLIENT` 时加载；颜总暂无 Publisher ID |
| 5 | robots.txt（7.2 规范） | ✅ | `public/robots.txt`：Content-Signal、Googlebot/Bingbot 放行、AI 训练爬虫拦截、Sitemap 指向主域名 |
| 6 | sitemap.xml | ✅ | `app/sitemap.ts`，统一走 `lib/site-url.ts` |
| 7 | 每页 meta / canonical / OG | ✅ | 根 layout `metadataBase + alternates + openGraph + twitter`；详情页独立 `generateMetadata` |
| 8 | JSON-LD 结构化数据 | ✅ | 首页 `WebSite + SearchAction` |
| 9 | CF Pages/Workers 部署 | ✅ | OpenNext → Worker + Static Assets，`x-opennext: 1` |
| 10 | Googlebot / Bingbot 未被拦截 | ✅ | 两 UA 线上均 200（curl 实测） |
| 11 | Google Search Console 验证 | ✅ | DNS TXT + HTML meta 双验证，颜总确认通过 |
| 12 | Bing Webmaster 验证 | ✅ | 由 GSC 导入，颜总确认通过 |

## 2. 增值提案落地情况（M1 部分）

| 编号 | 功能 | 状态 |
|---|---|---|
| A1 | 全局命令面板（`/`、`Ctrl/Cmd+K`） | ✅ 已上线，55 站点索引 10.7 KB |
| A4 | 图标三级回退（原图标 → 高清 Favicon → 首字母） | ✅ 已上线并实测 |
| A5 | 本地收藏 + 最近访问 + 首页「我的收藏」 | ✅ 已上线，刷新后仍保留 |
| A8 | PWA manifest | ✅ 一期完成（Service Worker 留二期） |
| B1 | 可访问性与键盘交互 | ✅ 焦点态、aria、命令面板键盘导航 |
| B2 | 性能与广告体验 | ✅ 路由级分割、图片懒加载、广告位固定比例（后续持续优化） |
| B3 | SEO 细节 | ✅ 见第 1 节 5–8 项 |

A2（统计看板）、A3（工具参数记忆）、A6（IP 报告导出）、A7（AI 场景筛选）依赖 M2 数据，随 M2 交付。

## 3. 已知限制（记录进《待确认清单》）

1. **Cloudflare Workers 没有可写文件系统**
   - 读取：已通过 `lib/server/bundled-data.ts` 构建期打包兜底，前台数据完整。
   - 写入：后台「保存」在 Cloudflare 上会失败；本地 / Docker 部署不受影响。
   - 方案：M2 将 nav/website 配置迁移到 KV（或 D1），后台读写 KV。
2. **上传目录**：构建时把 `data/uploads` 同步进 `public/uploads`；CF 上新上传的图片需重新构建才可见（同样随 KV 方案一并解决）。
3. **AdSense**：预留接口已就位，等 Publisher ID。
4. **`workers.dev` 旧地址**：绑定自定义域名后默认关闭，如需保留可加 `workers_dev: true`。

## 4. 交接文档第 8 节验收进度（整站）

- [x] 导航可访问，分类完整（含 AI 工具分类的基础数据结构）
- [ ] 12 款工具可用 —— M2
- [x] AI 工具分类有数据，搜索可用（数据导入与场景筛选在 M2 完善）
- [ ] IP 检测 6 页能出结果 —— M2
- [x] 广告位已插入，showAds 可开关（AdSense 待 ID）
- [x] CF 站可访问，Googlebot/Bingbot 未被挑战拦截
- [x] sitemap / robots / 每页 meta / JSON-LD 齐全，GSC 与 Bing WMT 已验证
- [ ] D1 有点击统计数据，KV 有热点缓存 —— M2
- [ ] GitHub 仓库公开，LICENSE=AGPL-3.0 —— M3
- [x] M0 的 Next.js 16 兼容性结论已记录（`docs/m0-cloudflare-validation.md`）

## 5. 关键提交

```text
61f0f98  Google Search Console 站点验证 meta 标记
2b056d4  绑定 www 子域并301 到主域名
f292e0f  绑定自定义域名 8888023.xyz 到 Worker
5a6642e  全局命令面板 + 公开站点搜索索引
d97b3c3  更正正式域名为 8888023.xyz
2310e35  Workers 数据读取兜底 + uploads 静态化 + 收藏与图标回退
086e1a2  切换正式域名并预留 AdSense 接口
baf331f  SEO 基础（robots、canonical/OG、JSON-LD、manifest）
1986aca  清理 M0 临时验证文件
b3d8cae  M0：OpenNext 接入与组件移植验证
```
