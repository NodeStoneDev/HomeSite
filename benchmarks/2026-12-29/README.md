# 2026-12-29 测速原始数据

一台家用电脑上的一次实际运行，中国电信宽带，**没有开代理或 TUN**，直接连外网。客户端是 NodeStoneClient 0.5.3 Linux x64，官方源（`https://compass.nodest.one`），BT 相关功能按默认配置开启。

同一批命令在十分钟内跑完，期间没有其他大流量任务。这台机器没有做系统级限速或流量整形。

## 文件

| 文件 | 内容 |
| --- | --- |
| `m64.json` | 64 MiB 小样本，开启 P2P |
| `m64-off.json` | 同一小样本，`--peers off` |
| `full.json` | `minecraft-1.20-release` 完整下载结果 |

## 64 MiB 小样本

```bash
./nodestone matrix run minecraft-1.20-release \
  --work-dir /tmp/ns2/m64 --max-bytes 67108864 \
  --rounds 2 --sources both --level 32 --level 64 \
  --timeout 240 --out /tmp/ns2/m64.json
```

`matrix run` 把同一份文件分别用普通 HTTP 和 SDK 下载，每种配置跑 `--rounds` 轮，JSON 里记每轮的耗时，表里的数字是两轮里最好的一轮。

| 引擎 | 并行数 | 最好耗时 | 速率 | 另一轮 |
| --- | --- | --- | --- | --- |
| 普通 HTTP | 32 | 8.22 s | 7.79 MiB/s | 2.32 MiB/s |
| 普通 HTTP | 64 | 4.44 s | 14.43 MiB/s | 9.97 MiB/s |
| NodeStone SDK | 32 | 2.79 s | 22.97 MiB/s | 19.42 MiB/s |
| NodeStone SDK | 64 | 2.64 s | 24.25 MiB/s | 23.51 MiB/s |

关闭 P2P（`--peers off`）再跑一次，其余参数不变：

| 引擎 | 并行数 | 最好耗时 | 速率 | 另一轮 |
| --- | --- | --- | --- | --- |
| 普通 HTTP | 32 | 12.22 s | 5.24 MiB/s | 4.38 MiB/s |
| 普通 HTTP | 64 | 6.44 s | 9.94 MiB/s | 4.00 MiB/s |
| NodeStone SDK | 32 | 2.97 s | 21.58 MiB/s | 18.55 MiB/s |
| NodeStone SDK | 64 | 2.20 s | 29.06 MiB/s | 24.14 MiB/s |

所有格子都是 81/81 个文件成功，没有报错。

## 完整下载

```bash
./nodestone download minecraft-1.20-release \
  --download-dir /tmp/ns2/full --report /tmp/ns2/full.json
```

4143 个文件，948.9 MiB，0 个失败，`time` 显示 25.1 秒（约 37.8 MiB/s）。

## 怎么读这些数字

- 这是单机、单次、短时间的测试。同一格子的两轮就能差出三倍（普通 HTTP 32 并行：8.22 s 和 2.32 s），网络抖动比引擎差异大得多，所以只能看同一次运行里 SDK 和普通 HTTP 的相对位置。
- 小样本只有 64 MiB，BT 连接刚建立就结束了，P2P 的作用被低估。完整下载里大部分时间花在建立连接和首块上，速度也只代表这台机器。
- 来源是官方源加镜像，没有换过网络、没有换过时段。换一个运营商或者换个时间，结果可能完全不同。
- 想复现，把命令里的路径改掉，在同一台机器、同一时段跑一遍 `matrix run`，对比 `rows` 里的 `mib_per_second`。
