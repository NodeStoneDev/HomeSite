---
title: 常见问题
description: 关于 NodeStone 的下载来源、校验、上传和接入方式的常见问题。
---

## NodeStone 是下载站吗？

不是。它不托管文件。它维护的是一份签名清单，告诉客户端某个文件可以从哪些地方取、取回来应该是什么哈希。文件本身来自 Mojang 官方源、社区镜像和正在做种的其他玩家。

## 没有 BT 节点时还能下载吗？

能。客户端会同时使用 HTTP 镜像和官方源，这些不依赖 BT 节点。SDK 默认开启了 DHT，节点会随着使用人数增加。

## 和直接从官方下载比，文件有区别吗？

没有。清单里的每个文件都带哈希，客户端取回后逐个核对。种子按 BitTorrent v2（BEP-52）打块，每块还有 Merkle 校验。

## 哪些启动器支持 NodeStone？

任何启动器都可以通过 [NodeStone SDK](/docs/sdk) 接入。官方提供的是命令行工具 [NodeStoneClient](https://github.com/NodeStoneDev/NodeStoneClient)，不提供图形界面启动器。你用的启动器有没有接入，看它的说明或者设置里有没有提到 NodeStone。

## 我不想上传怎么办？

在启动器里关掉上传。SDK 层面提供了上传限速、每日上传配额，以及在计费网络下禁止做种的策略，启动器可以把这些做成开关。NodeStoneClient 的做法见它的 README。

## 我是启动器作者，接入要多少工作量？

核心是一个动态库加一份配置。配置里写明缓存目录、下载目录、源地址和公钥，然后用 `download_files` 这样的操作按地址请求文件。步骤见[启动器接入指南](/docs/sdk/integration)，接口细节见 [C ABI 0 参考](/docs/sdk/c-api)。Java 和 .NET 有现成绑定。

## SDK 能改吗？

SDK 按 Apache-2.0 发布，可以在 [NodeStoneSDK 仓库](https://github.com/NodeStoneDev/NodeStoneSDK)提 issue 或者直接改。已知没有定论的问题列在[路线图](/docs/sdk/internals/roadmap)。

## 自建源需要什么？

跑 [MagneticFlux](/docs/providers/magneticflux)：一个 Go 程序，定时拉 Mojang 的版本清单，打包、签名、发布到本地目录或 S3 兼容的存储。详细介绍见[自建源](/docs/providers)。
