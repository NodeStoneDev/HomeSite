# 2026-12-29 测速记录

用 NodeStoneClient 0.5.3（链接的 SDK 0.5.2）在本人电脑上跑的一组数据，首页「实测数据」一节引用的就是这里的结果。

## 环境

- CachyOS，内核 7.4.0-3-cachyos
- Intel Xeon E5-2682 v4，4 核，15 GiB 内存
- 机器经本地代理（TUN 模式）出网，测速时没有连上 BT 节点
- 清单修订 14，来源为官方源和 BMCLAPI 镜像

## 1. 完整版本下载

命令：

```sh
nodestone download minecraft-1.20-release
```

结果：4143 个文件，948.9 MiB，15.8 秒，0 失败。终端进度最后停在 71.1 MiB/s。
原始报告见 `download-report.json`。

## 2. 对照矩阵（64 MiB 抽样）

命令：

```sh
nodestone matrix run minecraft-1.20-release \
  --max-bytes 67108864 --rounds 2 --sources both --level 32 --level 64
```

语料是 81 个文件共 64 MiB，两轮取最好：

| 格子 | 速率 | 耗时 |
| --- | --- | --- |
| plain-32-both | 62.63 MiB/s | 1.0 s |
| plain-64-both | 51.41 MiB/s | 1.2 s |
| ns-32-both | 33.37 MiB/s | 1.9 s |
| ns-64-both | 36.74 MiB/s | 1.7 s |

`plain` 是普通 HTTP 并发下载，`ns` 是 NodeStone SDK。完整输出见 `matrix-64mib.txt` 和 `matrix-64mib.json`。

## 3. 8 MiB 抽样，全部 24 个格子

命令：

```sh
nodestone matrix run minecraft-1.20-release \
  --max-bytes 8388608 --rounds 1
```

18 个文件共 8 MiB，单轮。输出见 `matrix-8mib.txt`，报告见 `matrix-8mib.json`。

## 4. 节点开关

`ns-64-both`，64 MiB，两轮：

- `--peers on`：34.01 MiB/s
- `--peers off`：33.42 MiB/s

差别在噪声范围内，这台机器上没有节点可用。

## 结论

- 没有节点参与时，SDK 比普通 HTTP 并发慢。多出来的开销在清单校验、哈希核对和 libtorrent 上。
- 有节点的网络下能快多少，这台机器测不出来。
- 这些都是单机、单次的数据，换网络会变。
