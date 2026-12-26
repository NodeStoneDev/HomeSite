---
title: SDK 接入指南
sidebar_position: 1
description: 用 NodeStone SDK 0.5.0 给启动器接入下载、校验与做种。
---

# SDK 接入指南

NodeStone SDK 0.5.0 给启动器提供清单解析、缓存、索引查询和文件下载。它按 Compass v0.12.0 工作，不需要你自己实现 BT 协议或 minisign 验签。

## 先选接入方式

| 方式 | 适用 | 入口 |
| --- | --- | --- |
| C ABI 0 动态库 | C、C++、Go、Python 等能加载动态库的语言 | `nodestone.h` |
| Java JNI | Java / Kotlin 启动器 | `NodestoneClient` |
| .NET 绑定 | C# 启动器 | `Nodestone.Sdk` |
| Rust crate | Rust 启动器 | `nodestone-core` |

跨语言的数据统一用 UTF-8 JSON。公开头文件只暴露不透明句柄、返回码、回调和字符串，不暴露 Rust 内存布局。

## 1. 准备配置

客户端至少要拿到三项配置：Provider 源地址、本地目录、验签公钥。

- **Provider 源地址**：填写根地址，例如 `https://compass.nodest.one`。客户端会自己追加 `/v012/<namespace>/latest.json`；不要把完整清单路径写进配置。
- **验签公钥**：把官方 minisign 公钥写死在客户端里。不要用服务器下发的公钥替换它，否则签名校验形同虚设。
- **本地目录**：默认使用 `.nodestone/cache` 和 `.nodestone/downloads`，可以按启动器的数据目录调整。

C ABI 的配置示例：

```json
{
  "provider_urls": ["https://compass.nodest.one"],
  "cache_dir": "/path/to/app/.nodestone/cache",
  "download_dir": "/path/to/app/.nodestone/downloads",
  "minisign_pubkey": "untrusted comment: nodestone compass\nRWQ...",
  "concurrency": 4
}
```

## 2. 打开客户端并拉取清单

```c
#include <nodestone.h>

char *error_json = NULL;
NodestoneClient *client = NULL;
int rc = nodestone_client_open(config_json, &error_json, &client);
```

打开成功后，按命名空间同步清单：

```json
{"op": "sync_latest", "namespace": "minecraft"}
```

客户端会读取 `latest.json`，先核对顶层 `revision` 对应的 `latest.json.<revision>.minisig` 签名，验签通过后才使用清单里的其它字段。签名无效时丢弃这份清单，不覆盖本地缓存。

## 3. 按路径下载文件

启动器把 Minecraft 文件 URL 传给 SDK，SDK 做规范化并算出 NSFID，在 `latest.nsci` 里查到目标哈希，再按哈希取文件：

```json
{
  "op": "download_files",
  "paths": [
    "https://piston-meta.mojang.com/mc/game/version_manifest_v2.json",
    "https://piston-meta.mojang.com/v1/packages/.../1.21.4.json"
  ]
}
```

注册进度回调和日志回调，就能把下载进度接到启动器界面上；传入取消句柄，用户点取消时会中断下载。每个文件落盘前都要核对 SHA-256，校验不过就换源重下。

## 4. 处理四种常见失败

| 情况 | 处理 |
| --- | --- |
| URL 不在 `nsci_cache` 中 | 重新拉取 `latest.json` 与 `latest.nsci`，再查一次 |
| 索引里找不到目标 `torrenthash` | 重新加载对应的 `.torrent` 文件 |
| WebSeed 返回 404 | 停止该 WebSeed，改用 BT 节点下载 |
| 文件哈希不匹配 | 停止当前 WebSeed，通过 BT 重新下载该分块 |

节点不足或镜像不可用时，回退官方源；回退路径同样按哈希验收。

## 5. 命名空间与 ModLoader

一份 `latest.json` 只服务一个命名空间，路径为 `<provider-root>/v012/<namespace>/latest.json`：

- `minecraft`：原版文件，按大版本打包全量种子
- `modloader_fabric` / `modloader_forge` / `modloader_neoforge`：按 `<loader>-<mc>-<ver>` 只打包热门组合；长尾版本不进清单，由启动器按上游元数据走普通 HTTP，完整性校验归应用层

一个客户端可以注册多个 Provider，多个命名空间共用同一个客户端实例。

## 6. 做种与限速

SDK 支持加入做种和设置上传限速。是否默认开启上传由启动器作者决定；在客户端上传官方文件与 Mojang EULA 条款存在冲突，接入前请自行评估。

## 相关文档

- [总体架构](/docs/architecture)
- [Compass 协议规范](/docs/compass/protocol)
- [客户端推荐实现](/docs/compass/client)
- [NodeStone SDK 仓库](https://github.com/NodeStoneDev/NodeStoneSDK)
