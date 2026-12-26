---
title: 总体架构
sidebar_position: 2
description: NodeStone 的协议、清单、种子与 SDK 分层，以及一次下载的完整路径。
---

# 总体架构

NodeStone 把「文件在哪里」和「文件怎么传」分开：Compass 负责前者，SDK 负责后者。

## 一次下载经过什么

```text
启动器传入文件 URL 或 NSFID
  │
  ▼
读取并校验 NSCL 清单（<provider-root>/v012/<namespace>/latest.json + latest.json.<revision>.minisig）
  │
  ▼
按 NSFID 在 NSCI 索引中查到目标 Hash
  │
  ├─ 命中 assets.direct_file → 直链或内嵌载荷，校验整文件 SHA-256
  └─ 命中 assets.torrents    → 取 BT v2 种子，展开 file tree，按 rel_path 下载
                               WebSeed（官方源 + web_seed_mirrors 镜像）与 BT 节点并发
  │
  ▼
逐文件校验后落盘；可选加入做种
```

## 关键概念

| 名称 | 作用 |
| --- | --- |
| NSCL | 签名清单 `latest.json`，包含 `nsci`、`assets.torrents`、`assets.direct_file` 和 `web_seed_mirrors` |
| NSCI | `NSFID → Target Hash` 映射表，由 `latest.nsci` 指向，存进本地缓存 |
| NSFID | 文件标识，入口映射用 `url:<Base64(NCP-URL 规范化 URL)>`；`sha256:<Hex>` 用于 `nsci` 指针 |
| `web_seed_mirrors` | NSCL 顶层的镜像挂载表，按主机与 `subpath` 最长前缀匹配，不参与 InfoHash |
| BT v2 种子 | 文件树第一级为官方源主机名，其余为原始 UTF-8 路径段；官方源与镜像作为 WebSeed |

## SDK 分层

```text
Java 应用      .NET 应用      C / 其他语言
   |               |              |
nodestone_jni  Nodestone.Sdk      |
   \\_______________|______________/
                   |
             C ABI 0（nodestone 动态库）
                   |
        crates/nodestone-capi
                   |
        crates/nodestone-core
                   |
        crates/nodestone-engine → native/engine 垫片 → libtorrent 2.x
```

跨语言数据统一用 UTF-8 JSON 传递，公开头文件只暴露不透明句柄、标量返回码、回调和字符串，不暴露 Rust 内存布局。清单校验、条目解析、缓存与交付选择都在 `nodestone-core` 内完成。

## 命名空间

一份 `latest.json` 只服务一个命名空间，清单路径为 `<provider-root>/v012/<namespace>/latest.json`：

- `minecraft`：原版全量种子，按大版本打包
- `modloader_fabric` / `modloader_forge` / `modloader_neoforge`：按 `<loader>-<mc>-<ver>` 只打包热门组合，长尾走普通 HTTP

所有命名空间共用一个客户端，按配置注册多个 Provider。

详见[协议规范](/docs/compass/protocol)与 [SDK 架构说明](https://github.com/NodeStoneDev/NodeStoneSDK/blob/main/docs/architecture.md)。
