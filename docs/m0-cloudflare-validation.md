# M0 技术验证结论：Next.js 16 → Cloudflare

> 验证日期：2026-12-17  
> 分支：`m0-cloudflare`  
> 结论：**通过**。Next.js 16.5.3 可通过 OpenNext adapter 构建、本地预览并部署到 Cloudflare；one-ip 的 React 组件可移植进 Next.js。

## 1. 适配方案选型

| 方案 | 结论 |
|---|---|
| `@cloudflare/next-on-pages` 1.13.16 | ❌ 已 deprecated，peer 限制 `next <=15.5.2`，不支持 Next 16 |
| `@opennextjs/cloudflare` 1.21.1 | ✅ 采用；peer 要求 `next >=16.5.2`，故 Next 从 16.5.0 升级到 16.5.3 |

说明：OpenNext 将 Next.js 部署为 **Worker + Static Assets**（不是传统 Pages 项目），符合交接文档"OpenNext adapter"的允许范围；独立的聚合 API 仍可按原架构单独部署 Worker。

## 2. 关键版本

| 组件 | 版本 |
|---|---|
| Node（go-nav 构建） | v22.24.0 |
| pnpm（go-nav） | 12.3.4（`packageManager` 固定） |
| Next.js | 16.5.3 |
| React | 19.3.1 |
| @opennextjs/cloudflare | 1.21.1 |
| wrangler | 4.175.0 |

## 3. 新增/修改的配置

| 文件 | 作用 |
|---|---|
| `wrangler.jsonc` | Worker 名 `go-nav-m0`，`nodejs_compat`，ASSETS/IMAGES/自引用绑定；**暂未启用 R2 增量缓存** |
| `open-next.config.ts` | `defineCloudflareConfig()` 默认配置（无 R2） |
| `public/_headers` | `/_next/static/*` 长缓存 |
| `.dev.vars` | `NEXTJS_ENV=development`（已 gitignore） |
| `package.json` | 新增 `preview` / `deploy` / `upload` / `cf-typegen` 脚本 |
| `next.config.ts` | 追加 `initOpenNextCloudflareForDev()` |
| `.gitignore` | 忽略 `.open-next`、`.wrangler`、`.dev.vars*` |

## 4. 验证结果

### 4.1 本地构建与预览

```bash
pnpm exec opennextjs-cloudflare build   # ✅ OpenNext build complete
pnpm exec wrangler dev --port 8787      # ✅ Ready on http://localhost:8787
```

| 检查项 | 结果 |
|---|---|
| 首页（Googlebot / bingbot / 普通 UA） | ✅ HTTP 200，title=`Go Nav` |
| `sitemap.xml` | ✅ 200 |
| `robots.txt` | ⚠️ 本地 404（go-nav 尚未提供该文件，属 M1 任务） |

### 4.2 线上部署

```bash
CLOUDFLARE_API_TOKEN="$(security find-generic-password -s cloudflare-api-token -w)" \
CLOUDFLARE_ACCOUNT_ID="e84ad0106491b2a7d502ceb48991dd34" \
pnpm exec opennextjs-cloudflare deploy
```

线上地址：`https://go-nav-m0.go-nav.workers.dev`

| 检查项 | 结果 |
|---|---|
| TLS 证书 | ✅ `CN=go-nav.workers.dev`，有效期至 2027-03-17 |
| Googlebot UA 首页 | ✅ 200 |
| bingbot UA 首页 | ✅ 200 |
| 普通浏览器 UA 首页 | ✅ 200 |
| `sitemap.xml` | ✅ 200 |
| `robots.txt` | ⚠️ 返回 Cloudflare 默认内容，M1 需用 `public/robots.txt` 覆盖 |
| 响应头 | ✅ `x-opennext: 1`、`server: cloudflare`、HTTP/2 |

备注：首次部署后 workers.dev 证书有约数分钟签发延迟，期间 HTTP 80 可用、HTTPS 握手失败；证书签发后 HTTPS 正常。

### 4.3 one-ip React 组件移植

- 选取 one-ip `src/components/lazy-mount.tsx`（仅依赖 React hooks，无 Vite/路由耦合）。
- 复制到 `components/m0-one-ip/lazy-mount.tsx`，新建测试页 `app/m0-test/page.tsx`。
- 结果：✅ 编译通过、静态生成、本地与线上均返回 200，页面包含 `LazyMount OK`。

结论：one-ip 组件基于 React 19 hooks，可在 Next.js 16 App Router 中移植；后续需处理的只是路径别名（`@/`）、样式体系（Tailwind/CSS 变量）和第三方依赖（lucide-react、radix-ui、cn 等）。

## 5. 遗留事项（进入 M1 前处理）

1. `app/m0-test/` 与 `components/m0-one-ip/` 是验证用临时文件，**已在 M1 开始时删除**（验证结论保留在本文档中）。
2. `wrangler.jsonc` 的 Worker 名 `go-nav-m0` 为测试名，正式部署前改为正式名称。
3. R2 增量缓存暂未启用（避免 M0 创建额外云资源）；如需 ISR/缓存，M1 按 OpenNext 文档补 `NEXT_INC_CACHE_R2_BUCKET`。
4. `public/robots.txt` 尚未创建，属 M1 SEO 任务。
5. Cloudflare API Token 需保持 `Workers Scripts: Edit` 等权限。
6. 尚未推送 GitHub；`m0-cloudflare` 分支目前只有本地提交。

## 6. M0 验收对照

- [x] 能 build
- [x] 能在 CF 跑起最小/完整 Next.js 页面
- [x] Googlebot / Bingbot UA 返回 200
- [x] one-ip React 组件可移植进 Next.js
- [x] Next.js 16 兼容性结论已记录（采用 Next 16.5.3 + OpenNext 1.21.1，无需降级 Next 15）
