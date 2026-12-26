---
title: NodeStone SDK 总览
sidebar_position: 1
description: NodeStone SDK 的组成部分、支持的平台，以及作为启动器作者需要读哪几篇。
---

# NodeStone SDK 总览

[NodeStone SDK](https://github.com/NodeStoneDev/NodeStoneSDK) 是一个 Rust 核心加 C ABI 的下载库。它按 Compass 协议取清单、验签、解析文件地址，再用一个魔改过的 libtorrent 2.1.3 从 BT 节点、HTTP 镜像和官方源同时拉文件。启动器作者只需要处理界面和调用，下载细节不用自己写。

当前版本 **0.5.0**，对应 Compass 协议 `v0.12`，ABI 版本 0。

## 组成部分

| 部分 | 名称 | 说明 |
| --- | --- | --- |
| 核心库 | `nodestone-core`（Rust） | 验签、清单解析、缓存、下载调度、做种。通过 `nodestone_engine` 对接 libtorrent。 |
| C 接口 | `nodestone.h` | 头文件在 `include/nodestone/`，`nodestone_abi_version()` 当前返回 0。 |
| 动态库 | `nodestone.dll` / `libnodestone.so.0` / `libnodestone.0.dylib` | 发布件按平台提供，见[构建说明](/docs/sdk/internals/building)。 |
| Java 绑定 | `io.nodestone.sdk` | `NodestoneClient`、`Nodestone`、`Provider.Minecraft()`，JDK 11 以上。 |
| .NET 绑定 | `Nodestone` 命名空间 | `NodestoneClient`、`NodestoneSdk`，netstandard2.0。 |

支持的平台：Linux x64 / arm64、Windows x64 / arm64、macOS x64 / arm64。

## 接入流程

1. 读[启动器接入指南](/docs/sdk/integration)，里面有一份能直接跑的 `config.json` 和调用顺序。
2. 按你用的语言看 [Java](/docs/sdk/java) 或 [.NET](/docs/sdk/dotnet) 绑定说明；直接用 C 接口的话看 [C ABI 0 参考](/docs/sdk/c-api)。
3. 需要"给一个文件地址，拿回这个文件"的用法，看[客户端使用指南](/docs/sdk/client-guide)。它会讲 `get_file`、`get_torrent_for_url` 和下载目录的对应关系。
4. 想让启动器在做种这件事上有更多控制（限速、每日配额、计费网络策略），看[做种](/docs/sdk/seeding)。

## 建议先读的三篇

- [启动器接入指南](/docs/sdk/integration)：从零到第一次下载成功。
- [客户端使用指南](/docs/sdk/client-guide)：按地址取文件、处理版本目录。
- [C ABI 0 参考](/docs/sdk/c-api)：所有操作、参数和错误码。

其余文档分在两组里：[架构](/docs/sdk/architecture) 讲核心的内部结构，`设计文档` 目录下是各子系统的设计记录，`SDK 内部` 目录下是构建、测试、发布流程。

## 接口约定

- 所有字符串由 SDK 分配，用完调 `nodestone_string_free`。
- 操作名是一个 JSON 字符串，参数是一个 JSON 字符串，返回也是 JSON。
- 返回的 JSON 里 `ok` 为 `false` 时，`code` 是[错误码](/docs/sdk/c-api#错误处理)，`message` 是可读说明。

## 许可

Apache-2.0。
