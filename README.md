<p align="center"><img src="resources/tray-icon.png" width="76" alt="GameVault"></p>

<h1 align="center">GameVault 游戏管家</h1>
<p align="center">把散落在电脑里的游戏放进同一个游戏库。想玩就打开，想换个玩法就看看 MOD 合集。</p>
<p align="center"><strong><a href="https://github.com/imagine996/GameVault/releases/download/v0.0.4/GameVault-v0.0.4-Windows-x64.zip">下载 v0.0.4 · Windows 64 位 ZIP</a></strong>　 · 　<a href="https://github.com/imagine996/GameVault/releases/latest">最新版本与更新说明</a>　 · 　<a href="https://github.com/imagine996/GameVault/issues">反馈问题</a></p>

![GameVault 个人中心，显示最近游玩、收藏与常用功能，图中为示例数据](docs/profile-preview.jpg)

## 第一次使用

1. **下载并解压**　把上方 ZIP 完整解压到新文件夹，例如 `D:\GameVault`。不要在压缩包里直接运行。
2. **打开 GameVault.exe**　本机游戏管理无需注册。第一次打开时，选择「导入 Steam 游戏」或「添加本地游戏」。
3. **选一款游戏开始玩**　在游戏库点「启动游戏」。默认会最小化窗口，想保留窗口可在设置里关闭。

从 v0.0.3 更新时，请先在系统托盘退出旧版，再解压新版。游戏文件不用搬家。当前版本未做 Windows 代码签名，请使用本仓库的 [Releases](https://github.com/imagine996/GameVault/releases) 下载并核对 SHA-256。下载列表里的 Source code 是给开发者的源码。

## 想做什么，就从这里开始

| 我想… | 在哪里操作 |
| --- | --- |
| 把装在多个盘里的游戏放到一起 | **游戏库** → 导入 Steam，选择 Steam 或 SteamLibrary 文件夹。其他游戏可手动选择启动程序 |
| 给游戏换个玩法 | **MOD 中心** → 选游戏 → 浏览 MOD 或 MOD 合集，再点喜欢的网盘 |
| 直接启动已经配置好的 MOD | **游戏库** → 更多操作 → 关联 MOD 启动器。下次点「启动 MOD」 |
| 在换电脑或装 MOD 前留一份存档 | **存档与时长** → 备份存档文件夹，选择另一处保存位置 |
| 看本周有哪些优惠 | **商店** → 查看 Steam 特惠、Epic 限免，在官方商店确认领取 |
| 发现新游戏、找人讨论 | **发现** 里可以收藏想玩的游戏，**社区** 里可以读资讯、发评测、回帖 |
| 查看下载和审核进度 | **下载** 里管理任务和限速，右上角铃铛查看最近通知 |
| 找回收藏、帖子或分享 | **右上角头像** → 个人中心，查看游戏记录、收藏、分享、互动和备份 |

## 从单个 MOD 到整套合集

![从本机游戏进入 MOD 专区，图中为示例游戏库](docs/modcenter-preview.jpg)

支持百度网盘、夸克网盘、迅雷网盘和 Nexus Mods 官网入口。点击网盘名称会打开原分享链接，请按作者说明下载、检查游戏版本和前置要求。合集提供项目清单，安装前建议先备份存档。只运行你信任的启动程序。

## 哪些数据跟着账号走？

- **留在本机**　游戏目录、收藏、下载任务和存档备份。个人中心显示最近 20 次在本机完成的备份位置。
- **登录后使用**　发布资源、参与讨论、查看个人互动。点击「同步本机时长」后，游戏名称、编号和累计时长会上传到当前账号。换电脑登录后点「查看账号记录」。
- **平台记录**　通过 Steam 启动的游戏，平台时长请在 Steam 查看。限免时间、价格和地区以官方商店为准。

GameVault 不托管游戏或 MOD 文件。请仅分享有权发布的内容。

## 开源与许可

这里提供 Windows 客户端源码。使用 Node.js 22 和 npm 安装依赖后，运行 `npm run dev` 开发，或运行 `npm run build` 构建。

本项目采用 [PolyForm Noncommercial 1.0.0](LICENSE)，仅限非商业用途。参见 [第三方组件说明](THIRD_PARTY_NOTICES.md)。
