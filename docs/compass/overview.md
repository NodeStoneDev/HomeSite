---
title: 协议总览
sidebar_position: 1
description: NodeStone Compass Protocol v0.12.0 的组件、工作流程与预配置。
---

# 协议总览

NodeStone Compass Protocol（NCP）v0.12.0 规定一件事：给定一个 Minecraft 文件，去哪里拿、怎么确认拿到的没被改过。

## 三个组件

- **NSCL**：签名清单 `latest.json`，`filetype` 为 `"nscl/v0.12"`。按命名空间发布，包含 `nsci` 指针、种子表 `assets.torrents`、直出表 `assets.direct_file` 和镜像挂载表 `web_seed_mirrors`。
- **NSCI**：`NSFID → Target Hash` 映射表，由 `latest.nsci` 指向，放在 `assets.direct_file` 中。
- **BT v2 种子**：同一大版本（或热门 ModLoader 组合）的文件树，第一级为官方源主机名，其余为原始 UTF-8 路径段；官方源与镜像作为 WebSeed。

## 一次下载的线路

```text
启动器传入文件 URL
  → 按 NCP-URL 规范算出 NSFID（url:<Base64>）
  → 拉取 /v012/<namespace>/latest.json 与 latest.json.<revision>.minisig
  → 用预配置公钥验签，校验 filetype = "nscl/v0.12"、namespace 与 revision
  → 在 NSCI 中查 Target Hash
  → 命中 assets.direct_file：取内嵌或直链文件，核对整文件 SHA-256
  → 命中 assets.torrents：取 BT v2 种子，按 rel_path 从 WebSeed 与 BT 节点并发下载
  → 逐文件校验后落盘；可选加入做种
```

## 来源发现与预配置

客户端至少预配置三样东西：minisign 公钥、命名空间、Provider 根地址列表（如 `https://compass.nodest.one`）。根地址只写协议、主机与可选路径前缀，客户端自己追加 `/v012/<namespace>/latest.json`。

Provider 也可以通过 DNS TXT 记录发现：`_nodestone.<domain>` 下可放 `v=nscl/0.12` 与 `u=<provider-url>`。发现结果在验签前都不可信；签名失败时换下一个源，不降级为无签名解析。

## 命名空间

- `minecraft`：原版全量种子，按大版本打包
- `modloader_fabric` / `modloader_forge` / `modloader_neoforge`：按 `<loader>-<mc>-<ver>` 只打包热门组合，长尾走普通 HTTP

详见[协议规范](/docs/compass/protocol)、[客户端推荐实现](/docs/compass/client)与[服务端推荐实现](/docs/compass/server)。
