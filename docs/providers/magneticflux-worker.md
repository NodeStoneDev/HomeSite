---
title: MagneticFlux Worker
sidebar_position: 0
synced_from: https://github.com/NodeStoneDev/MagneticFluxWorker/blob/main/README.md
synced_commit: 9a94b4a
synced_date: 2026-12-24
---

> 这篇文章同步自 [NodeStoneDev/MagneticFluxWorker](https://github.com/NodeStoneDev/MagneticFluxWorker) 仓库的 [`README.md`](https://github.com/NodeStoneDev/MagneticFluxWorker/blob/main/README.md)（0.1.0，提交 `9a94b4a`）。站内只调整了链接，内容以仓库文件为准。

Cloudflare Worker 控制面，负责 MagneticFlux（NSCL）发布流程中的**修订协调、租约互斥、最小签名（Minisign）、最终指针发布与 provider 自举配置**。

核心职责：

- 机器（provider）通过 Bearer token 认证；
- `acquire` 原子地分配修订号并授予租约，`heartbeat` / `release` 维护租约；
- `sign` 对 provider 提交的精确 NSCL 字节签名，返回 4 行 `.minisig`（不重排、不重新序列化 JSON）；
- `complete` 校验提交的 manifests 与签名，然后由 **Worker 自己** 把最终指针对象（`latest.json` 与对应的 `.minisig`）写入 R2，并在同一个 D1 batch 中推进 `published_revision`、清除发布占用（publish claim）并删除租约。
- `GET /v1/provider/bootstrap` 用机器 Bearer token 返回该 provider 的生效配置与解密后的 S3 凭据，provider 不再需要本地保存配置文件或 S3 密钥。

不可变对象（`.torrent`、`assets/nsci/*`、`assets/files/*` 等）由 provider 直接上传到 R2，**不经过本 Worker**；Worker 只写最终指针对象，也从不读取 R2 对象。

## 目录结构

```textwrangler.toml               Worker 名称、路由、D1/R2 绑定、varsmigrations/0001_init.sql    初始 D1 结构（machines / revisions / leases / signature_log）migrations/0002_provider_bootstrap.sql  机器配置列（config_json / config_version）与 bucket_credentials 表src/index.ts                路由、认证、配置解析与错误封装src/auth.ts                 Bearer 认证、SHA-256 token 哈希、revisions 读取src/config.ts               env 变量解析（含 R2_BINDINGS 校验）src/credentials.ts          S3 凭据 AES-256-GCM 加解密（WebCrypto）src/provider_bootstrap.ts   provider 生效配置构建（派生覆盖）与 stateVersionsrc/minisign.ts             Minisign 密钥解析、签名、验签（tweetnacl + blakejs）src/nscl.ts                 NSCL JSON 解析与字段/时钟校验src/publish.ts              publish claim 辅助、最终指针 key 规则src/time.ts                 严格 RFC3339 解析、ISO 时间格式化src/base64.ts / hex.ts      严格 base64、字节/UTF-8 工具src/http.ts / errors.ts     请求体校验、响应与错误信封src/handlers/               status / locks(acquire, heartbeat, release) / sign / complete / provider_bootstrapsrc/types.ts                D1 / R2 绑定与数据行的最小结构化类型scripts/machine.mjs         机器管理 CLI：create / list / revoke / set-force / reset-claimscripts/config.mjs          机器 provider 配置管理 CLI：set / showscripts/credentials.mjs     机器 bucket S3 凭据管理 CLI：set / list / deletescripts/bootstrap.mjs       从线上 compass 清单引导 revisions 水位（只增不减）scripts/d1.mjs              各脚本共用的 wrangler d1 execute 包装与输出解析test/                       vitest 测试（node:sqlite 作为 D1 的本地替身）```
## 环境要求

- Node.js 22.5+（测试使用内置的 `node:sqlite`；开发时使用 26.x 验证）。
- 本地开发依赖通过 `npm install` 安装；`wrangler` 作为 devDependency 安装。
- 部署需要已登录且有权限的 Cloudflare 账号（`wrangler login` 或 `CLOUDFLARE_API_TOKEN`）。

## 本地开发与测试

```bashnpm installnpm test              # vitest runnpm run typecheck     # tsc --noEmit```
测试完全在本地运行：D1 由 `test/helpers/d1.ts` 中的 `node:sqlite` 替身提供（按真实迁移建表），R2 由 `test/helpers/env.ts` 中的 `FakeR2` 替身提供，时间由 Vitest fake timers 控制，不访问网络。

## 首次部署与初始化

以下命令在仓库根目录执行。`wrangler` 通过 `npx wrangler ...` 或 npm scripts 调用。

### 1. 创建 D1 数据库并替换占位 ID

```bashnpx wrangler d1 create magneticflux-control```
把输出中的 `database_id` 填入 `wrangler.toml` 的 `[[d1_databases]]`（仓库中的值是占位符 `REPLACE_WITH_D1_DATABASE_ID`）。

### 2. 创建 R2 桶并配置绑定

```bashnpx wrangler r2 bucket create ncs```
`wrangler.toml` 中：

```toml[[r2_buckets]]binding = "MANIFESTS"bucket_name = "ncs"```
`R2_BINDINGS` 把**机器记录中的 bucket 名**映射到 Worker 环境里的 R2 binding（以及可选 key 前缀）：

```toml[vars]R2_BINDINGS = '{"asxz-r2":{"binding":"MANIFESTS","prefix":""}}'```
说明与示例：

- key 必须匹配 bucket 名规则 `^[a-z0-9][a-z0-9-]{0,62}$`，并应与 `machines.buckets`（JSON 数组）中的条目一致；
- `binding` 是 Worker 环境中的 R2 绑定名（如 `MANIFESTS`、`MANIFESTS_BACKUP`）；
- `prefix` 可选，首尾 `/` 会被去掉（规范化后也可包含多级，如 `flux` 或 `ncp/mirror`）；不能包含空段、`.`、`..` 或控制字符；
- 未配置 `R2_BINDINGS` 的 bucket 或环境中不存在的 binding，会在 `complete` 时返回 `500 r2_binding_missing`；
- 多桶示例：

  ```toml  [[r2_buckets]]  binding = "MANIFESTS"  bucket_name = "ncs"  [[r2_buckets]]  binding = "MANIFESTS_BACKUP"  bucket_name = "ncs-backup"  [vars]  R2_BINDINGS = '{"asxz-r2":{"binding":"MANIFESTS","prefix":""},"backup-r2":{"binding":"MANIFESTS_BACKUP","prefix":"flux"}}'  ```
### 3. 配置 Minisign 密钥

公钥写入 `wrangler.toml` 的 `[vars] MINISIGN_PUBLIC_KEY`（当前为生产公钥 `RWSDsxUzF3dwx5sVM6sxlIE1S2HzTJtaOtEOSKQiX6ArWc7u3hcDcaTk`）。

私钥作为 **Worker secret** 上传，不要写入仓库或 D1：

```bashnpx wrangler secret put MINISIGN_PRIVATE_KEY```
粘贴的内容为 158 字节未加密 Minisign 私钥的 base64（即 `minisign.key` 文件中的那一行 base64；也可以粘贴整个单行 payload 文件）。格式：

- 158 字节 = `"Ed"` + kdf 算法（必须为 `\0\0`，即未加密）+ `"B2"` + kdf 参数（全 0）+ 8 字节 keynum + 64 字节 Ed25519 密钥（seed‖public key）+ 32 字节校验和；
- 校验和 = BLAKE2b-256(`"Ed"` ‖ keynum ‖ 64 字节密钥)；
- 内嵌公钥必须与 seed 派生出的公钥一致，且必须与 `MINISIGN_PUBLIC_KEY` 完全一致；
- **不支持带口令加密的私钥**（kdf 非空会被拒绝）。

### 4. 应用数据库迁移

```bashnpm run db:migrate:local    # wrangler d1 migrations apply magneticflux-control --localnpm run db:migrate:remote   # wrangler d1 migrations apply magneticflux-control --remote```
首次远程部署前必须执行 `--remote` 迁移；`--local` 用于本地 `wrangler dev` 的本地 D1。

### 5. 引导 revisions 水位（bootstrap）

新数据库的 `revisions` 表为空，`acquire` 会返回 `409 not_bootstrapped`。用 `scripts/bootstrap.mjs` 从线上 compass 清单初始化水位：

```bashnpm run bootstrap:remote                      # 读取 https://compass.nodest.one 的 v012 清单npm run bootstrap:localnode scripts/bootstrap.mjs --revision 6       # 不访问网络，直接以指定修订号播种node scripts/bootstrap.mjs --namespace minecraft --base-url https://compass.nodest.one --remote```
行为：

- 默认读取 `v012` 的 `latest.json`，取其中的 `revision` 作为种子；
- SQL 为 upsert，`published_revision` 与 `highest_signed_revision` 只取 `MAX(...)`，**不会降低**已有水位；`last_trigger_digest`、`last_published_*` 永远不会被修改；
- 所有清单都读取失败时以退出码 1 结束，不执行 SQL，并提示用 `--revision` 显式播种或检查 `--base-url`；
- 部分清单读取失败时打印 warning，用读取成功的清单继续（退出码 0）；
- 命令输出会回显更新后的 `publishedRevision` / `highestSignedRevision` 等状态；若已有水位高于种子，会提示未改动。

### 6. 部署

```bashnpm run deploy```
`wrangler.toml` 默认把自定义域 `flux.nodest.one` 路由到本 Worker（需要 `nodest.one` zone 已在本账号下；如不需要可删除 `routes` 并启用 `workers_dev`）。

部署后检查：

```bashcurl https://flux.nodest.one/healthz# {"status":"ok"}```
### 7. 创建机器 token

```bashnode scripts/machine.mjs create --name worker-cn-s2 \  --generated-by ncs-magneticflux-worker-cn-s2 --namespace minecraft \  --buckets asxz-r2 --force --remote```
`create` 打印 id、generatedBy、namespace、buckets、canForce 以及**只显示一次的 token**（格式 `mf_<base64url>`；D1 中只保存其 SHA-256 十六进制摘要）。请立即把 token 存入 provider 的密钥管理/环境变量，不要写进仓库或聊天记录。

### 8. 配置 provider 自举（config 与 S3 凭据）

provider 只需要机器 token，即可通过 `GET /v1/provider/bootstrap` 获取生效配置与 S3 凭据。运维侧需要准备两类数据：

**a. 凭据加密密钥**（Worker secret）：

```bashnode -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"npx wrangler secret put CREDENTIAL_ENCRYPTION_KEY```
把生成的 32 字节随机数的 base64 粘贴到 secret。该密钥用于 AES-256-GCM 加密 D1 中的 S3 凭据；更换密钥后旧密文将无法解密，必须用新密钥对所有 bucket 重新执行 `credentials.mjs set`。`BOOTSTRAP_REFRESH_SECONDS`（默认 `86400`）控制响应中的 `refreshAfterSeconds`，可在 `wrangler.toml` 的 `[vars]` 覆盖。

**b. 机器配置**：写一个 JSON 文件（至少包含 `buckets` 数组，每个启用 bucket 必须有 `name`，可选 `type: "s3"`、`enabled`；`server` / `protocols` / `control_plane` 可选），然后写入 D1：

```json{  "buckets": [    { "name": "asxz-r2", "type": "s3", "enabled": true },    { "name": "old-bucket", "type": "s3", "enabled": false }  ],  "control_plane": { "request_timeout": "2m" }}```
```bashnode scripts/config.mjs set --name worker-cn-s2 --file config.json --remotenode scripts/config.mjs show --name worker-cn-s2 --remote```
规则与覆盖：

- `buckets` 中每个 `name` 不可重复；机器的每个 bucket（`machines.buckets`）必须恰好有一条启用且 `type` 为 `"s3"` 的记录；可以保留额外的 **disabled** bucket（`enabled: false`）但不允许启用机器记录之外的 bucket；
- Worker 在返回前**强制覆盖**：`server.worker_id = machine.generated_by`、`server.namespace = machine.namespace`、`protocols.enabled = ALLOWED_PROTOCOLS`（保持配置顺序）、`control_plane = { enabled: true, url: <本次请求的 origin>, token_env: "MAGNETICFLUX_TOKEN", public_key: MINISIGN_PUBLIC_KEY, request_timeout: <存储值或 "2m"> }`；
- 配置中不应包含任何 S3 密钥；凭据单独返回，不会注入 `config`。

**c. bucket S3 凭据**：通过**环境变量**提供密钥值（不要放在命令行参数里），脚本负责加密并写入 D1：

```bashS3_ACCESS_KEY='<r2 access key id>' S3_SECRET_KEY='<r2 secret access key>' \node scripts/credentials.mjs set \  --name asxz-r2 \  --endpoint https://ACCOUNT_ID.r2.cloudflarestorage.com \  --bucket ncs \  --region auto \  --prefix '' \  --force-path-style true --remote```
- 默认读取 `S3_ACCESS_KEY` / `S3_SECRET_KEY`，可用 `--access-key-env <名称>`、`--secret-key-env <名称>` 改为其他环境变量名；
- 加密依赖环境变量 `CREDENTIAL_ENCRYPTION_KEY`（与 Worker secret 相同的 32 字节 base64 密钥）；密文格式为 nonce(12) ‖ ciphertext ‖ tag(16) 的 base64，AAD 为 `magneticflux:s3:<bucket>:<field>`（字段为 `access_key` / `secret_key`），与 Worker 的 WebCrypto 实现互通；
- `--endpoint` 必须是 `http://` 或 `https://` URL 且不能内嵌用户名/口令；`--region` 默认 `auto`；`--prefix` 默认空（上限 1024 字符、不能含控制字符）；`--force-path-style` 默认 `true`（也接受 `1/0`）；
- 后续维护：`node scripts/credentials.mjs list` 只显示元数据（不查询密文列、不显示明文）；轮换凭据重复执行 `set` 即可；`node scripts/credentials.mjs delete --name <bucket>` 删除。

## 运维脚本

所有脚本都支持 `--local`（默认 `--remote`）、`--database <name>`（默认 `magneticflux-control`）、`--help`。脚本通过临时 SQL 文件调用 `wrangler d1 execute --json --yes`，并解析 wrangler 的 JSON 输出（容忍横幅/日志行、ANSI 颜色、`result` 包装与多个结果组）。

### scripts/machine.mjs

```bashnode scripts/machine.mjs create --name <name> --generated-by <id> --namespace <ns> --buckets a,b [--force] [--local|--remote]node scripts/machine.mjs list [--local|--remote]node scripts/machine.mjs revoke --name <name>node scripts/machine.mjs set-force --name <name> --allow 0|1node scripts/machine.mjs reset-claim --namespace <ns> --lease-id <leaseId> --confirm-stopped [--release-lease]```
- `create`：机器名、generatedBy、namespace、每个 bucket 都必须符合标识符规则（`^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$`）；`buckets` 为逗号分隔且不允许重复；`--force` 允许该机器在 `acquire` 中传 `force: true`；
- `list`：以表格列出机器，不显示 token 哈希；
- `revoke`：设置 `enabled=0`、`revoked_at`（幂等；已撤销时显示原 `revoked_at`；不存在时退出码 1）；
- `set-force`：切换 `can_force`；
- `reset-claim`：见下文“发布占用（publish claim）与故障恢复”。

### 发布占用（publish claim）与故障恢复

`complete` 在写 R2 之前会在 `revisions` 上原子地占用发布权（`publish_claim_lease_id` / `publish_claim_revision` / `publish_claim_at`）。占用期间：

- `acquire`、`sign`、`release` 全部返回 `409 publish_in_progress`（`heartbeat` 不会续期以外的状态变更，仍可调用）；
- 直到 D1 中发布提交成功（推进 `published_revision` 并清空 claim）或运维人工清理。

如果 provider 在写 R2 期间崩溃/被停掉，claim 会残留。恢复步骤：

1. **先停止持有该租约的旧 provider 进程**（确保它不会再重试或写 R2）；
2. 查看状态（`GET /v1/status` 的 `publishInProgress` 或脚本 `list` 无此信息，可直接查询/使用 reset-claim 输出）确认 claim 的 `leaseId` 与 `revision`；
3. 执行：

   ```bash   node scripts/machine.mjs reset-claim --namespace minecraft --lease-id <leaseId> --confirm-stopped [--release-lease] --remote   ```
   - 不带 `--confirm-stopped` 会拒绝执行（退出码 2）；
   - `UPDATE` 仅在 `namespace` 与 `publish_claim_lease_id` 都精确匹配时清空 claim；不匹配时报告当前 claim 属于哪个 lease（退出码 1）且不做任何修改；
   - 清空 claim 后打印该 namespace 的完整状态行（`publishedRevision` / `highestSignedRevision` / `publishClaim` / `lastTriggerDigest` / `lastPublishedAt` / `lastPublishedBy`）；
   - `--release-lease` 会在清空 claim 后尝试删除该 lease 行（仅当同一 namespace 没有活动 claim 时才会删除；删除 0 行不视为失败）；
4. 重启 provider。它会重新 `acquire`：
   - 若之前租约已过期且其修订号仍高于 `published_revision`，**会复用该修订号**（即使旧租约已签过名，也必须在当前新租约下重新 `sign`）；
   - 否则使用 `max(published_revision, highest_signed_revision) + 1` 作为新修订号；
5. provider 重新 `sign` 并 `complete`。`complete` 写入的指针对象是覆盖写（相同 key），因此重放是安全的；但**旧修订号遗留的不可变对象可能已由 provider 上传**，需要 provider 侧按清理策略处理。

`reset-claim` 不会降低 `highest_signed_revision`，所以后续修订号不会被重复使用到已签名的历史修订上。

### scripts/config.mjs

```bashnode scripts/config.mjs set --name <machine> --file <path> [--local|--remote]node scripts/config.mjs show --name <machine> [--local|--remote]```
- `set`：读取 JSON 文件（必须是一个 JSON 对象，规范化后**紧凑**存储；上限 262144 字节，空文件/非法 JSON/数组都会以退出码 2 拒绝）；执行 `UPDATE machines SET config_json = ..., config_version = config_version + 1 ... RETURNING config_version`，成功后打印新的 `configVersion` 与字节数；`--file` 为相对路径时按**仓库根目录**解析（不是当前目录）；机器不存在时退出码 1；
- `show`：打印 `configVersion` 与格式化后的配置（`config: not set` 表示尚未配置）；存库 JSON 损坏时退出码 1；
- 配置从不包含 S3 凭据，输出不会泄露密钥；该命令只改写 `machines` 行的配置列，不影响 token、namespace、buckets 等身份字段（修改 `machines.buckets` 需通过 D1 运维操作，并同步更新 `config.buckets`）。

### scripts/credentials.mjs

```bashnode scripts/credentials.mjs set --name <bucket> --endpoint <url> --bucket <s3-bucket> \  [--region auto] [--prefix ''] [--force-path-style true|false] \  [--access-key-env S3_ACCESS_KEY] [--secret-key-env S3_SECRET_KEY] [--local|--remote]node scripts/credentials.mjs list [--local|--remote]node scripts/credentials.mjs delete --name <bucket> [--local|--remote]```
- 桶名（`--name`）必须匹配 `^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$`；`--bucket` 为 S3 桶名；`--endpoint` / `--region` / `--prefix` / `--force-path-style` 的校验规则见上文第 8 节；
- `set` 从环境变量读取明文密钥（默认 `S3_ACCESS_KEY` / `S3_SECRET_KEY`，也可通过 `--access-key-env` / `--secret-key-env` 指定变量名），使用 `CREDENTIAL_ENCRYPTION_KEY` 做 AES-256-GCM 加密后 `INSERT ... ON CONFLICT(bucket_name) DO UPDATE`；缺失或纯空白的环境变量会以退出码 2 拒绝并指明变量名；执行失败时错误信息不包含明文或密文；
- 成功后只打印元数据（endpoint、region、s3Bucket、prefix、forcePathStyle、updatedAt），并提示密钥已加密存储、不会显示；**明文密钥只存在于进程环境变量与内存中，不经过命令行参数、不出现在 SQL 或输出里**；
- `list` 仅查询元数据列（不查询 `access_key_enc` / `secret_key_enc`），空表时提示无记录；
- `delete` 删除指定 bucket 的整行（返回 `changes = 0` 时退出码 1 并提示未找到）；
- 与 Worker 共享相同的加密格式与 AAD 规则，脚本写入的密文可直接被 `GET /v1/provider/bootstrap` 解密；反之 Worker 测试产生的密文也已用脚本实现往返验证。

## 数据模型

迁移见 `migrations/0001_init.sql` 与 `migrations/0002_provider_bootstrap.sql`：

| 表 | 说明 |
| --- | --- |
| `machines` | 机器记录：`id`、唯一 `name`、`token_hash`（唯一，SHA-256 hex）、唯一 `generated_by`、`namespace`、`buckets`（JSON 数组字符串）、`can_force`、`enabled`、`created_at`、`revoked_at`，以及 provider 自举配置 `config_json`（TEXT，可为 NULL）、`config_version`（整数，默认 0） |
| `revisions` | 每个 namespace 一行：`published_revision`、`highest_signed_revision`、`last_trigger_digest`、`last_published_at`、`last_published_by`，以及发布占用列 `publish_claim_lease_id` / `publish_claim_revision` / `publish_claim_at` |
| `leases` | 每个 namespace 至多一个租约：`lease_id`（UUID，唯一）、`machine_id`、`revision`、`trigger_digest`、`force`、`acquired_at`、`heartbeat_at`、`expires_at` |
| `signature_log` | 签名审计：`signed_at`、`machine_id`、`generated_by`、`namespace`、`revision`、`generate_date`、`lease_id`、`bucket`、`protocol`、`nscl_sha256`、`success` |
| `bucket_credentials` | 每个 bucket 一行（主键 `bucket_name`）：`endpoint`、`region`、`s3_bucket`、`prefix`、`force_path_style`（0/1）、`access_key_enc`、`secret_key_enc`（AES-256-GCM 密文 base64）、`updated_at` |

时间约定：

- `leases.acquired_at` / `heartbeat_at` / `expires_at` 与 `revisions.publish_claim_at` 为 epoch 毫秒整数；
- `created_at`、`revoked_at`、`signed_at`、`last_published_at` 为 ISO-8601 UTC 字符串；
- `signature_log.generate_date` 为写入 trusted comment 的规范化 UTC 日期（`YYYY-MM-DDTHH:MM:SSZ`，小数秒直接截断，不四舍五入）。

## HTTP API

基础路径为部署域名（如 `https://flux.nodest.one`）。除 `/healthz` 外所有路由都要求请求头：

```httpAuthorization: Bearer <machine token>```
请求与响应均为 `application/json`（UTF-8）。未匹配路径返回 `404 not_found`，方法不允许返回 `405 method_not_allowed`（带 `Allow` 头）；这两类在认证之前处理。`/healthz` 不需要认证。

### 错误格式

```json{  "error": {    "code": "invalid_request",    "message": "human readable message",    "details": { "field": "items" }  }}```
`details` 仅在有额外信息时出现。认证失败统一为 `401 unauthorized`（不区分 token 不存在、已撤销或错误）。

通用错误码：

| HTTP | code | 含义 |
| --- | --- | --- |
| 400 | `invalid_json` | 请求体不是合法 JSON 对象（空体、数组、标量同样归此类） |
| 400 | `invalid_request` | 字段缺失/类型错误/格式不合法（`details` 通常含 `field` 或 `index`） |
| 401 | `unauthorized` | 缺少或无效的 Bearer token |
| 403 | `namespace_mismatch` | 请求的 namespace 与机器绑定的 namespace 不同 |
| 405 | `method_not_allowed` | 路径存在但方法不允许 |
| 404 | `not_found` | 未知路径 |
| 500 | `invalid_configuration` | Worker 环境变量/密钥配置不合法（如 `MINISIGN_PUBLIC_KEY`、`ALLOWED_PROTOCOLS`、`R2_BINDINGS`） |
| 500 | `internal_error` | 未捕获内部错误（不返回细节） |

### GET /healthz

响应 `200 {"status":"ok"}`，不访问 D1、不校验配置。

### GET /v1/provider/bootstrap

无需请求体或查询参数。成功 `200`（响应头 `Cache-Control: no-store`）：

```json{  "name": "worker-cn-s2",  "generatedBy": "ncs-magneticflux-worker-cn-s2",  "namespace": "minecraft",  "buckets": ["asxz-r2"],  "configVersion": 3,  "stateVersion": "<64 lowercase hex>",  "refreshAfterSeconds": 86400,  "config": {    "buckets": [{ "name": "asxz-r2", "type": "s3", "enabled": true }],    "server": { "worker_id": "ncs-magneticflux-worker-cn-s2", "namespace": "minecraft" },    "protocols": { "enabled": ["v012"] },    "control_plane": {      "enabled": true,      "url": "https://flux.nodest.one",      "token_env": "MAGNETICFLUX_TOKEN",      "public_key": "RWSDsxUzF3dwx5sVM6sxlIE1S2HzTJtaOtEOSKQiX6ArWc7u3hcDcaTk",      "request_timeout": "2m"    }  },  "credentials": {    "asxz-r2": {      "endpoint": "https://ACCOUNT_ID.r2.cloudflarestorage.com",      "region": "auto",      "bucket": "ncs",      "prefix": "",      "force_path_style": true,      "access_key": "<plaintext>",      "secret_key": "<plaintext>"    }  }}```
- `config` 是 `machines.config_json` 应用派生覆盖后的**生效配置**（规则见“首次部署与初始化”第 8 节）：`buckets` 校验并规范化（机器 bucket 的缺失/空 `type` 归一为 `"s3"`），`server.worker_id`/`server.namespace` 以机器记录为准并保留 `server` 中的其他字段，`protocols.enabled` 恒等于 `ALLOWED_PROTOCOLS`（顺序保持），`control_plane` 总是重写为 `{enabled:true, url:<本次请求 origin>, token_env:"MAGNETICFLUX_TOKEN", public_key:<MINISIGN_PUBLIC_KEY>, request_timeout:<存储值或 "2m">}`（`request_timeout` 必须为非空字符串）；
- `credentials` 按机器 `buckets` 的顺序为每个 bucket 返回一项，键为 bucket 别名；其中 `bucket` 是 S3 桶名、`prefix` 为字符串（可为空）、`force_path_style` 为布尔值；明文密钥只出现在本成功响应中，错误响应、日志和其他接口都不会输出明文或密文；
- `stateVersion` 是覆盖 `config_version`、原始 `config_json`、机器身份（generatedBy/namespace/buckets）、生效配置、以及每个相关 bucket 的凭据行（元数据与密文）的 SHA-256 hex；相同状态结果稳定，配置/版本/凭据变化时随之变化，provider 可用它判断是否需要重新加载；
- `refreshAfterSeconds` 来自 `BOOTSTRAP_REFRESH_SECONDS`（默认 `86400`）；
- 认证与其他路由相同（缺失/无效 token、已撤销或禁用的机器统一 `401 unauthorized`）。**不返回部分数据**，错误检查顺序：
  1. 机器没有 `config_json` → `409 config_not_set`；
  2. 配置不是合法 JSON 或不符合结构（`buckets` 缺失/非数组/重复/缺少机器 bucket/条目被禁用或 `type` 不是 `"s3"`/启用了机器外 bucket/`server` 等字段类型错误等）→ `500 invalid_stored_config`（`message` 说明具体原因）；
  3. 机器某个 bucket 缺少凭据行 → `409 credentials_missing`（`details: { buckets: [...] }`，按机器顺序去重）；
  4. `CREDENTIAL_ENCRYPTION_KEY` 缺失/非法，或任一所选密文无法解密（密钥不匹配、篡改、AAD 不符、格式错误）→ `500 credentials_unavailable`，统一为通用消息（不区分具体原因）。

### GET /v1/status

可选查询参数 `namespace`（可重复）必须与机器 namespace 相同，否则 `403 namespace_mismatch`。

响应字段：

```json{  "namespace": "minecraft",  "publishedRevision": 6,  "highestSignedRevision": 8,  "lastTriggerDigest": "sha256:...",  "lastPublishedAt": "2026-12-20T07:25:05Z",  "lastPublishedBy": "ncs-magneticflux-worker-cn-s2",  "activeLease": {    "holder": "ncs-magneticflux-worker-cn-s2",    "revision": 7,    "acquiredAt": "2026-12-22T10:00:00.000Z",    "expiresAt": "2026-12-22T10:15:00.000Z"  },  "publishInProgress": null,  "machine": {    "name": "worker-cn-s2",    "generatedBy": "ncs-magneticflux-worker-cn-s2",    "namespace": "minecraft",    "buckets": ["asxz-r2"],    "canForce": true  }}```
- 未 bootstrap 时 `publishedRevision` / `highestSignedRevision` 为 0，`last*` 为 `null`；
- `activeLease` 只显示未过期的租约，且**不暴露 leaseId**（`holder` 为机器的 `generated_by`，取不到时回退到 machine id）；
- `publishInProgress` 为活动发布占用：`{"leaseId":"...","revision":7,"claimedAt":"..."}` 或 `null`；
- 过期的 lease 行不会再显示为 `activeLease`，但可能仍存在，直到被下一次 `acquire` 替换、被 `complete` 删除或被 `--release-lease` 清理。

### POST /v1/locks/acquire

请求体：

```json{  "namespace": "minecraft",  "triggerDigest": "sha256:<64 lowercase hex>",  "baseRevision": 6,  "force": false}```
- `triggerDigest` 必须匹配 `^sha256:[0-9a-f]{64}$`；
- `baseRevision` 为 >= 0 的整数，必须等于当前 `published_revision`，否则 `409 stale_revision`（`details: {publishedRevision, highestSignedRevision}`）；
- `force` 可省略；为 `true` 时机器必须有 `can_force=1`，否则 `403 force_not_allowed`；
- `namespace` 与机器不一致时 `403 namespace_mismatch`。

成功响应 `200`：

```json{  "state": "acquired",  "leaseId": "uuid",  "revision": 7,  "namespace": "minecraft",  "generatedBy": "ncs-magneticflux-worker-cn-s2",  "expiresAt": "2026-12-22T10:15:00.000Z",  "heartbeatIntervalSeconds": 180,  "leaseTtlSeconds": 900,  "publishedRevision": 6}```
特例与幂等：

- 已有未过期租约、且 `machine_id`、`trigger_digest`、`force` 全部相同：视为同一请求的重试，返回 `200` 的 `acquired` 响应并复用该租约（`leaseId`、`revision`、`expiresAt` 均保持原租约的值，不会续期）；
- 若同一 `triggerDigest` 已经产生过当前 `published_revision`（`last_trigger_digest` 相同）且 `force=false`，返回 `200` 幂等去重响应：

  ```json  {    "state": "already_published",    "publishedRevision": 6,    "publishedAt": "2026-12-20T07:25:05Z",    "publishedBy": "ncs-magneticflux-worker-cn-s2",    "triggerDigest": "sha256:..."  }  ```- 存在未过期租约且不是上述幂等重试时返回 `409 lock_held`，`details: {holder, expiresAt}`；
- 存在活动发布占用（claim）时：先检查 `baseRevision`（不匹配仍报 `stale_revision`），匹配后返回 `409 publish_in_progress`（即使调用者就是 claim 的持有者）；
- `revisions` 行不存在：`409 not_bootstrapped`（`details: {namespace}`）；
- 并发竞争失败（重试 8 次后）：`409 busy`。

修订号分配规则（单条 SQL 原子完成）：

1. 若当前存在**已过期**的租约，且其 `revision > published_revision`，则复用该 `revision`（无论它是否已经被签过名；签名仍必须在新租约下重新完成）；
2. 否则使用 `max(published_revision, highest_signed_revision) + 1`。

租约期限 = `LEASE_TTL_SECONDS`（默认 900 秒）；`expiresAt` 基于请求开始时的服务器时钟。

### POST /v1/locks/heartbeat

请求 `{"leaseId":"..."}`。仅当租约为本机所有、未过期时，把 `heartbeat_at` 更新为当前时间并把 `expires_at` 延长为 `now + LEASE_TTL_SECONDS`（滑动过期）。即使该租约持有发布占用，也可以心跳续期。

成功 `200`：

```json{ "leaseId": "...", "expiresAt": "...", "heartbeatIntervalSeconds": 180, "leaseTtlSeconds": 900 }```
租约不存在、已过期或属于其他机器：`409 lease_lost`。

### POST /v1/locks/release

请求 `{"leaseId":"..."}`。

- 删除**本机**持有的该租约并返回 `200 {"released": true}`；
- 租约不存在或不属于本机：幂等返回 `200 {"released": false}`；
- 租约仍持有活动发布占用：`409 publish_in_progress`（不会删除租约）；
- 不会清理 revisions 上其他 lease 的 claim。

### POST /v1/sign

请求体：

```json{  "leaseId": "uuid",  "revision": 7,  "items": [    {      "bucket": "asxz-r2",      "protocol": "v012",      "nscl": "<严格标准 base64 的 NSCL JSON 字节>"    }  ]}```
处理顺序与校验（任一失败均不产生签名日志、不推进 `highest_signed_revision`）：

1. 请求体基础校验：`leaseId`、`revision`（>=1 整数）、`items` 为 1..`MAX_ITEMS` 的数组；
2. 租约必须存在、属于本机且未过期，否则 `409 lease_lost`；
3. 若存在活动发布占用，返回 `409 publish_in_progress`（`details: {leaseId, revision, claimedAt}`）；
4. `lease.revision !== revision` → `409 revision_mismatch`（`details: {leaseRevision, requestedRevision}`）；
5. 逐项校验：对象字段与单行限制（`invalid_request`，`details: {index, field}`）、bucket 必须在机器的 `buckets` 中（`403 bucket_not_allowed`）、protocol 必须在 `ALLOWED_PROTOCOLS` 中（`400 protocol_not_allowed`）、同一 `(bucket, protocol)` 不可重复（`400 duplicate_item`）；
6. 解码 `nscl` 并校验 NSCL 文档：
   - 严格标准 base64（不接受空白、base64url、缺失 padding）→ 失败 `400 invalid_base64`（`details: {index, bucket, protocol}`）；
   - 字节数不得超过 `MAX_NSCL_BYTES` → `413 nscl_too_large`；
   - 必须是合法 JSON 对象，字段 `filetype` / `namespace` / `generatedBy` / `revision` / `generateDate` 必须存在且类型正确；`filetype` 必须等于 `PROTOCOL_FILETYPES[protocol]`；`namespace`、`generatedBy` 必须与机器一致；`revision` 必须等于请求的 `revision`；`generateDate` 必须为严格 RFC3339 且与服务器时间相差不超过 `MAX_CLOCK_SKEW_SECONDS`（默认 900 秒；支持 `Z`/`z`、`±HH:MM` 时区、小数秒截断）。失败 `400 invalid_nscl`（`details: {index, bucket, protocol, field, reason}`）；
   - `protocol: "v012"` 还按下文“v0.12 清单校验”执行额外结构校验，失败同样返回 `400 invalid_nscl`，`field` 为具体字段路径；
7. 读取签名密钥；配置缺失、私钥损坏、校验和错误或与 `MINISIGN_PUBLIC_KEY` 不匹配等，统一返回 `500 signing_unavailable`，错误信息不暴露密钥材料；
8. 逐项签名，然后在一个 D1 batch 中原子写入 `signature_log`（每项一行，`success=1`）并把 `highest_signed_revision` 提升到 `max(旧值, revision)`；若 batch 因并发失败，重新检查状态：若出现活动 claim 则 `409 publish_in_progress`，否则 `409 lease_lost` 或 `409 busy`（不会留下部分签名日志）。

成功 `200`：

```json{  "leaseId": "uuid",  "revision": 7,  "signatures": [    { "bucket": "asxz-r2", "protocol": "v012", "minisig": "untrusted comment: ...\n<b64>\ntrusted comment: ...\n<b64>\n" }  ]}```
`minisig` 是完整 4 行文件内容（每行以 `\n` 结尾），对**请求中 nscl 解码后的精确字节**签名；不会重新序列化 JSON。对同一租约可以多次调用 `sign`（例如分批签不同协议/桶），`highest_signed_revision` 单调不减。`sign` 本身不会修改 `published_revision`、`last_*` 或 R2。

### v0.12 清单校验（`protocol: "v012"`）

`sign` 与 `locks/complete` 都会对 `protocol: "v012"` 的 NSCL 执行以下严格校验（实现见 `src/nscl_v012.ts`）；`v010`/`v011` 仍沿用原有校验。任何一项失败都会使整个请求返回 `400 invalid_nscl`，不写签名日志、不写 R2、不推进水位：

- **`revision`**：必须是顶层只出现一次的 JSON 整数字面量，采用最短十进制形式且非负（`7`；拒绝 `7.0`、`7e0`、`1e2`、`-0`、字符串、重复的 `revision` 成员以及超过安全整数范围的值）。
- **`web_seed_mirrors`**（可选）：若存在必须是对象；每个 host 的值必须是挂载项数组；挂载项的 `to` 必填且必须是字符串数组，`from`/`note` 若存在必须是字符串，同一 host 内 `from` 不得重复（省略按 `""` 计）。`to` 每项按 §2.1 展开后必须是无 userinfo、无 Query、无 Fragment、末尾不带 `/` 的绝对 `http(s)` 基地址；`to: []` 合法。未识别字段忽略；`from` 的开头 `/`、空段或 `.`/`..` 段视为永不匹配而不是清单错误。
- **`nsci`**：必填，格式为 `sha256:<64 位小写十六进制>`，且该 Hash 必须是 `assets.direct_file` 的 Key。
- **`assets`**：必填，且必须同时包含对象类型的 `assets.torrents` 与 `assets.direct_file`；两者的 Key 均为 64 位小写十六进制（前者是 BT v2 InfoHash，后者是整文件 SHA-256），同一 Hash 不得同时出现在两个容器中。
- **`delivery`**：必须是对象，且至少提供一种非空投递方式（`integrated`、非空 `url` 数组或 `magnetic`）。`integrated` 只能包含 `payload` 且必须是合法标准 Base64；`url` 必须是字符串数组，每项按 §2.1 展开并校验为绝对 `http(s)`、无 userinfo；`direct_file` 禁止 `magnetic`；`torrents` 的 `magnetic` 必须包含与该条目 Hash 一致的 `xt=urn:btmh:1220<hash>` 以及至少一个 `&tr=` 参数。
- **`assets.direct_file.<hash>.size`**（可选）：非负整数（安全整数范围内）。
- **URL 模板**（`delivery.url` 与 `web_seed_mirrors` 的 `to`）：变量名必须匹配 `[A-Z][A-Z0-9_]*` 且属于 `PROVIDER_URL`/`MANIFEST_URL`/`NAMESPACE`/`REVISION`；未知变量、格式错误或展开后仍残留 `${` 的 URL 会被拒绝；`$$` 表示字面 `$`。

服务端校验比客户端更严格：客户端会忽略类型错误的可选字段或丢弃无效 URL 项，Worker 则直接判定清单无效；`complete` 仍不重新检查 `generateDate` 的时钟窗口。

### POST /v1/locks/complete

请求体：

```json{  "leaseId": "uuid",  "revision": 7,  "manifests": [    { "bucket": "asxz-r2", "protocol": "v012", "nscl": "<base64>", "minisig": "<4 行 .minisig 文件内容>" }  ]}```
`manifests` 必须**恰好覆盖** `machine.buckets × ALLOWED_PROTOCOLS` 的每一个组合，各出现一次：

- 字段/类型错误、单行限制 → `400 invalid_request`；
- bucket 不属于机器 → `403 bucket_not_allowed`；
- protocol 不在 `ALLOWED_PROTOCOLS` → `400 protocol_not_allowed`；
- 重复 `(bucket, protocol)` → `400 duplicate_manifest`；
- 缺少组合 → `400 manifests_incomplete`（`details: {missing: [{bucket, protocol}, ...]}`，按机器 buckets 顺序 × 允许协议顺序列出）。

流程（按代码顺序）：

1. `leaseId` 必须为字符串、`revision` 必须为 >=1 整数；`manifests` 要求为数组；
2. **幂等**：若该 namespace 已无 revisions 行则继续后续校验；若 `published_revision >= revision`，直接返回 `200` 完成响应（不检查租约、不写 R2、不改状态）：

   ```json   { "completed": true, "publishedRevision": 6, "publishedAt": "...", "publishedBy": "..." }   ```
3. 若存在活动发布占用（claim）→ `409 publish_in_progress`；
4. 租约必须存在、属于本机且未过期 → 否则 `409 lease_lost`；`lease.revision !== revision` → `409 revision_mismatch`；
5. 校验 `MINISIGN_PUBLIC_KEY` 是合法公钥（否则 `500 invalid_configuration`，在任何 R2/claim 动作之前）；
6. 解析每个机器 bucket 所需的 R2 绑定；缺失或不合法 → `500 r2_binding_missing`（`details: {bucket}` 或 `{bucket, binding}`），**此时尚未占用 claim**；
7. 校验每个 manifest：
   - `nscl`：严格标准 base64、大小上限、NSCL 文档字段/类型/`filetype`/`namespace`/`generatedBy`/`revision` 与流程 6 相同的规则；**`complete` 不重新执行 clock skew 检查**（时钟窗口只在 `sign` 时校验）；
   - `minisig`：严格 base64，编码后文件不超过 4096 字节，必须为 LF 换行（拒绝 `\r`），恰好 4 行且无多余结尾空行（末尾允许一个 `\n`）；解码为 UTF-8 后用 `MINISIGN_PUBLIC_KEY` 验签；
   - 注释必须完全匹配期望值：
     - untrusted：`signature from <machine.generatedBy> for bucket <bucket> (<filetype>)`
     - trusted：`namespace:<namespace> revision:<revision> date:<UTC 秒级时间> protocol:<protocol> bucket:<bucket>`
   - 任一失败按错误类型返回：`invalid_base64`（`field:"minisig"` 或 nscl）、`invalid_nscl`、`invalid_minisig`（`details: {index, bucket, protocol, field:"minisig", reason}`；超长时为 `reason` 说明）；
   - 校验失败**不**占用 claim、不写 R2；
8. 签名守卫：
   - `revisions.highest_signed_revision < revision` → `409 not_signed`；
   - `signature_log` 中不存在 `(lease_id = 当前租约, revision, success = 1)` 的记录 → `409 not_signed`（复用的修订号必须在新租约下重新签名；历史租约的签名记录不算数）；
9. 原子占用发布权（单条 `UPDATE`）：

   ```sql   UPDATE revisions SET publish_claim_lease_id=?, publish_claim_revision=?, publish_claim_at=?    WHERE namespace=? AND published_revision < ? AND publish_claim_lease_id IS NULL      AND EXISTS (SELECT 1 FROM leases WHERE lease_id=? AND machine_id=? AND revision=? AND expires_at > ?)   ```
   0 行变更时重新读取状态：若已发布（`published_revision >= revision`）返回幂等 `200`；若出现新 claim → `409 publish_in_progress`；若租约失效 → `409 lease_lost`；否则 `409 busy`；
10. 写入最终指针对象到 R2（`put`，覆盖写）：

    | protocol | 对象顺序 | 最终指针 key |
    | --- | --- | --- |
    | `v010` / `v011`（legacy） | 先 manifest 后 signature | `[prefix/]<protocol>/<namespace>/latest.json`、`.../latest.json.minisig` |
    | `v012` | **先 signature 后 manifest** | `.../latest.json`、`.../latest.json.<revision>.minisig` |

    - `Content-Type`：manifest 为 `application/json; charset=utf-8`，signature 为 `text/plain; charset=utf-8`；
    - 写入的字节：manifest = 请求 `nscl` 解码后的精确字节；signature = 请求 `minisig` 解码后的精确字节（UTF-8，含 4 行及结尾换行）；
    - 任一 put 失败：`502 r2_write_failed`（`details: {bucket, protocol, object: "manifest"|"signature", key}`），**claim 与租约保留**，D1 不推进；需要按上文 reset-claim 流程恢复（重试 `complete` 只会得到 `publish_in_progress`）；
    - 跨多个桶/协议时按 `manifests` 数组顺序依次写入；`v012` 先写带修订号的签名，使读取方在看到 `latest.json` 时对应签名已经存在；
11. D1 原子提交（batch）：

    - 受保护的 `UPDATE revisions SET published_revision=?, last_trigger_digest=?, last_published_at=?, last_published_by=?, publish_claim_* = NULL WHERE namespace=? AND published_revision<? AND publish_claim_lease_id=? AND publish_claim_revision=?`；
    - 受保护的 `DELETE FROM leases WHERE lease_id=? AND machine_id=? AND EXISTS (SELECT 1 FROM revisions WHERE namespace=? AND published_revision >= ? AND publish_claim_lease_id IS NULL)`（仅当发布已落地且 claim 已清空时删除）；
    - `publishedAt = isoFromMs(nowMs)`，`publishedBy = machine.generatedBy`；
    - 若 batch 未生效：重新读取状态：
      - 已发布（`published_revision >= revision`）→ 幂等 `200`（返回新状态）；
      - claim 仍是当前租约的 → `500 publish_commit_failed`（`details: {leaseId, revision}`；R2 对象已写，claim 保留，需 reset-claim）；
      - 否则 → `409 publish_claim_lost`（`details: {leaseId, revision, activeClaim: {leaseId, revision, claimedAt} | null}`；R2 对象已写，claim 已被清除或替换）；

成功 `200`：

```json{  "completed": true,  "publishedRevision": 7,  "publishedAt": "2026-12-22T10:05:00.000Z",  "publishedBy": "ncs-magneticflux-worker-cn-s2",  "objects": [    {      "bucket": "asxz-r2",      "protocol": "v012",      "manifestKey": "v012/minecraft/latest.json",      "signatureKey": "v012/minecraft/latest.json.7.minisig"    }  ]}```
常见错误码速查（`complete`）：

| HTTP | code | 触发条件 |
| --- | --- | --- |
| 400 | `invalid_request` / `invalid_json` | 请求体/数组项字段错误 |
| 400 | `manifests_incomplete` | 未覆盖全部 bucket × protocol |
| 400 | `duplicate_manifest` | 同一 bucket+protocol 重复 |
| 400 | `invalid_base64` | `nscl` 或 `minisig` 非严格 base64 |
| 400 | `invalid_nscl` | NSCL 内容不合法 |
| 400 | `invalid_minisig` | minisig 结构/注释/签名无效（含超长、CRLF、行数错误） |
| 403 | `bucket_not_allowed` | bucket 不在机器记录中 |
| 400 | `protocol_not_allowed` | protocol 不在 `ALLOWED_PROTOCOLS` |
| 409 | `publish_in_progress` | 存在活动发布占用 |
| 409 | `lease_lost` | 租约不存在/过期/属于他机 |
| 409 | `revision_mismatch` | 租约修订号与请求不一致 |
| 409 | `not_signed` | 修订或当前租约没有成功签名记录 |
| 409 | `busy` | 并发竞争，重试 |
| 409 | `publish_claim_lost` | 提交前 claim 被清除/替换 |
| 500 | `r2_binding_missing` | bucket 无 R2 映射或绑定不存在 |
| 500 | `invalid_configuration` | 公钥等配置非法 |
| 500 | `publish_commit_failed` | D1 提交未落地（claim 保留） |
| 502 | `r2_write_failed` | R2 写入失败（claim 保留） |
| 413 | `nscl_too_large` | NSCL 超过 `MAX_NSCL_BYTES` |

## Minisign 签名格式

- 密钥：`MINISIGN_PUBLIC_KEY` 为 base64(`"Ed"` ‖ 8 字节 keynum ‖ 32 字节 Ed25519 公钥)；私钥为上文所述的 158 字节格式；
- 每个文件的签名使用 **prehashed** 算法：Ed25519(BLAKE2b-512(精确 NSCL 字节))；签名字节 = `"ED"` ‖ keynum ‖ 64 字节 Ed25519 签名；验签同时兼容 legacy `"Ed"`（对原始字节签名）；
- `untrusted comment: signature from <generatedBy> for bucket <bucket> (<filetype>)`；
- `trusted comment: namespace:<namespace> revision:<revision> date:<UTC 秒级时间> protocol:<protocol> bucket:<bucket>`，其中日期为 `generateDate` 归一化到 UTC 后截断到秒（`YYYY-MM-DDTHH:MM:SSZ`）；
- 第 4 行为全局签名：Ed25519(64 字节文件签名 ‖ trusted comment 的 UTF-8 字节)；
- 输出固定 4 行、每行以 `\n` 结尾；验签接受 `\r\n` 与额外结尾换行，但 `complete` 会拒绝带 `\r` 的 minisig（写指针前强制 LF）；
- `test/fixtures/compass-v011-rev6.json` 与 `.minisig` 是 2026-12-20 线上 compass v011（revision 6）的公开样例，测试用生产公钥对其验证通过；`test/vector.test.ts` 另含一组用 tweetnacl/blakejs 独立实现的固定签名向量（与 `src/minisign.ts` 逐字节一致）。

## 配置项（`wrangler.toml` 的 `[vars]` 与 secret）

| 名称 | 默认值 | 说明 |
| --- | --- | --- |
| `MINISIGN_PUBLIC_KEY` | 生产公钥（`wrangler.toml` 中） | base64 的 42 字节 Minisign 公钥；缺失/非法会使 `complete` 返回 `invalid_configuration`，`sign` 返回 `signing_unavailable` |
| `MINISIGN_PRIVATE_KEY`（secret） | 无 | base64 的 158 字节未加密 Minisign 私钥；未设置时 `sign` 返回 `signing_unavailable` |
| `LEASE_TTL_SECONDS` | `900` | 租约时长（秒），正整数 |
| `HEARTBEAT_INTERVAL_SECONDS` | `180` | 建议 provider 心跳间隔（秒），正整数；Worker 不强制校验 |
| `MAX_CLOCK_SKEW_SECONDS` | `900` | `sign` 时 NSCL `generateDate` 允许的时钟偏差（秒） |
| `ALLOWED_PROTOCOLS` | `v012` | 逗号分隔的允许协议；同时决定 `complete` 必须覆盖的 protocol 集合。生产配置只允许 `v012`；如需兼容旧协议，显式加入 `v010`/`v011` |
| `MAX_ITEMS` | `16` | 单次 `sign` 的最大 items 数 |
| `MAX_NSCL_BYTES` | `8388608` | 单个 NSCL 字节上限（解码后） |
| `R2_BINDINGS` | 无（空对象） | JSON：bucket 名 → `{binding, prefix?}`；合法性与绑定解析见上文 |
| `BOOTSTRAP_REFRESH_SECONDS` | `86400` | `GET /v1/provider/bootstrap` 响应中的 `refreshAfterSeconds`（秒），正整数 |
| `CREDENTIAL_ENCRYPTION_KEY`（secret） | 无 | base64 的 32 字节 AES-256-GCM 密钥，用于加密/解密 D1 中的 S3 凭据；缺失或非法时 bootstrap 返回 `500 credentials_unavailable` |

配置变量在**每次请求**（认证之后）解析；非法配置返回 `500 invalid_configuration` 并记录到 Worker 日志。正整数变量必须匹配 `^[0-9]+$` 且 > 0（空字符串视为未设置）。

## R2 对象布局

Worker 只写最终指针对象：

```text[prefix/]<protocol>/<namespace>/latest.json                          # 精确 NSCL 字节[prefix/]<protocol>/<namespace>/latest.json.minisig                  # v010/v011 legacy[prefix/]<protocol>/<namespace>/latest.json.<revision>.minisig       # v012（带修订号）```
`prefix` 来自 `R2_BINDINGS`，规范化后为空则不添加前缀。旧协议 `.minisig` 文件名保持不变；`v012` 使用带修订号的签名文件名，且指针发布顺序为先签名后 manifest。

不可变对象（`.torrent`、`assets/nsci/*`、`assets/files/*` 等）由 provider 直接上传到同一个（或对应的）R2 桶；本 Worker 不生成、不校验也不删除它们。`complete` 只校验 manifest 与签名并覆盖写指针。

## 安全与可靠性要点

- token 为 `mf_` + 32 随机字节的 base64url；D1 只保存 SHA-256 hex；`create` 只显示一次；`revoke` 后立刻失效；
- 所有错误响应不包含 token、私钥、seed 或校验和内容；签名密钥错误统一为通用 `signing_unavailable`；
- 严格输入校验：base64 严格模式、单行注释字段、`generatedBy`/`namespace`/`filetype`/`revision` 与机器/租约绑定、NSCL 大小上限、严格 RFC3339；
- S3 凭据仅以 AES-256-GCM 密文（nonce(12) ‖ ciphertext ‖ tag(16) 的 base64）存储于 `bucket_credentials`，AAD 为 `magneticflux:s3:<bucket>:<field>`，与 bucket 别名和字段名绑定；明文只在 `GET /v1/provider/bootstrap` 的 `200` 响应中返回，且该响应带 `Cache-Control: no-store`；日志只记录 bucket 别名，不记录明文、密文或密钥；
- `GET /v1/provider/bootstrap` 不泄露部分状态：配置/结构/凭据任一环节异常都返回统一错误信封，不回显任何密钥材料；`credentials_unavailable` 对密钥缺失、密钥错误、密文篡改与 AAD 不符使用同一消息；
- 并发安全依赖单条 SQL 的 `WHERE` 守卫与 D1 串行化语义：`acquire` 的 `ON CONFLICT ... WHERE`、`complete` 的 claim 与 commit `UPDATE` 均在 SQL 内重新检查 `published_revision`、claim 与租约状态；
- `complete` 的 D1 提交与租约删除在同一个 batch 中原子执行；R2 写入在 D1 提交之前，任何 R2 失败都不推进 D1 水位并保留 claim 供运维恢复；
- 测试覆盖了竞态/故障注入：并发 acquire、并发 complete、提交前 claim 被清除/替换/发布被推进、R2 put 失败、签名写入 batch 失败回滚、租约在 R2 写入期间过期、复用修订号的重新签名要求等。

## 测试覆盖

`npm test` 当前 10 个测试文件、430 个用例：

| 文件 | 用例数 | 覆盖 |
| --- | --- | --- |
| `test/api.test.ts` | 19 | 路由/方法/认证/错误信封/配置错误/status |
| `test/locks.test.ts` | 43 | acquire 全路径（校验、幂等、去重、stale、force、lock_held、claim、复用修订、并发）、heartbeat、release |
| `test/sign.test.ts` | 29 | 签名成功路径、字节精确性、日期归一化、字段/NSCL/时钟校验、claim/租约/回滚/密钥失败 |
| `test/complete.test.ts` | 33 | 指针发布、幂等、覆盖校验、minisig/NSCL 校验、签名守卫、R2 配置与失败、claim 并发与恢复、提交守卫 |
| `test/nscl-v012.test.ts` | 82 | v0.12 revision 字面量、nsci/assets/delivery、web_seed_mirrors、URL 模板、v012 协议门控与完成签名命名 |
| `test/minisign.test.ts` | 114 | 私钥/公钥解析、缓存、注释/签名/验签、RFC3339、配置/R2_BINDINGS/BOOTSTRAP_REFRESH_SECONDS、pointer key、base64/hex |
| `test/vector.test.ts` | 6 | 生产 compass v011 样例验签 + 独立实现固定签名向量（跨实现交叉验证） |
| `test/scripts.test.ts` | 29 | d1 包装输出解析、SQL 构造与对真实迁移的执行、machine/bootstrap/reset-claim CLI 全路径 |
| `test/provider-bootstrap.test.ts` | 49 | bootstrap 成功路径、派生覆盖与规范化、stateVersion 稳定性、配置错误（21 种非法结构）、auth/路由/方法、密钥与解密失败、WebCrypto 加解密单元测试 |
| `test/admin-scripts.test.ts` | 26 | config/credentials 辅助校验、SQL 转义与对真实迁移的执行、常量时间和随机 nonce 的加解密、Node↔Worker 互通、set/show/list/delete 全路径、明文不泄露 |

说明：D1 的本地替身实现了 `prepare/bind/first/all/run/batch`，`batch` 使用 `BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK` 模拟 D1 的串行事务语义；测试中的 `D1Hooks` 可在语句前后注入竞态或故障（例如在提交 batch 内修改 DB）。

## 本地开发环境的已知问题

本次开发中，`wrangler d1 ... --local` 在该 Windows 主机上无法执行：wrangler 4.176.2 自带的 `workerd`（2026-12-17 构建）启动即崩溃（`thread 'main' has overflowed its stack` / Windows 访问冲突 `0xc0000005`），`wrangler --version` 正常。因此：

- 迁移、bootstrap、machine 脚本的**逻辑**已通过 `node:sqlite` + 真实迁移文件 + 假 `run` 的集成测试验证；
- 但 `wrangler d1 migrations apply --local` 与本地 `wrangler dev` 未能在这台机器上实测，建议在 CI 或能够正常运行 workerd 的环境（或 `--remote`）执行，或调整/升级 wrangler/workerd 后重试；
- 所有脚本在运行时都打印实际执行的 SQL 与 wrangler 错误详情，便于在可用环境执行时排查。

## 部署清单（Checklist）

1. `npm install && npm test && npm run typecheck` 全部通过；
2. `npx wrangler login`（或配置 `CLOUDFLARE_API_TOKEN`）；
3. `npx wrangler d1 create magneticflux-control` → 更新 `wrangler.toml` 的 `database_id`；
4. `npx wrangler r2 bucket create ncs`（及需要的备份桶）→ 确认 `[[r2_buckets]]` 与 `R2_BINDINGS`；
5. `npx wrangler secret put MINISIGN_PRIVATE_KEY` → 粘贴未加密私钥 base64；
6. 确认 `MINISIGN_PUBLIC_KEY` 与私钥匹配（测试向量与线上样例可用于核对）；
7. 生成 32 字节随机密钥并 `npx wrangler secret put CREDENTIAL_ENCRYPTION_KEY`（见第 8 节）；
8. `npm run db:migrate:remote`（应用 `0001_init.sql` 与 `0002_provider_bootstrap.sql`）；
9. `npm run bootstrap:remote`（或 `node scripts/bootstrap.mjs --revision <N> --remote`）；
10. `npm run deploy` → `curl https://flux.nodest.one/healthz`；
11. `node scripts/machine.mjs create ... --remote` 创建 provider token，并配置到 provider 侧；
12. `node scripts/config.mjs set --name <machine> --file config.json --remote` 写入该机器的 provider 配置；
13. 用环境变量提供 S3 凭据并 `node scripts/credentials.mjs set ... --remote` 为每个机器 bucket 写入密文凭据；
14. `curl -H "Authorization: Bearer <token>" https://flux.nodest.one/v1/provider/bootstrap` 验证返回生效配置、`stateVersion` 与解密后的凭据；
15. provider 侧配置 bootstrap 地址与机器 token（环境变量名 `MAGNETICFLUX_TOKEN`，对应 `control_plane.token_env`），调用 `GET /v1/provider/bootstrap` 加载生效配置与 S3 凭据后，走一次完整的 `acquire → sign → complete` 发布流程，验证 `latest.json` 与 `.minisig` 出现在 R2 且 `status` 水位前进。

## 设计口径摘要

- **Worker 拥有最终发布权**：provider 不写、不删最终指针；`complete` 是唯一写 `latest.json` 与其 `.minisig` 的入口。provider 直传不可变对象。
- **发布占用（claim）是显式状态列**（`revisions.publish_claim_*`），而不是仅靠租约推断；`status.publishInProgress` 暴露其 `leaseId`/`revision`/`claimedAt`，便于运维恢复。
- **签名与发布解耦**：`sign` 可在同一租约下多次执行（不同批次/协议），`complete` 只接受与当前租约、当前修订匹配的已签名材料；复用的修订号必须重新签名。
- **错误 `details` 保持结构化**：`field` / `index` / `bucket` / `protocol` / `reason` 等字段供 provider 精确处理，不改变错误信封形状。
- **不重写历史**：`published_revision`、`highest_signed_revision` 只增不减（bootstrap 同样只用 `MAX`）；`last_*` 只在成功提交时更新。
- **R2 写入顺序**：legacy 协议先 manifest 后 signature；`v012` 先带修订号的 signature 后 manifest，保证 `latest.json` 出现时对应签名已就绪。

