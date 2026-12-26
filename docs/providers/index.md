---
title: 自建 Compass 源
sidebar_position: 1
description: 用 MagneticFlux 搭一个自己的 Compass 元数据源，以及相关的服务端工具。
---

# 自建 Compass 源

一个 Compass 源由两部分组成：一份签名清单（`latest.json` 加它的 `.minisig`），和可供下载的种子与元数据。官方源由 [MagneticFlux](https://github.com/NodeStoneDev/MagneticFlux) 生成；你也可以用它搭一个自己的源，比如给内网或者镜像站用。

## 用 MagneticFlux 搭建

MagneticFlux 是一个用 Go 写的单文件程序。它定时拉 Mojang 的版本清单，把每个大版本打成 BitTorrent v2 种子，生成 Compass 清单，用 Minisign 签名，然后把产物发布到本地目录或者任意 S3 兼容的存储。

需要的准备：

- 一对 Minisign 密钥。`-keygen` 可以直接生成。
- 一个写入地址。本地目录，或者 S3 兼容存储的 bucket 和凭证。
- 一份 Compass 配置，写明命名空间、镜像列表和 Tracker 地址。

配置和启动参数见 [MagneticFlux 说明](/docs/providers/magneticflux)。服务端应当满足的协议约束见[服务端推荐实现](/docs/compass/server)。

## 多实例协同

如果多个 MagneticFlux 实例同时运行，可以用 [MagneticFluxWorker](/docs/providers/magneticflux-worker) 做控制面：它跑在 Cloudflare Workers 上，用 D1 和 R2 协调修订号的分配、签名和最终指针的发布。单实例不需要它。

## 其他工具

| 工具 | 用途 |
| --- | --- |
| [MagneticFlux](/docs/providers/magneticflux) | 生成并发布 Compass 源 |
| [MagneticFluxWorker](/docs/providers/magneticflux-worker) | 多实例控制面 |
| [Tongstone](/docs/providers/tongstone) | 下载吞吐对比工具，已归档，功能并入了 NodeStoneClient 的 `nodestone matrix` |

## 让客户端信任你的源

客户端配置里的 `providers` 数组可以加多项。每一项写 `namespace`、`urls`（源地址列表）和 `keys`（Minisign 公钥列表）。客户端会按顺序尝试，验签不过的源不会被采用。细节见[启动器接入指南](/docs/sdk/integration)。

## 发布文件的要求

同一份输入应当产出字节完全一致的产物，这样镜像之间才能互相校验。[确定性打包](/docs/compass/deterministic-packaging)写了具体要求。
