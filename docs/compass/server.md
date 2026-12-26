---
title: 服务端推荐实现
sidebar_position: 4
description: NCP v0.12.0 的资源分类、Packer 打包规范、URL 规范化、NSFID 生成与 NSCL 构建发布流程。
---

# 服务端推荐实现

本文面向自行实现 NCP v0.12.0 服务端与 Packer 的开发者。规格以[协议规范](/docs/compass/protocol)为准；部署现成源可按[自建镜像源](/docs/guides/self-hosted-mirror)操作。

## 1. 资源分类与打包策略

`minecraft` 命名空间把资源分成两类：

- **`assets.direct_file` 内嵌直出**：URL 固定、内容随版本发布高频更新、且不需要展开下游子文件映射的顶层入口文件（如 `version_manifest_v2.json`）。以整文件 SHA-256 为 Key，`delivery.integrated` 装 Base64 文件本体，不生成 `.torrent`。
  - 需要通过 `info["file tree"]` 展开子文件映射的入口文件（如 `<version>.json`、`<asset_index>.json`）不能放进这里，必须打进对应的大版本 BT v2 种子。
- **大版本全量种子**（`minecraft-<major>-full`）：同一大版本下的所有小版本共享 `<version>.json`、`<asset_index>.json`、`client.jar`、全部 `libraries` 与 `assets/objects`，打成一个 BT v2 种子来提高 P2P 共享率。
  - 历史大版本（如 `1.20-full`）种子固定；仍在更新的大版本（如 `1.21-full`）可变：新小版本发布后重打种子，在新 `latest.json` 里把该大版本所有入口指向新 InfoHash，并从 `assets.torrents` 移除旧 Hash。客户端拉取新清单时会自动清掉本地缓存中的旧 Hash。

## 2. BT v2 种子打包规范（Packer）

1. **BEP-52 基础格式**：
   - `info["meta version"] = 2`；Bencode 字典 Key 按原始字节序排序，整数无前导零。
   - `info["name"]` 为大版本包标识符（如 `minecraft-1.21-full`），不含 `/`。
   - `info["piece length"]` 为 2 的幂且不小于 `16384`；推荐 `65536`，不强制。
   - 顶层必须含 `piece layers` 字典（无分块时写空字典）。
   - `infohash` 为 Bencode 后 `info` 字典的 SHA-256（64 位小写十六进制）。
2. **`info["file tree"]` 目录结构**：
   - 第一级目录固定为官方源经 NCP-URL 规范化后的主机名（小写 DNS 名或 IPv4，非默认端口写作 `host:port`）；IPv6 字面量不能作为第一级主机名。
   - 后续各级为百分号解码后的原始 UTF-8 路径段；不得把完整 URL 或预编码字符串写进去，否则 WebSeed 请求会二次转义 `%`。
   - 例如 `https://libraries.minecraft.net/com/mojang/logging/1.1.1/logging-1.1.1.jar` 对应 `libraries.minecraft.net` → `com` → `mojang` → `logging` → `1.1.1` → `logging-1.1.1.jar`。
3. **WebSeed 与镜像**：
   - `info["ns-schemes"]` 写官方源协议头列表（如 `["https://"]`）。
   - 镜像表写在 NSCL 顶层 `web_seed_mirrors`，按 `file tree` 第一级建键，挂载项含可选 `from`、必填 `to` 数组与可选 `note`；按 `subpath` 最长 `from` 前缀匹配。种子内不写 `ns-mirrors`，镜像表不参与 InfoHash。实测可用的镜像配置见[推荐镜像源](https://github.com/NodeStoneDev/Compass/blob/main/docs/mirrors/RECOMMENDED_MIRRORS.md)。
   - 顶层 `url-list` 可选、且仅由发布环节注入：若部署了把 `/<info.name>/<host[:port]>/<subpath>` 307 重定向到官方源的无状态 WebSeed 端点，可让未打 NCP 补丁的普通 BT 客户端直接从官方源下载；NCP 客户端不依赖它，打包器不写该字段。
4. **Tracker 与 Seeder**：种子顶层写 `announce` / `announce-list`；完整 `.torrent` 发布到 CDN，并在 `delivery.url` 给直链；发布前确保 Seeder 已挂载完整种子（含 `piece layers`）并在线。

## 3. URL 规范化与 NSFID 生成

1. 先写 `info["file tree"]`，再从文件树重建 URL，不要直接规范化上游原始 URL——上游预编码的 `%2C`、`%2B` 会让服务端和客户端算出不同的键。
2. 对每个文件取路径段 `[host, seg_1, seg_2, ...]`：第一级 `host` 不编码，其余各级按 NCP-URL 规则逐段编码（保留 `A-Za-z0-9 - _ . ~ ! * ( )`，其余大写 `%HH`），段间用 `/` 连接，再拼上 `ns-schemes[0]` 得到 `orig_url`。编码器必须与客户端逐字节一致，不要调用 `libtorrent` 的 `escape_path`（它输出小写 `%hh`）。
3. `orig_url` 按 RFC 4648 标准 Base64 编码（保留 `=` 填充，不换行），加 `url:` 前缀即 `NSFID`。
4. 带 Query/Fragment、IPv6、`%2F` 等无法表示为 `url:` NSFID 的资源，由打包方选择种子或 `assets.direct_file` 直出。

```python
import base64
from urllib.parse import quote

def nsfid_from_file_tree(info: dict, segments: list[str]) -> tuple[str, str]:
    """segments = [host, seg_1, seg_2, ...]，取自 info["file tree"] 的原始路径段。"""
    host = segments[0].strip().lower()
    encoded_path = "/".join(quote(seg, safe="-._~!*()") for seg in segments[1:])
    schemes = info.get("ns-schemes") or ["https://"]
    if isinstance(schemes, str):
        schemes = [schemes]
    raw_scheme = schemes[0].strip().lower().rstrip(":/")
    scheme = f"{raw_scheme}://" if raw_scheme in ("http", "https") else "https://"
    orig_url = f"{scheme}{host}/{encoded_path}"
    b64 = base64.b64encode(orig_url.encode("utf-8")).decode("ascii")
    return f"url:{b64}", orig_url
```

打包后用客户端同款流程重算全部 NSFID，与 `raw_kv` 的键逐一比对；测试集应覆盖 `! * ( )`、`+`、空格与非 ASCII 路径。

## 4. NSCL 构建与发布

1. 组装 `assets`：
   - `assets.direct_file`：为 `version_manifest_v2.json` 写整文件 SHA-256 → `delivery.integrated`（Base64 本体，不带 `type`）。
   - `assets.torrents`：为当前有效的大版本种子写 `delivery.url`（`.torrent` 直链）与 `delivery.magnetic`（至少一个 `&tr=` Tracker，格式 `magnet:?xt=urn:btmh:1220<infohash>&dn=<url-encoded-name>&tr=<url-encoded-tracker>`）；支持 `${PROVIDER_URL}`、`${MANIFEST_URL}`、`${NAMESPACE}`、`${REVISION}` 变量展开。移除已被替代的旧 Hash。
2. 组装入口索引文档与 `nsci` 指针：生成 `{ "raw_kv": { "NSFID": "Hash", ... } }`，收录顶层清单、各 `<version>.json` 与 `<asset_index>.json` 的映射；紧凑序列化后算整文件 SHA-256，把索引文档放进 `assets.direct_file`，顶层 `nsci` 设为 `sha256:<该 SHA-256>`。计入内嵌载荷后，`latest.json` 体积预算约 500 KB。
3. 递增元数据：`filetype = "nscl/v0.12"`，`namespace` 为当前命名空间，`revision` 为非负整数最短十进制表示且严格单调递增，填写 `generatedBy` 与 ISO 8601 UTC 的 `generateDate`。
4. 签名与发布：用服务端私钥做 minisign **ED 模式**签名（`minisign -S -H`，Ed25519 签 BLAKE2b-512 预哈希；legacy `Ed` 模式客户端默认拒绝），生成 `latest.json.<revision>.minisig`；`trusted comment` 必须包含 `<namespace>`，推荐 `namespace:<ns> revision:<revision> date:<generateDate>`。先上传 `.torrent` 并确认 Seeder 在线，再把签名文件与 `latest.json` 发到 `/v012/<namespace>/`。

## 5. 确定性打包

策略标识 `ncp-pack-policy/1`：同一份上游输入与同一份策略配置下，任意实现、任意时间、任意机器产出的 `.torrent` 字节完全相同，InfoHash 也相同。要点：Bencode 字典按原始字节排序、整数无前导零、`piece length` 由策略参数给出（推荐 65536）、禁止 `creation date` 等自由字段、打包器不写顶层 `url-list`。打包器需提供 `--print-infohash` 与 `--verify`，跨实现用同一 fixture 与策略参数比对 InfoHash 与 `.torrent` SHA-256。规范全文见[确定性打包](https://github.com/NodeStoneDev/Compass/blob/main/docs/DETERMINISTIC_PACKAGING.md)。

## 6. ModLoader 命名空间

`minecraft` 之外还有 `modloader_fabric`、`modloader_forge`、`modloader_neoforge`。一份 `latest.json` 只服务一个命名空间，每个命名空间一个 Provider，共用一个 Client。ModLoader 按单版本粒度打包为 `fabric-<mc>-<loader>`、`forge-<mc>-<ver>`、`neoforge-<mc>-<ver>`，只做热门组合，种子之间不去重，长尾不做种子。详见[命名空间](https://github.com/NodeStoneDev/Compass/blob/main/docs/NAMESPACES.md)。
