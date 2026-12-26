---
title: 自建镜像源
sidebar_position: 2
description: 部署一个 NodeStone 镜像源：目录布局、清单构建、签名发布与做种运维。
---

# 自建镜像源

NodeStone 允许多个源同时提供服务。同一个种子在任何源里的 InfoHash 一致，差别在各自的 `delivery` 配置（种子直链、是否内嵌、Tracker 等）。

工程细节以[服务端推荐实现](/docs/compass/server)为准，本文只讲部署顺序与常见坑。

## 1. 目录布局

```text
<源根>/
└── v012/
    └── minecraft/
        ├── latest.json
        ├── latest.json.<revision>.minisig
        └── torrents/
            └── <torrenthash>.torrent
```

路径里的 `v012` 对应 `filetype: "nscl/v0.12"`，不要改动；`<namespace>` 与清单里的 `namespace` 必须一致。签名文件名里的 `<revision>` 是清单顶层 `revision` 的十进制整数。

## 2. 构建顺序

1. 抓上游、算哈希：拉取 Mojang 元数据，真实下载并校验原始字节，计算每个文件的哈希。
2. 打包 BT v2 种子。推荐按[确定性打包规范](/docs/compass/protocol)生成，`info["file tree"]` 第一级为官方源主机名，后续为百分号解码后的原始 UTF-8 路径段；`piece length` 推荐 65536；`announce` / `announce-list` 按自己部署的 Tracker 填写。
3. 组装 `latest.json`：按命名空间填 `nsci`、`assets.torrents`、`delivery.url` 与顶层 `web_seed_mirrors`。`delivery.url` 支持 `${PROVIDER_URL}`、`${MANIFEST_URL}`、`${NAMESPACE}`、`${REVISION}` 单遍展开；镜像挂载表不写进种子，不参与 InfoHash。
4. 签名：`minisign -S -s <私钥> -m latest.json -x latest.json.<revision>.minisig`，`trusted comment` 建议写 `namespace:<ns> revision:<n> date:<iso8601>`。
5. 发布：先上传种子，确认 Seeder 已挂载并在线，再原子替换 `latest.json` 与对应的 `.minisig`。

:::danger 顺序不能反
清单一旦指向尚未上传或没有做种者的种子，客户端就会拿到 404 或 0 速率。先种子、后清单。
:::

## 3. 资源分类

| 资源 | 做法 |
| --- | --- |
| `version_manifest_v2.json` 等高频顶层入口 | `assets.direct_file` 内嵌直出，按整文件 SHA-256 校验 |
| Minecraft 原版本体 | 按大版本打包 BT v2 全量种子（`minecraft-<major>-full`） |
| Fabric / Forge / NeoForge 热门组合 | 按 `<loader>-<mc>-<ver>` 打包进对应命名空间 |
| 长尾 ModLoader 组合 | 不进清单，走普通 HTTP，由应用层校验 |

高频入口变化后只换清单，不重打历史种子。

## 4. 命名空间与修订号

- `namespace` 一经发布不要更改，客户端会把它与本地预配置比对。
- `revision` 必须严格单调递增，用非负整数的最短十进制 JSON 表示；客户端会拒绝更小的 `revision`，这是防回滚的唯一手段。
- `generatedBy` 写构建节点标识（如 `compass-worker-hk-01`），`generateDate` 用 ISO 8601 UTC。

## 5. 做种与 Tracker

- 每个新种子发布前，至少一个 Seeder 必须挂载完整种子（含完整 `piece layers`）并在线。
- `delivery.magnetic` 至少带一个 `&tr=` Tracker，形如 `magnet:?xt=urn:btmh:1220<64-hex>&dn=<name>&tr=<url-encoded-tracker>`。
- 支持磁力的客户端需启用 DHT / PEX / LSD，并实现 BEP-52 的 `hash request` / `hashes`，否则拿不到 `piece layers`。

## 6. 上线自检

- [ ] `latest.json.<revision>.minisig` 通过 minisign 校验，`trusted comment` 含命名空间
- [ ] `filetype` / `namespace` / `revision` / `generatedBy` / `generateDate` 齐全
- [ ] `assets.torrents` 中每个 Hash 都能在 `torrents/` 找到对应文件（或内嵌载荷可解码）
- [ ] 抽样的 `NSFID` 解码后与种子 `file tree` 拼出的 URL 一致
- [ ] Seeder 在线，Tracker 可 announce，磁力链接可拉到元数据
- [ ] 换一个 Provider 地址访问，签名与内容一致
