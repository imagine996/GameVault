# GameVault

> 一个面向 Windows 的桌面游戏库与下载客户端。  
> 使用 Electron + React 构建，下载交给开源 aria2。

<p align="center">
  <img src="docs/gamevault-icon.png" width="120" alt="GameVault icon" />
</p>

<p align="center">
  <a href="#功能">功能</a> ·
  <a href="#截图">截图</a> ·
  <a href="#快速开始">快速开始</a> ·
  <a href="#技术栈">技术栈</a> ·
  <a href="#数据与版权">数据与版权</a>
</p>

GameVault 是一个本地优先的游戏库客户端：

- 首页是启动中心
- 游戏库是管理中心
- 发现页是探索中心
- 下载统一走顶部下载入口
- 设置统一管理启动、下载、窗口和安装行为

不使用迅雷客户端、迅雷 SDK 或任何迅雷二进制。BT / 磁力 / HTTP 下载由开源 **aria2** 完成。

## 功能

### 首页

- 继续游戏主视觉
- 最近游玩快速启动
- 为你推荐
- 游戏时间摘要（真实本地数据）
- 下载入口统一在顶部

### 游戏库

- 读取本机真实游戏数据
- 导入目标软件 `app-v2.db` 与 `.xlasgame-install-manifest.json`
- 检查游戏是否真实安装
- 启动游戏并累计本次运行时长
- 实际记录最近运行时间
- 全屏游戏背景、底部封面条、左右键切换

### 发现游戏

- 68 款精选游戏，覆盖 2020–2026
- 按类型、年份筛选
- 热度 / 新作 / 评分排序
- 应用内游戏详情页
- IGDB 评分与截图
- 最低 / 推荐配置要求
- 正版购买入口
- 添加本地安装包

### 下载管理

- HTTP / HTTPS
- 磁力链接 / BitTorrent
- `thunder://` 转 HTTP
- 全局限速
- 每个任务独立限速
- 同时下载数
- 暂停 / 继续 / 移除 / 打开文件夹
- 下载完成后自动安装
- 自动删除已解压压缩包
- 识别网盘分享页，避免下载成 HTML

### 设置

- 开机启动
- 下载中电脑不休眠
- 关闭窗口：最小化到托盘 / 退出
- 自动删除压缩包
- 设置持久化到 `userData/settings.json`

### 其他

- 无边框窗口和自定义窗口控制
- 深色黄铜主题
- 系统托盘
- 应用图标
- 本地优先，不依赖云端才能启动

## 截图

| 首页 | 游戏库 |
|---|---|
| ![首页](docs/gamevault-home.png) | ![游戏库](docs/gamevault-library.png) |

| 发现游戏 | 游戏详情 |
|---|---|
| ![发现游戏](docs/gamevault-discover.png) | ![游戏详情](docs/gamevault-discover-detail.png) |

| 下载管理 | 设置 |
|---|---|
| ![下载管理](docs/gamevault-downloads.png) | ![设置](docs/gamevault-settings.png) |

## 快速开始

需要：

- Windows 10/11
- Node.js 20+
- pnpm

```bash
pnpm install --node-linker=hoisted
pnpm dev
```

如果 Electron 二进制没有下载：

```bash
node node_modules/electron/install.js
```

构建：

```bash
pnpm build
```

运行构建产物：

```bash
node_modules/electron/dist/electron.exe .
```

## 技术栈

- Electron 40
- electron-vite 5
- Vite 7
- TypeScript
- React 19
- aria2c 1.37.0（sidecar）
- 7zr（压缩包解压）
- Cloudflare Worker + D1（配套后端，独立维护）

## 项目结构

```text
src/
├─ main/          Electron 主进程、下载管理器、设置、游戏库
├─ preload/       contextBridge API
└─ renderer/      React 界面、发现页、游戏库、设置页
resources/
├─ bin/           aria2c、7zr
├─ icon.png
├─ icon.ico
└─ tray-icon.png
docs/             截图与设计记录
```

后端服务单独维护，不包含在本仓库中。

## 数据与版权

- 游戏库实际数据来自本机安装记录
- 发现页封面、截图和评分来自 IGDB
- 封面与截图版权归原发行商所有
- 本项目仅用于本地游戏库与下载管理
- 请只下载你有权使用的资源
- 网盘分享页不是文件直链，客户端不会解析或绕过网盘权限

IGDB 数据源集中在：

```text
src/renderer/src/data/source.ts
```

切换图片地址、封面尺寸、评分映射时只改这个文件。

## 许可证

本项目采用 **PolyForm Noncommercial License 1.0.0**。

- 允许个人学习、研究、测试、爱好项目等非商业用途
- 允许修改和分发，但必须保留许可证与 Required Notice
- **禁止任何商业用途**
- 商业授权需要单独获得许可；如需商用，请通过仓库 Issue 联系作者

完整条款见 [LICENSE](LICENSE)。

> 注意：这是一个 **source-available / 非商业** 许可证，不是 OSI 定义下的开源许可证。源码公开，但商业使用受限。
