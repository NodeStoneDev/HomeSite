---
slug: nodestone-for-players
title: 为广大玩家介绍 NodeStone
authors: [nodestone]
tags: [发布]
date: 2026-11-25T11:00:00+08:00
description: 给玩家的 NodeStone 说明：换用支持 NodeStone 的启动器，文件会从节点与镜像一起下载，并按哈希校验。
---

NodeStone 是一个开源的 Minecraft 下载网络。你用支持它的启动器下载游戏，不需要额外安装软件。

{/* truncate */}

启动器先取一份签名清单和一份哈希索引，再按文件哈希从其他玩家、镜像或官方源取文件。普通玩家不必关心这些步骤。

- 多一条下载来源：文件可以从 BT 节点、WebSeed 镜像和官方源一起取。冷门版本或附近没有节点时，回退官方源，不会卡住。
- 不依赖单台服务器：分发走节点与镜像，客户端可配置多个 Provider 源。
- 每个文件都核对哈希：清单用 minisign 签名，文件按 SHA-256 校验。节点传来的数据被改过，启动器会拒绝。
- 可以顺手做种：不需要公网 IP 或服务器，启动器开着就能给别人提供文件。是否默认上传由启动器作者决定，相关条款风险见官网首页说明。

## 相关链接

- 普通玩家：直接在你的启动器里打开 NodeStone 开关，或换用支持 NodeStone 的启动器即可。
- 想专门帮大家加速：如果你有闲置的服务器或宽带想做贡献，可以看[节点部署说明](/docs/guides/self-hosted-mirror)。
- 想了解具体原理：[原理介绍](/docs/intro)与[总体架构](/docs/architecture)。
- 想看技术细节：[面向开发者的介绍](/news/nodestone-intro)。
- 项目主页：[NodeStoneDev/Compass](https://github.com/NodeStoneDev/Compass)。
