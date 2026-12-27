---
slug: nodestone-intro
title: 介绍 NodeStone
authors: [nodestone]
tags: [发布]
date: 2026-12-27T10:00:00+08:00
description: 面向启动器开发者的 NodeStone 介绍：Compass 签名清单、NodeStone SDK、BitTorrent v2 多源下载与校验。
---

**NodeStone：基于签名清单与 BitTorrent v2 的 Minecraft 文件分发网络**

NodeStone 是一个开源、去中心化的 Minecraft 文件分发网络，用来分担中心化镜像的带宽压力，也让下载不再只依赖一两个地址。它不托管游戏文件：维护团队只生成并分发一份签名的清单，客户端拿到清单后，通过 BitTorrent v2 节点、HTTP 镜像和 Mojang 官方源获取文件。

{/* truncate */}

## 组成

- **Compass Protocol（NCP）**：规定签名清单长什么样、文件地址怎样对应到 BitTorrent v2 种子，以及镜像如何挂上去。Compass 仓库同时维护官方元数据源。当前版本为 NCP v0.12.0。
- **NodeStone SDK**：Rust 核心加 C ABI，另有 Java 和 .NET 绑定。启动器接入后只需按文件地址请求文件；验签、清单解析、缓存、下载调度和做种都由 SDK 负责。当前版本为 0.5.2，对应 NCP v0.12。
- **MagneticFlux 等工具**：用来生成并发布自己的 Compass 源，不用依赖官方团队。

## 主要特性

- **混合拉取与兜底回退**：同一个文件同时从 BT 节点、HTTP 镜像（如 BMCLAPI）和 Mojang 官方源获取。节点不足或网络环境差时，镜像与官方源照常供速，下载不会停下来等节点。SDK 用的 libtorrent fork 还接入了第一版 HTTP Web Seed 速率感知调度器（试验）：通过 EWMA 速率估计、在途请求预算和动态 lane，把请求分给更快的来源，并按组检测停滞；当前只作用于 HTTP Web Seed。
- **去中心化与可自建**：文件传输依托 BitTorrent v2 网络，签名清单本身也可以由多个镜像联合分发。从元数据生成服务 MagneticFlux 到客户端 SDK 全链路开源，欢迎所有人贡献；任何团队或个人都能用 MagneticFlux 部署自己的 Compass 源，在 SDK 里配置自己的 provider 和公钥，可用性不必绑在某一台服务器或某一个团队上。
- **校验与上传控制**：面对不可信的节点，NodeStone 用 Ed25519（EdDSA）签名的清单、逐个文件的哈希核对，以及 BitTorrent v2 的分块校验来保证文件完整性；签名缺失或校验失败就换源，不会降级到不验签的解析。如果连 NodeStone 团队也不完全信任，SDK 支持额外元数据校验，用 Mojang / BMCLAPI 的版本元数据再核对一次。上传侧提供限速、每日配额和计费网络策略（默认不在计费网络上做种）。
- **低门槛与全开源**：NodeStone 的元数据分发是一项纯公益免费服务，欢迎任何人提交 PR、建议和镜像。网络不要求公网 IP 或稳定服务器，普通客户端就能参与上传和下载；节点、服务端等相关代码全部开源，任何人都能自行部署，即使没有 NodeStone 团队，网络也可以继续运行。

## 关于合规性的说明

严格来讲，在客户端开启 NodeStone 的上传（做种分发官方文件）在条款上违反了 Mojang EULA。不过作为一个客观事实供参考：Mojang 已经 9 年没有管过 BMCLAPI 了。是否接入、以及是否默认开启上传，建议由各位启动器作者结合自身情况自行评估。

## 接入与参考

- **启动器开发者**：从 [SDK 总览](/docs/sdk) 和[启动器接入指南](/docs/sdk/integration)开始；接口见 [C ABI 0 参考](/docs/sdk/c-api)，另有 [Java](/docs/sdk/java) 和 [.NET](/docs/sdk/dotnet) 绑定。源码在 [NodeStoneDev/NodeStoneSDK](https://github.com/NodeStoneDev/NodeStoneSDK)。
- **协议与实现**：[Compass 概览](/docs/compass/overview)、[Compass 协议规范](/docs/compass/protocol)、[客户端推荐实现](/docs/compass/client)和[变更日志](/docs/compass/changelog)。
- **自建源**：[自建 Compass 源](/docs/providers)与 [MagneticFlux](/docs/providers/magneticflux)。
- **玩家**：[玩家指南](/docs/players)与[玩家版介绍](/news/nodestone-for-players)。
- **项目主页**：[NodeStoneDev](https://github.com/NodeStoneDev)。
