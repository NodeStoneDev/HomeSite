---
title: NodeStone 是什么
description: NodeStone 是一套给 Minecraft 启动器用的分发方案：签名清单加 NodeStone SDK，文件同时从玩家节点、镜像站和官方源下载。
---

NodeStone 是一套给 Minecraft Java 版启动器用的分发方案。启动器先读一份签名清单，再按文件地址从其他玩家的节点、社区镜像站或 Mojang 官方源取文件，每个文件取回后核对 SHA-256。

它由两部分组成，都在 GitHub 的 [NodeStoneDev](https://github.com/NodeStoneDev) 组织下，按 Apache-2.0 发布：

- **[NodeStone SDK](/docs/sdk)**：一个 Rust 核心加 C ABI 的动态库，另有 Java 和 .NET 绑定。验签、清单解析、缓存、下载调度和做种都在里面，启动器只负责界面和调用。
- **[MagneticFlux](/docs/providers/magneticflux)**：生成并发布清单的服务端程序。官方源用它维护，你也可以用它搭自己的源。

## 它解决什么问题

Minecraft 每个版本有几百个文件，分别放在 Mojang 的几个域名下。平常的下载方式是一个地址一个连接，速度只看这一个来源。NodeStone 把同一个大版本的文件打成一个 BitTorrent v2 种子，客户端下载时可以同时从三类来源取同一份文件：

1. 其他正在运行 NodeStone 客户端的玩家；
2. 社区维护的 HTTP 镜像，比如 BMCLAPI；
3. Mojang 官方源。

三类来源给出的字节都要按哈希核对，对不上就不会被采用。节点不够的时候，官方源和镜像照常工作，下载不会停在那里等。

## 怎么用

- **玩家**：用一个接入了 NodeStone 的启动器，或者 [NodeStoneClient](https://github.com/NodeStoneDev/NodeStoneClient) 命令行工具。看[玩家指南](/docs/players)。
- **启动器作者**：接入 NodeStone SDK。看[开发者指南](/docs/sdk) 和[启动器接入指南](/docs/sdk/integration)。
- **想自己搭源**：看[自建源](/docs/providers)。

协议字段、接口定义这些技术细节单独放在文档里：[C ABI 0 参考](/docs/sdk/c-api)列出全部操作和错误码，[架构](/docs/sdk/architecture)讲核心内部的结构。
