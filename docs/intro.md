---
title: NodeStone 是什么
sidebar_position: 1
description: NodeStone 由 Compass 协议、NodeStone SDK 和一组开源工具组成，把 Minecraft 文件的下载分摊到玩家节点和镜像上。
---

# NodeStone 是什么

NodeStone 是一套让 Minecraft Java 版文件从多个地方同时下载的开源方案。它由三部分组成，都在 GitHub 的 [NodeStoneDev](https://github.com/NodeStoneDev) 组织下，按 Apache-2.0 发布：

- **[Compass Protocol（NCP）](/docs/compass/overview)**：一份协议规范。它规定了一份签名清单长什么样、文件地址怎么对应到 BitTorrent v2 种子，以及镜像怎么挂上去。Compass 仓库同时是官方按这份规范维护的元数据源。
- **[NodeStone SDK](/docs/sdk)**：一个 Rust 写的核心库，带 C ABI，另有 Java 和 .NET 绑定。启动器把它接进来，就能按文件地址取到文件；验签、缓存、下载调度、做种都由它处理。
- **[MagneticFlux 等工具](/docs/providers)**：自己搭一个 Compass 源要用到的服务端，以及测速、对比用的工具。

## 它解决什么问题

Minecraft 每个版本有几百个文件，分别放在 Mojang 的几个域名下。平常的下载方式是一个地址一个连接，速度看单一来源。NodeStone 把同一个大版本的文件打成一个 BitTorrent v2 种子，客户端下载时可以同时从三类来源取同一份文件：

1. 其他正在运行 NodeStone 客户端的玩家（BT 节点）；
2. 社区维护的 HTTP 镜像（比如 BMCLAPI）；
3. Mojang 官方源。

三类来源给出的字节都要按哈希核对，对不上就不会被采用。节点不够的时候，官方源和镜像照常工作，下载不会停在那里等。

## 怎么用

- **玩家**：用一个接入了 NodeStone 的启动器或者 [NodeStoneClient](https://github.com/NodeStoneDev/NodeStoneClient) 命令行工具。看[玩家指南](/docs/players)。
- **启动器作者**：接入 NodeStone SDK。看 [SDK 总览](/docs/sdk) 和[接入步骤](/docs/sdk/integration)。
- **想自己搭源的人**：看[自建 Compass 源](/docs/providers)。

技术细节放在后面的文档里：协议字段在 [Compass 协议](/docs/compass/protocol)，C 接口在 [C ABI 0 参考](/docs/sdk/c-api)。
