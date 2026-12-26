---
title: 协议规范
sidebar_position: 2
description: NodeStone Compass Protocol v0.12.0 的实现规格。
---

# 协议规范

本文件是 NodeStone Compass Protocol v0.12.0 的实现规格，面向自行实现客户端、服务端或打包器的开发者。接入现成 SDK 请看 [启动器接入](/docs/sdk/integration)。

## 1 约定与术语

- 关键词按 RFC 2119 理解。
- **NSCL**：签名清单 `latest.json`，`filetype` 为 `"nscl/v0.12"`。
- **NSCI**：`NSFID → Target Hash` 映射表，入口映射放在 `assets.direct_file` 指向的入口索引文档 `raw_kv` 中。
- **NSFID**：`url:<Base64(NCP-URL 规范化后的 URL)>`，或 `sha256:<64 位小写十六进制整文件 SHA-256>`（仅用于 `latest.nsci` 指针）。
- **Provider**：提供一个或多个命名空间清单的服务，`urls` 为根地址。
- **Target Hash**：指向 `assets.torrents` 的 64 位小写十六进制 InfoHash v2，或 `assets.direct_file` 的整文件 SHA-256。

## 2 来源发现与清单验签

1. 向 `<provider-root>/v012/<namespace>/latest.json` 发起请求。
2. 仅从响应中读取顶层 `revision`（非负整数、最短十进制 JSON 表示，无小数点、指数、引号或负号）。
3. 请求同路径下的 `latest.json.<revision>.minisig`。
4. 用预配置的 Base64 minisign 公钥校验签名，算法为 minisign **ED** 模式（Ed25519 签名 BLAKE2b-512 预哈希，legacy `Ed` 默认拒绝）；同时校验 `global_sig`、keynum，并核对 `trusted comment` 包含 `<provider.namespace>`。验签通过前不得信任清单其它字段；签名缺失或失败即换下一个源，不得降级为无签名解析。
5. 校验 `filetype == "nscl/v0.12"`、`namespace == <provider.namespace>`、`revision >= 本地 revision`。小于本地修订号的来源视为回退并拒绝。

## 3 NSCL 清单

顶层字段：

| 字段 | 说明 |
| --- | --- |
| `filetype` | 固定 `"nscl/v0.12"` |
| `namespace` | 命名空间，非空，须与预配置一致 |
| `revision` | 非负整数，最短十进制表示 |
| `generatedBy`、`generateDate` | 生成信息与时间，必填字符串 |
| `nsci` | `sha256:<Hex>`，指向 `assets.direct_file` 中同摘要的入口索引文档 |
| `assets.torrents` | InfoHash v2 → `delivery`，`delivery` 可为 `integrated` / `url` / `magnetic` |
| `assets.direct_file` | 整文件 SHA-256 → `delivery`，可为 `integrated` / `url`；可选 `size` |
| `web_seed_mirrors` | 可选，镜像挂载表，按主机与 `subpath` 最长前缀匹配 |

同一哈希不得同时出现在 `assets.torrents` 与 `assets.direct_file`，否则清单无效。`integrated.payload` 的载荷类型由所在容器推导，不按调用方猜测。

### 3.1 签名与 URL 变量

`delivery.url` 支持 `${PROVIDER_URL}`、`${MANIFEST_URL}`、`${NAMESPACE}`、`${REVISION}` 与 `$$`；单遍替换不递归，`$$` 优先匹配为字面 `$`，展开结果仍含 `${` 即该 URL 无效。`${PROVIDER_URL}` 与 `${MANIFEST_URL}` 按预配置的原始根地址计算，不取重定向后的 URL。

### 3.2 镜像挂载表（NCP-Mirror）

`web_seed_mirrors` 按主机（`<host>` 或 `<host:port>`）建键，每个键是一组挂载项：

```json
{
  "libraries.minecraft.net": [
    {"from": "/", "to": ["https://bmclapi2.bangbang93.com/mirrors"], "note": "全站镜像"}
  ]
}
```

对文件的 `subpath` 取最长 `from` 前缀匹配的唯一挂载项，对其 `to` 中每个基地址展开变量并校验；同一文件得到的合法镜像 URL 去重后作为附加 WebSeed，官方源始终保留。顶层非对象按缺省处理；某 host 值非数组（含 `null`）为该 host 列表无效且不回退 legacy；`note` 类型不符归入列表无效；`from` 以 `/` 开头、含空段或 `.`/`..` 段视为永不匹配。`info["ns-mirrors"]` 字符串前缀形态仅作 legacy 回退，打包端不写。

## 4 NSCI 索引与 NSFID 算法

入口索引文档的 `raw_kv` 仅收录入口映射，键为 `url:<Base64>`，值为 64 位小写十六进制 Target Hash；`sha256:<Hex>` 仅作 `latest.nsci` 指针。

NCP-URL 规范化严格于 RFC 3986 §6.2.2：去掉首尾空白；协议与主机转小写；删除 http `:80` 与 https `:443`，保留非默认端口；移除点段；按 NCP-URL 编码器逐段编码（保留 `A-Za-z0-9 - _ . ~ ! * ( )`，其余大写 `%HH`）；拒绝带 Query/Fragment、`%2F`、非法 UTF-8 或不可打印字符的 URL。规范化后的 UTF-8 字节按 RFC 4648 标准 Base64 编码（保留 `=` 填充、不换行）得到 `url:<Base64>`。

展开种子时，从 `info["file tree"]` 的路径段 `[host[:port], seg_1, seg_2, ...]` 还原官方 URL：`schemes = info["ns-schemes"] or ["https://"]`，对后续段逐段按 NCP-URL 编码后拼接；只取 `schemes[0]` 生成一条 NSFID，其余项仅用于官方源 WebSeed。不得预编码路径段，否则 BT 引擎的 `escape_path` 会把 `%` 二次转义。

## 5 种子与文件树

- BT v2（BEP-52）种子，InfoHash v2 为 `info` 字典的 SHA-256（64 位小写十六进制）。
- `info["file tree"]` 第一级是官方源主机名（小写 DNS 名或 IPv4 点分十进制；含非默认端口写作 `host:port`；IPv6 不可作为第一级），后续各级为百分号解码后的原始 UTF-8 路径段，不出现空路径段。
- `info["name"]` 为大版本包标识符；NCP 客户端构造 WebSeed 时跳过 `info["name"]`，直接用 `<scheme>://<host[:port]>/<encoded_path>`。普通 BT 客户端的标准 BEP-19 拼接为 `<url-list><info.name>/<rel_path>`，对应发布环节可选注入的 307 网关，仅作备用兼容，NCP 客户端不得依赖。
- `piece length` 为 2 的幂且不小于 16 KiB，推荐 `65536`；字节级可复现产出见 `ncp-pack-policy/1`。
- 顶层 `url-list` 由发布环节注入，不参与确定性打包比对；镜像 URL 与官方源 URL 一并去重。

## 6 客户端接口

- `nsGetTorrent(latest, target_hash)`：命中 `assets.torrents` 时返回 `.torrent` 元数据并展开 `file tree`；命中 `assets.direct_file` 时取回并校验直出文件。种子交付只解析元数据，直链交付会实际取得文件。
- `nsGetFile(aNSFID, target_path)`：输入为 URL 时先做 NCP-URL 规范化为 `url:<Base64>`；查本地 NSCI 缓存，未命中则刷新清单后重查；按 Target Hash 调 `nsGetTorrent`，种子路径交由 BT 引擎通过 P2P 与 WebSeed 下载对应 `rel_path`。
- `nsGetFilesBatch`：对一组 NSFID 批量调度，逐项返回结果。

缓存淘汰：每次拉取新 `latest.json` 后，删除本地缓存中不在 `assets.torrents ∪ assets.direct_file` 的旧 Hash 记录；磁盘旧 `.torrent` 可异步清理。本地缓存推荐 SQLite（WAL + `busy_timeout`）。

## 7 安全与验证

- 清单必须验签，公钥钉在客户端内，不提供任意公钥替换入口；签名失败不得降级。
- 直出文件校验整文件 SHA-256；种子校验 InfoHash v2；BT 分块校验由 BT v2 Merkle 树完成；下载文件按清单声明的哈希逐项比对。
- DNS TXT 与其它来源发现结果在验签前均不可信；WebSeed 走 HTTP 或 HTTPS 均可，因为内容按哈希校验。

协议规范原文见 [Compass 仓库](https://github.com/NodeStoneDev/Compass/blob/main/docs/PROTOCOL_SPECIFICATION.md)。
