---
title: Compass 总览
sidebar_position: 1
description: Compass 协议和官方元数据源的关系，以及服务端、客户端各自要读哪几篇。
---

# Compass 总览

Compass 是 NodeStone 的协议层。它有两样东西：

- **协议规范**（NCP，当前修订版本 `v0.12`）：规定签名清单的格式、Minecraft 文件地址如何对应到 BitTorrent v2 种子，以及镜像如何挂载到种子上。
- **官方元数据源**：由 [MagneticFlux](/docs/providers/magneticflux) 定时从 Mojang 的版本清单生成，发布在 `https://compass.nodest.one`，客户端通过 `https://compass.nodest.one/v012/<namespace>/latest.json` 取清单。

[Compass 仓库](https://github.com/NodeStoneDev/Compass) 只有文档，没有代码。要自己实现一个客户端或者服务端，从下面的文章开始。

## 从哪篇读起

| 你要做什么 | 读这篇 |
| --- | --- |
| 了解协议的整体结构、命名空间和清单是怎么生成的 | [Compass 概览](/docs/compass/overview) |
| 实现一个客户端，或者写 SDK 的另一个语言绑定 | [协议规范](/docs/compass/protocol)，然后[客户端推荐实现](/docs/compass/client) |
| 搭建一个 Compass 源 | [服务端推荐实现](/docs/compass/server)，以及[自建 Compass 源](/docs/providers) |
| 想知道一个版本、一个文件对应到哪个种子和路径 | [命名空间与种子映射](/docs/compass/namespaces) |
| 想知道哪些镜像被写进了官方清单、怎么申请加入 | [推荐镜像](/docs/compass/mirrors) |
| 要发布 Compass 源的文件 | [确定性打包](/docs/compass/deterministic-packaging) |
| 想知道哪些设计点还没有定论 | [待解决问题](/docs/compass/pending) |

## 官方源的基本情况

- 命名空间：`minecraft`（默认）、`modloader_fabric`、`modloader_forge`、`modloader_neoforge`。
- 签名：每个 `latest.json` 配一个 `latest.json.<revision>.minisig`，Minisign Ed25519。
- Tracker：`https://tracker.nodest.one/announce`。
- 协议变更记录在[变更日志](/docs/compass/changelog)。

## 和 SDK 的关系

[NodeStone SDK](/docs/sdk) 已经按这份规范实现了完整的客户端。除非你要自己写实现，否则不需要直接读协议规范，接入 SDK 即可。
