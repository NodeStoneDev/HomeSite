---
title: 常见问题
sidebar_position: 3
description: 关于 NodeStone 的下载、校验、做种、自建源与接入的常见问题。
---

# 常见问题

## 玩家

### 我需要自己装 BitTorrent 客户端吗？

不用。下载由启动器内的 NodeStone SDK 完成，游戏文件仍然落在启动器原来的目录。

### 文件会不会被改过？

清单用 minisign（Ed25519）签名，客户端内置并钉住公钥；每个文件按清单声明的哈希校验。源站或节点不可信时，校验不通过的文件不会交付。

### 我的上传会不会被占满？

是否做种由启动器决定。SDK 提供上传限速、每日额度和计费网络判断，计费网络下可禁止上传。

### 官方源挂了还能下吗？

如果清单与种子已在本地缓存，且 BT 节点或镜像可用，仍可完成下载。清单刷新失败不会清掉本地缓存。

## 开发者

### 支持哪些语言？

SDK 0.5.0 提供 C ABI 0 动态库 `nodestone`，以及 Java（JNI）和 .NET 绑定。头文件是 `include/nodestone/nodestone.h`，`nodestone_abi_version()` 返回 `0`。

### 必须自建 Compass 服务吗？

不用。官方 Compass 源可直接配置使用；也可以按协议自建源，或者在客户端注册多个 Provider。

### 清单版本怎么选？

当前是 `nscl/v0.12`，清单路径 `/v012/<namespace>/latest.json`，签名文件 `latest.json.<revision>.minisig`。`/v011/` 与 `/v012/` 可并行发布，旧客户端读不到 v0.12 的镜像表，会退化为仅官方源 WebSeed。

### 合规性怎么考虑？

在客户端上传官方游戏文件可能涉及 Mojang EULA 条款。是否接入、是否默认开启上传，建议启动器作者结合自身情况自行评估。
