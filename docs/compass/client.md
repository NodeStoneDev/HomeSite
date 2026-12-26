---
title: 客户端推荐实现
sidebar_position: 3
description: NCP v0.12.0 客户端的清单刷新、镜像 WebSeed 拼接、缓存清理与自愈流程。
---

# 客户端推荐实现

本文面向自己实现 NCP v0.12.0 客户端的开发者。用现成 SDK 接入请看[SDK 接入指南](/docs/sdk/integration)；规格以[协议规范](/docs/compass/protocol)为准。

## 1. 清单刷新与验签

1. 从配置或 DNS TXT 记录拿到 Provider 根地址，拼出 `/v012/<namespace>/latest.json`。
2. 只读未经验证的顶层 `revision`，拉取 `latest.json.<revision>.minisig`。
3. 用预配置公钥验签；验签通过后再校验 `filetype == "nscl/v0.12"`、`namespace` 与 `revision >= 本地 revision`。小于本地修订号的来源视为回退并拒绝。
4. 读取顶层 `web_seed_mirrors`，按 `subpath` 最长 `from` 前缀匹配并展开 `to` 中的 `${VAR}`；仅在该 host 键缺失时回退 `info["ns-mirrors"]` 字符串前缀。

## 2. WebSeed 引擎适配

展开种子时，从 `info["file tree"]` 的路径段 `[host[:port], seg_1, seg_2, ...]` 还原官方 URL：`schemes = info["ns-schemes"] or ["https://"]`，对后续段逐段按 NCP-URL 编码后拼接；只取 `schemes[0]` 生成一条 NSFID，其余项仅用于官方源 WebSeed。不得预编码路径段，否则 BT 引擎的 `escape_path` 会把 `%` 二次转义成 `%25`。

在 BT 引擎的 WebSeed URL 构造处跳过 `info["name"]`，按首层 `<host[:port]>` 拼出官方源 URL；再把 `web_seed_mirrors` 展开得到的镜像 URL 作为附加 WebSeed，官方源始终保留。

若无法修改 BT 引擎，可在回环地址启动轻量 307 代理并注入顶层 `url-list`，但会增加本地进程与端口成本，只能作为备用路径。

## 3. 自愈顺序

| 现象 | 处理 |
| --- | --- |
| URL 不在 `nsci_cache` 中 | 重新拉取 `latest.json` 与 `latest.nsci`，再查一次 |
| 索引里找不到目标 `torrenthash` | 重新加载对应的 `.torrent` 文件 |
| WebSeed 返回 404 | 停止该 WebSeed，改用 BT 节点下载 |
| 文件哈希不匹配 | 停止当前 WebSeed，通过 BT 重新下载该分块 |

## 4. 本地缓存

用 SQLite 保存清单状态、种子状态和 `NSFID → (torrenthash, rel_path, orig_url)` 映射（WAL + `busy_timeout`）。每次拉取 `latest.json` 后，删除 `nsci_cache` 与 `torrents_state` 中不在 `latest.assets.torrents` 里的 `torrenthash` 记录，磁盘上的旧 `.torrent` 异步清理。Upsert 只更新 `torrenthash`，保留已记录的 `rel_path` 与 `orig_url`，展开与 `is_expanded = 1` 在同一事务内提交。

## 5. 下载与回退

SDK 按 `NSFID` 找到目标 `torrenthash` 后，从 `assets.direct_file` 取内嵌载荷，或从 `assets.torrents` 取 BT v2 种子，展开文件树后按 `rel_path` 下载。WebSeed 与 BT 节点并发；每个文件落盘前核对 SHA-256，校验不过换源重下。节点不足或镜像不可用时回退官方源。

是否加入做种与上传限速由启动器决定。上传官方文件与 Mojang EULA 存在冲突，接入前请自行评估。
