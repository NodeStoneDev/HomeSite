---
slug: nodestone-intro
title: 介绍 NodeStone
authors: [nodestone]
tags: [发布]
date: 2026-11-25T10:00:00+08:00
description: 给启动器开发者的 NodeStone 说明：签名清单、哈希索引和 v0.12.0 / SDK 0.5.0 的接入入口。
---

NodeStone 是一套给 Minecraft 启动器用的分发协议和 SDK。启动器按协议读一份签名清单，再按 NSFID 从 BT 节点、WebSeed 镜像或官方源取文件，逐项核对 SHA-256。

{/* truncate */}

## 开发者需要知道的事

- **SDK 0.5.0**：提供 C ABI 0 动态库 `nodestone`，以及 Java JNI 与 .NET 绑定；跨语言数据统一为 UTF-8 JSON，公开头文件只暴露不透明句柄、返回码、回调和字符串。
- **Compass v0.12.0**：清单路径 `<provider-root>/v012/<namespace>/latest.json`，签名文件 `latest.json.<revision>.minisig`。镜像表 `web_seed_mirrors` 放在 NSCL 顶层，改镜像不换 InfoHash。
- **四类命名空间**：`minecraft` 按大版本打包；`modloader_fabric`、`modloader_forge`、`modloader_neoforge` 只打包热门组合，长尾走普通 HTTP。
- **多个源**：可在配置里填多个 Provider 根地址，也可以用 DNS TXT（`_nodestone.<domain>`）发现源。

完整接入步骤见[SDK 接入指南](/docs/sdk/integration)，协议细节见[协议规范](/docs/compass/protocol)。

## 关于合规性的说明

在客户端开启上传（做种分发官方文件）与 Mojang EULA 存在冲突。是否接入、以及是否默认开启上传，请由启动器作者自行评估。

## 相关链接

- [给玩家的介绍](/news/nodestone-for-players)
- [总体架构](/docs/architecture)
- [自建镜像源](/docs/guides/self-hosted-mirror)
- [NodeStoneSDK 仓库](https://github.com/NodeStoneDev/NodeStoneSDK)
