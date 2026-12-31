---
title: 开发者指南
description: 给启动器作者：NodeStone SDK 的组成部分、支持的平台，以及需要读哪几篇。
---

[NodeStone SDK](https://github.com/NodeStoneDev/NodeStoneSDK) 是一个 Rust 核心加 C ABI 的下载库。它取清单、验签、解析文件地址，再用一个魔改过的 libtorrent 2.1.3 从 BT 节点、HTTP 镜像和官方源同时拉文件。启动器作者只需要处理界面和调用，下载细节不用自己写。

当前版本 0.6.0-pre.1，ABI 版本 0。

## 组成部分

| 部分 | 名称 | 说明 |
| --- | --- | --- |
| 核心库 | `nodestone-core`（Rust） | 验签、清单解析、缓存、下载调度、做种。通过 `nodestone_engine` 对接 libtorrent。 |
| C 接口 | `nodestone.h` | 头文件在 `include/nodestone/`，`nodestone_abi_version()` 当前返回 0。 |
| 动态库 | `nodestone.dll` / `libnodestone.so.0` / `libnodestone.0.dylib` | 发布件按平台提供，见[构建指南](/docs/sdk/internals/building)。 |
| Java 绑定 | `io.nodestone.sdk` | `NodestoneClient`、`Nodestone`、`Provider.minecraft()` 与 modloader 预设，JDK 17 以上（CI 使用 17）。 |
| .NET 绑定 | `Nodestone` 命名空间 | `NodestoneClient`、`NodestoneSdk`，netstandard2.0。 |

支持的平台：Linux x64 / arm64、Windows x64 / arm64、macOS x64 / arm64。

## 原版与 modloader

一个 `Client` 可以同时服务四个官方命名空间：`minecraft`（原版）、`modloader_fabric`、`modloader_forge`、`modloader_neoforge`。每个命名空间一份清单，对应一个 Provider：

- Rust：`Config::minecraft` 只注册原版；`Config::official` 一次注册四个；只想接某个加载器时用 `Provider::modloader_fabric()`、`Provider::modloader_forge()`、`Provider::modloader_neoforge()` 自行组装。
- Java / .NET：`Provider.minecraft()`、`Provider.modloaderFabric()`、`Provider.modloaderForge()`、`Provider.modloaderNeoforge()`（.NET 首字母大写），可把多个 Provider 一起传给创建方法。
- C ABI：`providers` 数组里每个命名空间写一项，`urls` 与 `keys` 用同一组官方值。

`list_torrents` 返回的每条 `TorrentListing` 带 `namespace` 字段；`get_file`、`download_files` 等按 NSFID 或 URL 解析的操作不需要关心命名空间。种子命名与打包范围见 [Compass 的命名空间文档](/docs/compass/namespaces)。

## 接入流程

1. 先跑通[五分钟快速开始](/docs/sdk/quickstart)：Rust、Java、.NET、C ABI 四种最小示例。
2. 再读[启动器接入指南](/docs/sdk/integration)：配置、调用顺序、进度与取消、打包、上传责任边界和上线自查清单。
3. 按你用的语言看 [Java 绑定](/docs/sdk/java) 或 [.NET 绑定](/docs/sdk/dotnet) 说明；直接用 C 接口的话看 [C ABI 0 参考](/docs/sdk/c-api)。
4. 需要“给一个文件地址，拿回这个文件”的用法，看[客户端接入指南](/docs/sdk/client-guide)。它会讲 `get_file`、`get_torrent_for_url` 和下载目录的对应关系。
5. 想让启动器控制下载期间上传、做种、限速与每日配额，看[做种与上传控制指南](/docs/sdk/seeding)。

## 接口约定

- 所有字符串由 SDK 分配，用完调 `nodestone_string_free`。
- 操作名是一个 JSON 字符串，参数是一个 JSON 字符串，返回也是 JSON。
- 返回的 JSON 里 `ok` 为 `false` 时，`code` 是[错误码](/docs/sdk/c-api#错误处理)，`message` 是可读说明。

## 其他文档

[架构](/docs/sdk/architecture)讲核心的内部结构；“设计文档”下是各子系统的设计记录；“SDK 内部”下是构建、测试、发布流程和路线图。

## 许可

Apache-2.0。
