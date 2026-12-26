---
title: 什么是 NodeStone
sidebar_position: 1
description: NodeStone 是一套开放的分发协议与 SDK，帮助启动器把 Minecraft 文件交给节点与镜像一起分发。
---

# 什么是 NodeStone

NodeStone 解决的是一件事：**启动器去哪里下载 Minecraft 文件，怎么确认拿到的文件没被改过。**

它由三部分组成：

- **Compass 协议（NCP）**：规定签名清单、文件标识、种子结构和校验方式。协议公开，谁都可以按它实现客户端或服务端。
- **Compass 元数据源**：官方按协议维护的清单与种子，覆盖 Minecraft 本体、Fabric、Forge 和 NeoForge。
- **NodeStone SDK 0.5.0**：启动器接入用的工具链，提供 C ABI 0 动态库，以及 Java、.NET 绑定。

## 对玩家意味着什么

你用的启动器接入 NodeStone 后，游戏文件可以从其他玩家和镜像源一起下载，速度快时不必全靠官方服务器；清单带签名、文件带哈希，下载结果会逐项校验。

不需要自己装 BT 客户端，也不需要改游戏目录。是否开启上传由启动器决定，SDK 也支持限速和按流量计费网络关闭上传。

想了解自己怎么用，看 [玩家指南](/news/nodestone-for-players)。

## 对启动器开发者意味着什么

把 NodeStone SDK 集成进启动器，就能按文件 URL 或 NSFID 下载：SDK 负责拉取并验签清单、展开种子、选择直链或 BT 下载、校验每个文件，并按需驱动做种。

- 先看 [启动器接入](/docs/sdk/integration) 了解调用顺序和最短示例
- 要自己实现协议或源端，看 [Compass 协议总览](/docs/compass/overview) 和 [协议规范](/docs/compass/protocol)

## 项目结构

| 仓库 | 作用 |
| --- | --- |
| [Compass](https://github.com/NodeStoneDev/Compass) | 协议规范、清单与种子结构、打包与部署建议 |
| [NodeStoneSDK](https://github.com/NodeStoneDev/NodeStoneSDK) | Rust 核心、C ABI 0、Java 与 .NET 绑定 |
| [HomeSite](https://github.com/NodeStoneDev/HomeSite) | 本站与文档 |

协议与文档按 Apache-2.0 许可发布。
