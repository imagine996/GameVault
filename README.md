# GameVault

<p align="center">
  <img src="docs/gamevault-icon.png" width="128" alt="GameVault" />
</p>

<p align="center">
  <b>Windows 桌面游戏库 · 下载管理 · 游戏发现</b><br/>
  把本地游戏、下载任务和想玩的游戏放在一个客户端里。
</p>

<p align="center">
  <a href="https://github.com/imagine996/GameVault/releases"><b>⬇ 前往 Releases 下载最新版</b></a>
</p>

---

## GameVault 是什么

GameVault 是一个 Windows 桌面客户端，用来：

- 管理电脑里已经安装的游戏
- 添加磁力、BT、HTTP 下载任务
- 浏览游戏、查看配置要求和正版购买入口
- 记录游戏时长和最近游玩
- 统一管理下载限速、自动安装和托盘行为

它**不内置游戏资源**，也不提供盗版下载地址。  
你可以添加自己的本地游戏、合法文件直链、磁力或 BT 种子。

## 下载与安装

1. 打开 [Releases](https://github.com/imagine996/GameVault/releases)
2. 下载最新的 `GameVault-Setup-x.x.x.exe`
3. 双击安装
4. 从桌面或开始菜单启动

如果 Releases 里还没有安装包，说明当前版本尚未发布。

> 当前安装包没有代码签名。Windows 可能提示“未知发布者”，点击“更多信息 → 仍要运行”即可。

## 主要功能

### 首页

- 继续上次玩的游戏
- 最近游玩快速启动
- 为你推荐
- 游戏时间摘要

### 游戏库

- 自动识别本机已安装游戏
- 查看游戏信息、最近运行和游玩时长
- 点击即可启动游戏
- 支持键盘左右切换

### 发现游戏

- 68 款精选游戏，覆盖 2020–2026
- 按类型、年份筛选
- 查看游戏简介、最低/推荐配置
- 正版购买入口
- 添加本地安装包
- 社区资源共享：登录后可分享网盘页面，获取后可评价「有用 / 避坑」

### 下载管理

- HTTP / HTTPS
- 磁力链接 / BT
- `thunder://` 链接
- 全局限速和单任务限速
- 同时下载数设置
- 暂停、继续、移除
- 下载完成后自动安装
- 自动删除已解压压缩包

### 设置

- 开机启动
- 下载时阻止电脑休眠
- 关闭窗口时最小化到托盘或退出
- 自动删除压缩包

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

## 系统要求

- Windows 10 / 11 64 位
- 建议 8GB 以上内存
- 游戏封面和截图需要联网加载

## 常见问题

### 为什么网盘分享链接下载出来是一个很小的文件？

网盘分享页是网页，不是文件直链。  
GameVault 不会解析或绕过网盘权限。请先用网盘客户端转存/下载，或获取真实文件直链后再添加。

### 磁力一直显示“查找节点”？

磁力需要找到可用节点才能获取种子元数据。  
如果 20 秒内没有结果，客户端会提示“获取超时：没有找到可用节点”。这通常表示种子没有做种、Tracker 失效或被网络阻断。

### 为什么下载速度慢？

速度取决于资源来源、做种人数、Tracker、网络环境和服务端限速。  
可以在下载页调整全局限速或单任务限速。

### 云存档和修改器呢？

当前版本尚未接入，界面会显示“未启用”。

### 怎么更新？

后续版本会通过 GitHub Releases 发布。  
下载新的安装包覆盖安装即可，本地游戏库和设置会保留。

## 数据与隐私

- 游戏库、下载设置保存在本机
- 不需要注册账号即可使用
- 发现页封面、截图和评分来自 IGDB
- GameVault 只管理链接和本地文件，不托管游戏文件

## 许可证

本项目采用 **PolyForm Noncommercial License 1.0.0**：

- 允许个人学习、研究、测试和爱好项目使用
- 允许修改和分发，但必须保留许可证
- **禁止商业用途**
- 商业授权请通过仓库 Issue 联系作者

完整条款见 [LICENSE](LICENSE)。

---

<p align="center">
  <a href="https://github.com/imagine996/GameVault/releases">下载最新版本</a>
  ·
  <a href="https://github.com/imagine996/GameVault/issues">反馈问题</a>
</p>
