---
slug: nodestone-for-players
title: 为广大玩家介绍 NodeStone
authors: [nodestone]
tags: [发布]
date: 2026-12-27T11:00:00+08:00
description: NodeStone 是一个开源、公益的 Minecraft 下载网络：文件同时从玩家节点、镜像和官方源获取，下载更快、更稳，校验也更严格。
---

**NodeStone：开源、公益的 Minecraft 下载网络**

NodeStone 是一个开放、公益的 Minecraft 下载网络。只要在支持它的启动器里打开 NodeStone，就能直接使用；不用额外装软件，也不用自己挑节点。协议、SDK 和工具全部开源。

{/* truncate */}

## 为什么下载更快

同一个文件，NodeStone 会同时从三个地方取：其他玩家的节点、HTTP 镜像（主要是 BMCLAPI）和 Mojang 官方源。SDK 会持续估算每个来源的即时速度，把更多请求分给更快的来源。

即使暂时没有其他玩家做种，镜像和官方源也会一起供速，不会停下来等节点；用的人多了，节点参与进来，下载可以跑满你的带宽。你不需要手动切换来源。

## 文件安全吗

文件取回后都会校验：清单有 Ed25519 数字签名，文件按哈希核对，种子中的每个分块还会由 BitTorrent 协议校验。节点给了损坏的或被替换的文件，也会被拦下来，不会被采用。

NodeStone 不托管游戏文件。它只提供一份签名清单，说明文件应该从哪里取、取回来应该是什么哈希；文件本身来自 Mojang 官方源、镜像站和其他玩家。

如果你连这份清单也不完全信任，可以在启动器设置里打开额外元数据校验，让 SDK 再用 Mojang / BMCLAPI 的版本信息核对一遍。启动器没有提供这个开关的话，保持默认即可。

## 可以上传，也可以关掉

客户端运行期间，会把已经下载好的文件分享给其他玩家，帮他们下得更快。这是 NodeStone 的一部分：不需要公网 IP，也不用自己搭服务器，普通玩家就能参与上传。

上传不会不受控制：启动器可以设置上传速度和每日上限，在按流量计费的网络下，SDK 默认不做种。如果你的启动器提供上传开关，在设置里关掉即可，下载照常进行。

## 关于 NodeStone

NodeStone 从协议、SDK 到元数据生成工具全链路开源，欢迎所有人贡献代码、镜像和建议。元数据分发是 NodeStone 团队的公益免费服务。想自己部署一套源、做一个启动器，或者只是想看看它怎么实现，可以从 [NodeStoneDev](https://github.com/NodeStoneDev) 开始。

## 关于合规性的说明

把 Mojang 的文件再分发给其他人，严格说与 Mojang 的 EULA 有冲突。社区里长期存在第三方镜像，这一点并没有改变条款本身。是否开启上传，由你（以及你所用启动器的作者）自己判断。

## 相关链接

- **玩家**：[玩家指南](/docs/players)与[常见问题](/docs/faq)
- **启动器开发者**：[开发者版介绍](/news/nodestone-intro)与 [SDK 总览](/docs/sdk)
- **想自己搭源**：[自建 Compass 源](/docs/providers)
- **项目主页**：[NodeStoneDev](https://github.com/NodeStoneDev)
