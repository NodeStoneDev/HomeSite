---
title: 启动器接入注意事项
description: 把 NodeStone 放进启动器时容易踩的坑：生命周期、打包、路径、进度、取消、缓存、上传和版本。
---

这一页不讲接口，讲接口之外的东西。接口和错误码见[接入指南](/docs/sdk/integration)，最小代码见[五分钟快速开始](/docs/sdk/quickstart)。

## SDK 生命周期

一个进程一个客户端，启动时打开，退出时关闭。客户端持有下载引擎和缓存状态，多开几个实例不会让下载变快，只会让缓存和端口映射互相打架。

- 先读配置再打开客户端。代理、TLS 证书这类设置会在打开时校验，配置错了直接返回错误，不要拿同一份配置反复重试。
- 关闭前先取消所有进行中的调用，等它们返回，再关闭客户端。C ABI 里就是先 `nodestone_cancel_cancel()`，等 `nodestone_client_call()` 返回，最后 `nodestone_client_close()`。
- 回调在调用线程上同步执行，耗时操作会阻塞当前调用。句柄带引用计数，在回调里调用 `nodestone_cancel_cancel()` 或 `nodestone_client_close()` 是安全的（嵌套关闭是 no-op，可重入调用会递归）；关闭之后不要再使用该客户端句柄，耗时清理放到回调外面做。
- 日志回调可能在引擎线程上触发，也可能在一次调用返回之后继续触发。注册的 `user` 指针要活到注销为止。

## 动态库加载

三种接法各管各的：

| 方式 | 怎么找库 |
| --- | --- |
| C ABI | 链接 `-lnodestone`；运行时让加载器找到核心库：Linux 用 `LD_LIBRARY_PATH` 或 `-Wl,-rpath`，macOS 用 `DYLD_LIBRARY_PATH` 或 rpath，Windows 把 `bin` 加入 `PATH`（Linux/macOS 下可执行文件旁边的库不会自动被找到） |
| Java | 设 `nodestone.jni.path` 指向 `libnodestone_jni`，不设则走 `java.library.path` 和几个默认位置 |
| .NET | 把库放进输出目录或 `NATIVE_DLL_SEARCH_DIRECTORIES`；Linux 用 `LD_LIBRARY_PATH`，macOS 用 `DYLD_LIBRARY_PATH`，Windows 用 `PATH`（`NODESTONE_NATIVE_DIR` 只是仓库 smoke 项目的构建期变量） |

Linux 上核心库的 SONAME 是 `libnodestone.so.0`，macOS 上是 `@rpath/libnodestone.0.dylib`。macOS 打包时要把 rpath 指到应用自己的库目录，否则签名之后加载会失败。

加载失败先看缺什么：Linux 用 `ldd`，macOS 用 `otool -L`。最常见的原因是只拷了核心库，没拷 libtorrent 那一组运行时依赖——预编译包里都带着，别只拿一个文件。

## 跨平台打包

- Java 包里除了 jar，还有 JNI 库、核心库和运行时依赖，三者放在同一目录，JNI 库靠相对位置找核心库。
- Windows 上还要带上 MinGW 运行时（`libstdc++`、`libwinpthread`），否则会报找不到 DLL。
- 每个平台单独打包，不要把五个平台的库塞进一个包再靠后缀挑——杀毒软件和签名工具都容易误判。
- 包里带一份 `native.json`，里面有 SDK 版本、提交和文件校验和。用户报问题时先要这个文件，比问"你什么版本"可靠。

## 文件路径

- `cache_dir` 和 `download_dir` 传规范化后的绝对路径。相对路径会按进程工作目录解析，而启动器的工作目录往往不是用户以为的那个。
- 两者分开。缓存可以随时清，下载目录里的东西是用户的。
- 显式传的 `target_path` 按原样使用：相对路径拼到 `download_dir` 下面，绝对路径就直接用。SDK 不检查它是否越出下载目录，防目录穿越是启动器自己的事。
- 目标被占用、无权限或磁盘满时，批量项以 `StorageFailure`（40）或 `DiskFull`（45）失败，不会自动换路径。

## 下载进度映射

进度帧按 `scope` 分三种：`"file"` 报当前文件，`"batch"` 报整批，`"seed"` 报做种状态，最后一帧带 `"terminal":true`。做进度条用 batch 层的 `bytes_done` / `bytes_total`，做"正在下载 xxx"用 file 层。

- 进度回调在调用线程上触发，频率不低。回调里只更新状态、发信号给 UI 线程，别在回调里写磁盘或刷界面。
- 字节数到 0 是正常现象（刚开始还没拿到数据），不要用它算速率。
- 同时跑多个任务就给每个任务开一个线程、一个取消句柄，各自的进度回调互不干扰。

## 任务取消

- 取消是协作式的：设置取消标志后，当前调用会在下一个检查点返回，不保证立刻停。
- 一个取消句柄对应一次调用。句柄可以在任意线程或进度回调里设置，调用返回后再释放。
- 取消返回 `Cancelled`（33）。已经写完的文件留在磁盘上，不回滚；下次再下同一批文件时会走校验，没坏的不会重下。
- "关闭窗口立即退出"要这样写：先对所有句柄设取消，等调用线程返回，再关客户端。直接杀进程会留下半截文件，下次启动校验时会被清掉，但白下了一遍。

## 异常恢复

- 顶层返回 0 不代表每个文件都成功。批量结果逐项看 `ok`，失败项有 `code`、`code_name`、`phase`、`message`。
- 能否重试看错误码和 `retryable`。网络类一般可以；`StorageFailure`、`DiskFull` 重试没有意义，应该提示用户处理磁盘。
- 清单刷新失败不是致命错误。错误里会带 `local_revision`，旧缓存还能查、还能下，把刷新失败提示成非阻塞警告，别拦住启动。
- 缓存损坏（比如断电）时，删掉缓存目录重新打开客户端即可，下载好的文件不受影响。

## 缓存管理

- 缓存目录里是清单、种子文件和校验数据，会随使用增长，但比下载目录小得多。
- 清理时整个目录删掉就行，不要在客户端还开着的时候删。
- 一个进程一个客户端、一份缓存目录。多个实例共用同一目录没有做过验证，出了问题也不好排查。
- 缓存里的清单有有效期，过期后 SDK 会在下次需要时自动刷新，不需要启动器手动触发。

## 上传策略

下载和上传是两件事，SDK 的默认值是为了兼容早期接入，不是推荐值。

- 启动器应该显式传 `"upload_while_downloading": false`。这个开关为 false 时，只要有下载在进行，SDK 就硬阻断分片上传，不管网络是不是计费网络。握手、控制消息和元数据扩展仍然放行，否则下载会停住，所以"不上传"不等于链路上零字节。
- 这个开关不是上传总开关。要完全不做种，启动器就不能调用任何 `seed_*` 接口（`seed_torrent`、`seed_downloaded`、`seed_version`、`resume_seed`）。
- 要开启上传，先向用户说清楚：上传什么、限多少、怎么关。用户同意后再设 `upload_while_downloading: true` 或调用 `seed_*`。措辞可以参考[接入指南](/docs/sdk/integration#10-两种推荐配置与责任边界)里的那段。
- 限额用 `set_upload_limits` 设，单位是字节/秒和字节/日，0 表示不限。每日额度按 UTC 零点重置，国内用户看到的重置时间是早上 8 点，界面上最好写清楚。
- `seed_on_metered` 默认 false，计量网络下不做种。`detect_network_cost` 默认 true，但探测不一定准，别把它当安全边界。
- 文件校验通过不等于有权再分发。内容授权、EULA 风险由启动器自己评估，NodeStone 不替任何一方背书。

## SDK 版本兼容

- 原生接口有 ABI 版本号，当前是 0。打开客户端前对一下 `nodestone_abi_version()`，不匹配就直接报错，别硬调。
- Java 和 .NET 绑定跟核心库同版本发布，别混搭不同版本的程序集和动态库。预编译包的 `native.json` 里能核对。
- 升级前看 [SDK 的 Release Notes](https://github.com/NodeStoneDev/NodeStoneSDK/releases)；小版本之间接口一般不变，但默认值和错误码含义可能调整。
- 把用到的 SDK 版本写进启动器的关于页或诊断信息里，用户反馈问题时能省一轮来回。

## 自查清单

上线前过一遍：

- [ ] 只创建了一个客户端，退出时先取消再关闭
- [ ] 取消句柄按调用分配，调用返回后释放
- [ ] 批量结果逐项检查 `ok`，不是只看顶层返回码
- [ ] 进度回调里没有阻塞操作
- [ ] 路径是绝对路径，`target_path` 做过校验
- [ ] 默认配方下没有调用任何 `seed_*`
- [ ] 包里带了 libtorrent 运行时依赖和 `native.json`
- [ ] 清单刷新失败不会阻止启动
