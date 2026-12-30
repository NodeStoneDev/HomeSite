---
title: 五分钟快速开始
description: 用 NodeStone SDK 下载第一个文件。Java、.NET、C ABI 各一份最小代码。
---

这一页给三种语言的最小示例，都只做一件事：下载 Mojang 的版本清单文件。跑通之后换成自己的文件列表就行。示例里的 API 名字与当前 SDK（0.5.x）一致，完整接口见[接入指南](/docs/sdk/integration)。

## 准备

1. **一份预编译包**。到 [NodeStoneSDK 的 Releases](https://github.com/NodeStoneDev/NodeStoneSDK/releases) 下载对应平台的压缩包：

   | 用法 | 包名 |
   | --- | --- |
   | C ABI | `nodestone-sdk-native-<版本>-<平台>`，含 `include/nodestone/nodestone.h`、`lib/`（Linux/macOS 的核心库，Windows 的导入库）和 `bin/`（仅 Windows 的 DLL） |
   | Java | `nodestone-sdk-java-<版本>-<平台>`，含 `nodestone-sdk-<版本>.jar`、JNI 库和核心动态库（都在包根目录） |
   | .NET | `nodestone-sdk-dotnet-<版本>-<平台>`，含 `lib/netstandard2.0/Nodestone.Sdk.dll` 和 `bin/` 下的核心动态库 |

   每个包里都有头文件或程序集、运行时依赖、`sha256sums.txt` 和 `native.json`（版本与文件清单）。想自己编译，看[构建指南](/docs/sdk/internals/building)。

2. **两个空目录**：缓存目录放清单、种子和校验数据，下载目录放文件本身。两者分开，清理缓存时才不会误删下载好的文件。

3. **一个清单源**。不自己部署的话，用官方源：

   ```json
   {
     "namespace": "minecraft",
     "urls": ["https://compass.nodest.one"],
     "keys": ["RWSDsxUzF3dwx5sVM6sxlIE1S2HzTJtaOtEOSKQiX6ArWc7u3hcDcaTk"]
   }
   ```

## 先看一份配置

三种语言最终都会把同样的 JSON 交给 SDK，差别只在怎么拼出来：

```json
{
  "cache_dir": "/home/you/.cache/nodestone",
  "download_dir": "/home/you/downloads",
  "providers": [
    {
      "namespace": "minecraft",
      "urls": ["https://compass.nodest.one"],
      "keys": ["RWSDsxUzF3dwx5sVM6sxlIE1S2HzTJtaOtEOSKQiX6ArWc7u3hcDcaTk"]
    }
  ],
  "options": {
    "enable_peers": true,
    "enable_web_seeds": true,
    "enable_trackers": true,
    "enable_dht": true,
    "enable_lsd": true,
    "nat_traversal": "auto",
    "upload_policy": {
      "seed_on_metered": false,
      "upload_while_downloading": false,
      "detect_network_cost": true
    }
  }
}
```

`upload_while_downloading` 的出厂默认是 `true`，为的是兼容早期接入；示例里显式写 `false`，表示下载时不上传分片。这是默认配方的全部要求，原因见[上传策略](/docs/sdk/launcher-notes#上传策略)。

## Java

仓库里的同一份代码在 [bindings/java/examples/MinimalDownload.java](https://github.com/NodeStoneDev/NodeStoneSDK/blob/main/bindings/java/examples/MinimalDownload.java)。

```java
import io.nodestone.sdk.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Map;

public class MinimalDownload {
    public static void main(String[] args) throws Exception {
        Path cacheDir = Paths.get("cache").toAbsolutePath();
        Path downloadDir = Paths.get("downloads").toAbsolutePath();
        Files.createDirectories(cacheDir);
        Files.createDirectories(downloadDir);

        String url = "https://piston-meta.mojang.com/mc/game/version_manifest_v2.json";

        try (NodestoneClient client = NodestoneClient.create(
                Provider.minecraft(), cacheDir, downloadDir, Options.builder().build())) {
            BatchResult batch = client.downloadFiles(
                    List.of(FileRequest.of(url)),
                    progress -> {
                        System.out.println(progress.filesDone() + "/" + progress.filesTotal()
                                + "  " + Math.round(progress.fraction() * 100) + "%");
                        return true; // 返回 false 中止下载
                    });

            for (FileResult file : batch.files()) {
                System.out.println(file.nsfid() + " -> " + file.localPath());
            }
            for (Map.Entry<String, ErrorCode> failure : batch.failures().entrySet()) {
                System.out.println("失败 " + failure.getKey() + ": " + failure.getValue());
            }
        }
    }
}
```

编译和运行（路径和 `<版本>` 换成自己解压出来的实际值，例如 `nodestone-sdk-0.5.3.jar`）：

```bash
javac -cp nodestone-sdk-<版本>.jar MinimalDownload.java
java -Dnodestone.jni.path=/path/to/libnodestone_jni.so \
     -cp "nodestone-sdk-<版本>.jar:." MinimalDownload
```

`nodestone.jni.path` 指向 JNI 库本身；不设的话 SDK 会依次尝试 `java.library.path` 和几个常见位置。Windows 上类路径分隔符是 `;`，库文件名是 `nodestone_jni.dll`。JNI 库加载时会去找同目录下的核心动态库，所以两者放在一起。

## .NET

仓库里的同一份代码在 [bindings/dotnet/Nodestone.Sdk.Example](https://github.com/NodeStoneDev/NodeStoneSDK/tree/main/bindings/dotnet/Nodestone.Sdk.Example)，可以直接 `dotnet run`。

自己新建一个控制台项目（`Nodestone.Sdk` 是 `netstandard2.0` 程序集，.NET Framework 4.7.2+ 或 .NET 6+ 的项目都能引用；仓库示例用 `net8.0`），引用 `Nodestone.Sdk`：直接用包里的 `lib/netstandard2.0/Nodestone.Sdk.dll`，或者引用仓库里的 `bindings/dotnet/Nodestone.Sdk/Nodestone.Sdk.csproj`。

```csharp
using System;
using System.Collections.Generic;
using System.IO;
using Nodestone;

string cacheDir = Path.Combine(Directory.GetCurrentDirectory(), "cache");
string downloadDir = Path.Combine(Directory.GetCurrentDirectory(), "downloads");
Directory.CreateDirectory(cacheDir);
Directory.CreateDirectory(downloadDir);

const string url = "https://piston-meta.mojang.com/mc/game/version_manifest_v2.json";

using NodestoneClient client = NodestoneClient.Create(
    Provider.Minecraft(),
    cacheDir,
    downloadDir,
    new NodestoneOptions { MaxWebSeedConnections = 64 });

BatchResult batch = client.DownloadFiles(
    new[] { new FileRequest(url) },
    (sender, e) =>
    {
        Console.WriteLine($"{e.Progress.FilesDone}/{e.Progress.FilesTotal}  {e.Progress.Fraction:P0}");
        return true; // 返回 false 中止下载
    });

foreach (FileResult file in batch.Files)
{
    Console.WriteLine($"{file.Nsfid} -> {file.LocalPath}");
}

foreach (KeyValuePair<string, ErrorCode> failure in batch.Failures)
{
    Console.WriteLine($"失败 {failure.Key}: {failure.Value}");
}
```

运行前让加载器找得到原生库：把包里的 `bin/`（Windows 是 `nodestone.dll` 等，Linux 是 `libnodestone.so`、`libnodestone.so.0` 及 libtorrent 等依赖，macOS 是 `libnodestone.dylib`）复制到应用输出目录，或者设置 `NATIVE_DLL_SEARCH_DIRECTORIES` 指向它。Linux 也可用 `LD_LIBRARY_PATH`，macOS 用 `DYLD_LIBRARY_PATH`，Windows 用 `PATH`；`PATH` 在 Linux/macOS 上对 .NET 的 P/Invoke 查找不生效。`NODESTONE_NATIVE_DIR` 只在仓库内 smoke 项目构建时由 csproj 读取，运行时不会查找它。

```bash
dotnet run
```

## C ABI

C 语言接入需要自己拼两份 JSON：客户端配置和操作。示例省略了 JSON 转义，真实项目请用现成的 JSON 库生成。

```c
#include <nodestone/nodestone.h>
#include <stdio.h>
#include <string.h>

static void on_progress(void *user, const char *progress_json) {
    (void)user;
    if (strstr(progress_json, "\"terminal\":true") != NULL)
        fputs("last progress frame\n", stdout);
}

int main(void) {
    const char *config =
        "{"
        "\"cache_dir\":\"cache\","
        "\"download_dir\":\"downloads\","
        "\"providers\":[{"
        "  \"namespace\":\"minecraft\","
        "  \"urls\":[\"https://compass.nodest.one\"],"
        "  \"keys\":[\"RWSDsxUzF3dwx5sVM6sxlIE1S2HzTJtaOtEOSKQiX6ArWc7u3hcDcaTk\"]"
        "}],"
        "\"options\":{"
        "  \"enable_peers\":true,\"enable_web_seeds\":true,\"enable_trackers\":true,"
        "  \"enable_dht\":true,\"enable_lsd\":true,\"nat_traversal\":\"auto\","
        "  \"upload_policy\":{\"seed_on_metered\":false,"
        "                      \"upload_while_downloading\":false,"
        "                      \"detect_network_cost\":true}"
        "}"
        "}";

    char *error = NULL;
    nodestone_client *client = nodestone_client_open(config, &error);
    if (client == NULL) {
        fprintf(stderr, "open failed: %s\n", error ? error : "(no detail)");
        nodestone_string_free(error);
        return 1;
    }

    const char *op =
        "{\"op\":\"download_files\",\"args\":{\"requests\":[{"
        "\"nsfid_or_url\":\"https://piston-meta.mojang.com/mc/game/version_manifest_v2.json\""
        "}]}}";

    nodestone_cancel *cancel = nodestone_cancel_new();
    char *out = NULL;
    int32_t rc = nodestone_client_call(client, op, on_progress, NULL, NULL, cancel, &out);
    nodestone_cancel_free(cancel);

    if (rc != 0) {
        fprintf(stderr, "call failed: %s\n", out ? out : "(no detail)");
    } else {
        /* out 里有 results 数组，逐项看 ok 字段；顶层 rc 为 0 不代表每个文件都成功。 */
        puts(out);
    }

    nodestone_string_free(out);
    nodestone_client_close(client);
    return rc != 0;
}
```

```bash
cc minimal.c -I/path/to/include -L/path/to/lib -lnodestone -o minimal
LD_LIBRARY_PATH=/path/to/lib ./minimal
```

运行时要让加载器找到核心库：Linux 用 `LD_LIBRARY_PATH`（或在链接时加 `-Wl,-rpath,<lib 目录>`），macOS 用 `DYLD_LIBRARY_PATH`，Windows 把 `bin` 加入 `PATH`。核心库自己用 RPATH/`@loader_path` 找同目录的依赖库。

`out` 里的 `results` 每项带 `ok`；`ok:false` 时看 `code`、`code_name`、`phase` 和 `message`。只要核心产出了批量结果，`nodestone_client_call` 就返回 0，逐项检查是调用方的责任。

## 一次下载经过哪些步骤

```
加载动态库 → 打开客户端（配置） → 同步清单 → 发起下载 → 收进度 → 校验 → 拿结果
```

| 步骤 | 做了什么 | 失败时怎么办 |
| --- | --- | --- |
| 加载动态库 | 按平台找核心库和 JNI/托管程序集 | 检查路径和运行时依赖，`ldd`/`otool -L` 看缺什么 |
| 打开客户端 | 解析配置、建缓存目录、检查 ABI 版本 | 配置错误直接返回错误 JSON，不要重试同一份配置 |
| 同步清单 | 拉取签名清单并校验，过期自动刷新 | 网络不通可以先用旧缓存继续，见[接入指南](/docs/sdk/integration) |
| 发起下载 | 建任务，按来源调度 HTTP 镜像、官方源和 BT | 单个文件失败不影响批次里的其他文件 |
| 收进度 | `scope:"file"` 报单项，`scope:"batch"` 报整批，最后一帧带 `terminal:true` | 进度回调里不要做耗时操作 |
| 校验 | 直链按清单哈希核对，种子按 BitTorrent v2 分块校验 | 校验失败的文件看 `files_verified` 与失败列表 |
| 拿结果 | 批量结果逐项给出本地路径、来源和错误码 | 顶层成功也要逐项看 `ok` |

**取消**：界面上的取消按钮调 `nodestone_cancel_cancel()`；Java 让进度回调返回 `false`，.NET 让进度回调返回 `false`，或把 `CancellationFlag` 作为 `DownloadFiles`/`FetchFiles` 的 `cancel` 参数传入并在需要时调用 `Cancel()`。当前调用以 `Cancelled`（33）返回，已经写完的文件不会回滚。取消句柄要在调用返回后再释放。

**重试**：是否重试看错误码和 `retryable`。网络类错误一般可重试；`StorageFailure`（40）、`DiskFull`（45）这类本地问题再试也没用。分类细节见[接入指南](/docs/sdk/integration)。

## 接下来

- [接入指南](/docs/sdk/integration)：接口、错误码、批量语义。
- [启动器接入注意事项](/docs/sdk/launcher-notes)：打包、路径、进度映射、取消与恢复。
- [做种与上传](/docs/sdk/seeding)：上传限额、每日额度、种子文件。

跑完示例可以到 [NodeStoneSDK 的 Issues](https://github.com/NodeStoneDev/NodeStoneSDK/issues) 反馈问题，文档里找不到的接口也欢迎提。
