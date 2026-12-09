# 下载器实测记录

日期：2026-12-09

环境：

- Windows，Electron 40.10.6
- 下载引擎：aria2c 1.37.0（本仓库 `resources/bin/aria2c.exe`）
- 本地 HTTP Range 服务 + 本地 BitTorrent tracker + aria2 seeder
- 默认 1440×900 窗口

## 1. HTTP 大文件

- URL：本地 `test.bin`，60 MB
- 结果：下载完成，`62,914,560` 字节，与源文件一致
- 截图：`docs/gamevault-downloads.png`

## 2. thunder:// 链接

- 链接：`thunder://` + Base64(`AA` + 本地 HTTP URL + `ZZ`)
- 结果：解码为 HTTP 后下载完成，`62,914,560` 字节
- 说明：只做 Base64 解码，不包含任何迅雷 SDK/客户端逻辑

## 3. BT 种子（.torrent）

- 方式：本地 tracker + Range HTTP web seed
- 文件：`bt-test.bin`，20 MB
- 结果：下载完成，`20,971,520` 字节
- SHA-256：`CD52D81E25F372E6FA4DB2C0DFCEB59862C1969CAB17096DA352B34950C973CC`
- 与源文件哈希一致
- 截图：`docs/gamevault-bt-complete.png`

## 4. 磁力链接

- 方式：本地 tracker + aria2 seeder（`bt-test.bin`，20 MB）
- 结果：先取 metadata，再下载数据，完成 `20,971,520` 字节
- SHA-256：与源文件一致
- 截图：`docs/gamevault-magnet.png`
- 截图时状态：18 MB / 20 MB，速度约 2.1 MB/s（已限速 2 MB/s，aria2 有少量浮动）

## 5. 多任务 + 并发限制

- 任务：`a.bin`（20 MB）、`b.bin`（20 MB）、`bt-test.torrent`（20 MB）
- 限速：2 MB/s
- 同时下载：2
- 结果：前两个 HTTP 任务同时下载，BT 任务排队；完成后 BT 任务自动开始
- 截图：`docs/gamevault-multitask.png`

## 6. 限速

- 全局限速通过 aria2 `max-overall-download-limit` 设置
- 2 MB/s 下，两个 HTTP 任务各约 0.5 MB/s；单磁力任务约 2.1 MB/s
- UI：下载抽屉顶部「限速」「同时下载」下拉框

## 7. 任务级限速

- 两个 20 MB HTTP 任务
- 全局限速：5 MB/s
- 第一个任务单独限速：1 MB/s，第二个跟随全局
- 结果：第一个约 0.85 MB/s，第二个约 3.5 MB/s
- 截图：`docs/gamevault-task-limit.png`
- 说明：任务级限速通过 aria2 `changeOption` 的 `max-download-limit` 设置，与全局限速同时生效

## 8. 下载完成自动安装

### zip

- 文件：`GameDemo.zip`，10 MB
- 设置：开启「完成后自动安装」
- 结果：下载完成后自动解压到 `Installed/GameDemo/`，包含 `GameDemo.bin`（10,485,760 字节）和 `readme.txt`

### 7z

- 文件：`GameDemo7z.7z`，5 MB
- 结果：下载完成后用 `resources/bin/7zr.exe` 自动解压，得到 `GameDemo7z.bin`（5,242,880 字节）
- 截图：`docs/gamevault-auto-install.png`

> `.exe` / `.msi` 的“自动安装”是调用系统默认方式启动安装程序；`.rar` 暂不支持，`7zr` 只处理 `.7z`。

## 说明

以上 BT/磁力测试使用本地 tracker 与 seeder，验证的是协议/引擎链路；公网磁力的实际速度取决于做种者、tracker、DHT、端口与运营商网络，不能保证达到本地测试速度。
