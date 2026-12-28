# NodeStone 官网

NodeStone 官方网站的源码，基于 [Docusaurus 3](https://docusaurus.io/) 构建。

线上站点包含以下主要板块：

| 板块 | 路由 | 源码位置 |
| --- | --- | --- |
| 首页 | `/` | `src/pages/index.tsx` |
| 文档 | `/docs` | `docs/` |
| 状态 | `/status` | `src/pages/status.tsx`、`functions/api/v1/compass.ts` |
| 关于 | `/about` | `src/pages/about.tsx` |

## 本地开发

```bash
npm install
npm start          # http://localhost:3000
npm run build      # 产物输出到 build/
npm run serve      # 预览构建产物
npm run typecheck  # TypeScript 检查
```

## 目录结构

```
docs/
  intro.md                 NodeStone 是什么
  players.md, faq.md       玩家指南、常见问题
  sdk/                     开发者指南：接入指南、C ABI 参考、设计文档、内部文档
  providers/               自建源（MagneticFlux）
scripts/sync-docs.py       把 SDK、MagneticFlux 仓库的权威文档同步到 docs/
functions/api/v1/compass.ts 状态页的 Pages Function：GET /api/v1/compass，聚合 Compass 清单状态
src/pages/                 站点页面（首页、关于、状态）
src/components/            首页之外的站点级组件（含开场动画）
src/theme/Root.tsx         全局挂载点
static/brand/              品牌资产（字标、方块、favicon 等）
```

状态页使用版本化接口：Compass 状态由同源 `GET /api/v1/compass` 提供，Pages Function 内部读取
`GET https://flux.nodest.one/public/v1/namespaces`；签名记录由浏览器直接请求
`GET https://flux.nodest.one/public/v1/signatures?limit=30`。

## 部署

仓库：[NodeStoneDev/HomeSite](https://github.com/NodeStoneDev/HomeSite)。
内容托管在 **Cloudflare Pages** 项目 `nodestone`，对外域名 **https://nodest.one/**。

项目是 **Git 集成**（Cloudflare 的 GitHub App 装在 NodeStoneDev 组织上），
**往 `main` 推一次就自动构建发布**，仓库里不需要部署工作流，也不需要 `CLOUDFLARE_API_TOKEN`。

链路：

```
浏览器 → nodest.one（nodest.one 区 apex，CNAME 摊平 → nodestone.pages.dev）
        → nodestone.pages.dev（Cloudflare Pages，证书由 Cloudflare 签发）
```

Pages 项目里的构建参数：

| 项 | 值 |
| --- | --- |
| 生产分支 | `main` |
| 框架预设 | 无 |
| 构建命令 | `npm run build` |
| 构建输出目录 | `build` |
| 根目录 | （空，即仓库根） |
| 环境变量 | `NODE_VERSION=22`（`engines` 只要求 ≥20，CI 用 22，两边保持一致） |

| 工作流 | 触发 | 动作 |
| --- | --- | --- |
| `.github/workflows/ci.yml` | PR、非 `main` 分支 push | `npm ci` → `tsc --noEmit` → `npm run build`，只校验不发布 |

- 发布只走 Cloudflare：仓库里原来那个 `deploy.yml`（GitHub Pages）已经删了，`static/CNAME` 也删了；别再加回来，那些只对 GitHub Pages 有意义。
- 想在本地顶一份（比如临时验证产物）仍可手工上传，会在部署列表里多一条 ad-hoc 记录：

```bash
npm run build
wrangler pages deploy build --project-name=nodestone --branch=main --commit-dirty=true
```

- 改域名要三处同步，否则 sitemap/canonical 指向旧域名：

| 位置 | 当前值 |
| --- | --- |
| `docusaurus.config.ts` 的 `url` | `https://nodest.one`（`baseUrl` 保持 `/`） |
| Cloudflare DNS（nodest.one 区） | `nodest.one`（CNAME 摊平）与 `www.nodest.one` → `nodestone.pages.dev`，橙云代理 |
| Pages 项目 → 自定义域 | `nodest.one`、`www.nodest.one`，以及保留的旧域 `nodestone.asxz.one` |
| Redirect Rules | `www.nodest.one` 与 `nodestone.asxz.one` 301 到 `https://nodest.one`，保留路径和查询串 |

注意：wrangler 登录拿到的 OAuth 令牌只有 `pages:write` 和 `zone:read`，
**没有 DNS 写权限**（DNS API 返回 `10000 Authentication error`），DNS 记录只能在 Cloudflare
控制台改，或另配带 `Zone.DNS:Edit` 的 API Token。

## 内容来源

`docs/sdk/` 和 `docs/providers/magneticflux.md` 由 `scripts/sync-docs.py` 从同级的
[NodeStoneSDK](https://github.com/NodeStoneDev/NodeStoneSDK) 和 [MagneticFlux](https://github.com/NodeStoneDev/MagneticFlux)
仓库复制过来，正文保持一致，只统一标题层级、改写站内链接，并在文末注明原文和同步日期。
修改这些内容请回到上游仓库，再重新运行同步脚本。

## 品牌

配色、字体与字标用法见 `../Brand/README.md`。站点使用 Plus Jakarta Sans（自托管于
`@fontsource-variable/plus-jakarta-sans`），主色为 `#5B6BA8`。

## 许可

站点源码与文档以 Apache-2.0 许可发布。
