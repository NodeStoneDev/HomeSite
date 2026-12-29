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

## 能完全关掉上传吗？

能。启动器把 `upload_while_downloading` 设为 `false`，并且不调用任何 `seed_*` 接口，下载期间就不会上传文件分片。

要注意，“不上传”指的是不发文件分片。握手、控制消息和元数据交换还是要走，否则下载会停住，所以链路上不是严格零字节。种子文件（`.torrent`）的上传是另一回事，同样只在显式做种时发生。

## 上传速度和流量怎么限？

SDK 有 `set_upload_limits`，两个参数：每秒字节数和每日字节数，0 表示不限。每日额度按 UTC 零点清零，国内是早上 8 点。启动器可以把它做成设置项，也可以只开一个“仅上传 800 MiB/天”的开关。另外 `seed_on_metered` 默认关闭，计量网络下不做种。

## 我是启动器作者，接入要多少工作量？

核心是一个动态库加一份配置。配置里写明缓存目录、下载目录、源地址和公钥，然后用 `download_files` 这样的操作按地址请求文件。步骤见[启动器接入指南](/docs/sdk/integration)，接口细节见 [C ABI 0 参考](/docs/sdk/c-api)。Java 和 .NET 有现成绑定。

## NodeStone 要钱吗？

不要。SDK、Compass 和 MagneticFlux 都按 Apache-2.0 发布，自己部署、自己改都可以。你要花的是服务器和带宽，不是授权费。

## 我已经有下载器了，还需要它吗？

不需要。NodeStone 是一个可选的下载后端，不替换启动器原来的下载系统。你可以保留现有的 HTTP 源和下载逻辑，只把一部分文件交给 NodeStone，也可以让用户自己选。界面、P2P 开关、上传策略都由启动器决定。

## NodeStone 收集用户信息吗？

SDK 里没有统计、上报或用户标识相关代码。下载用的是普通 HTTP 和 BitTorrent 协议，Compass 和镜像服务器会和任何网站一样看到你的 IP 地址；是否记录访问日志取决于运营方。项目本身没有账号体系，也不要求登录。

## SDK 出了问题找谁？

先用 [NodeStoneSDK 的 Issue](https://github.com/NodeStoneDev/NodeStoneSDK/issues) 报。带上 `native.json`（里面有 SDK 版本和构建信息）、操作系统和架构、复现步骤，以及错误码和 `phase`。SDK 由 NodeStone 维护者维护，修复也会发在同一个仓库；第三方启动器怎么集成、怎么展示，是那个启动器的事，可以直接找他们。安全相关的问题也一样，先开 issue 说明情况。

## SDK 能改吗？

SDK 按 Apache-2.0 发布，可以在 [NodeStoneSDK 仓库](https://github.com/NodeStoneDev/NodeStoneSDK)提 issue 或者直接改。已知没有定论的问题列在[路线图](/docs/sdk/internals/roadmap)。

## 自建源需要什么？

跑 [MagneticFlux](/docs/providers/magneticflux)：一个 Go 程序，定时拉 Mojang 的版本清单，打包、签名、发布到本地目录或 S3 兼容的存储。详细介绍见[自建源](/docs/providers)。
