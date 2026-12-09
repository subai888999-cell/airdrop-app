# 空投 App

今日空投信息 App + 后台发布系统。**网页端 + SwiftUI 原生 App 两套前端**，零依赖 Node 后端。

---

## 快速开始

```bash
# 双击 启动.bat，或者：
node server.js
```

首次运行会自动生成示例数据（`data/db.json`）。

| 页面 | 地址 | 说明 |
|---|---|---|
| 首页 · 今日空投 | http://127.0.0.1:5178/ | 顶部统计 + 空投列表 |
| 详情页 | http://127.0.0.1:5178/detail?id=xxx | 3 步图文教程 + 领取 |
| 已领取 | http://127.0.0.1:5178/claimed | 本月已领数量 + 列表 |
| 我的 | http://127.0.0.1:5178/my | 注册登录 / 专属分享链接 / 通用链接框 |
| iOS 界面预览 | http://127.0.0.1:5178/preview | SwiftUI 布局 1:1 还原，可点 |
| **后台管理** | http://127.0.0.1:5178/admin | 口令 `admin888`，**前端不显示入口，只能地址栏进** |

手机看效果：电脑和手机连同一个 WiFi，打开 `http://电脑IP:5178`（服务默认监听 `0.0.0.0`，启动日志里会打印局域网地址）。

---

## 后台怎么用（7 步）

1. **填标题** —— 10 字以内最好，最多 20 字，右侧有字数统计
2. **换图标** —— 点「上传图标」选图，自动裁正方形 + 压到 256×256；也可以直接粘图片网址
3. **填预估奖励** —— 比如 `$20-$40`，首页「最高预估」自动取上限
4. **选标签** —— 下拉框：`可直接领` / `3分钟任务`
5. **填截止时间** —— 点日历选。到点后 App 自动显示「已过期」并沉到列表底部，不用手动删
6. **填教程** —— 一行一步：
   ```
   打开官方链接
   连接钱包
   点 Claim 领取
   ```
   想给某步加小字说明用 `|` 分隔：`连接钱包|用 MetaMask 连接`
7. **填官方链接** —— 项目方领取页地址

填完点 **发布**，App 首页刷新就能看到。

### 编辑 / 删除 / 置顶

- 改标题、换图标：右侧列表点「编辑」→ 改完 →「保存修改」，App 上立即生效；不换图标会保留原图
- 下架：表单里的「下架」开关（前台不显示，数据保留）；或点「删除」彻底移除
- 置顶：点「置顶」，跑到首页最上面

### 后台其它功能

| Tab | 作用 |
|---|---|
| 空投管理 | 发布 / 编辑 / 删除 / 置顶 / 下架 |
| 用户 | 注册用户列表、重置密码、复制分享链接、删除 |
| 设备访问 | 机型 / 系统 / IP / 地区 / 首次打开时间 / 注册状态 |
| 设置 | 「我的」页面的通用链接框（全站统一，改完立刻同步） |

---

## 目录结构

```
空投APP制作/
├── server.js              服务端（HTTP + REST API + 静态托管）
├── lib/
│   ├── auth.js            bcrypt 口令 / 会话 token / 校验
│   ├── geo.js             IP 归属地解析（带本地缓存）
│   └── push.js            空投预告生成 + 定时调度
├── 启动.bat
├── package.json
├── build.sh               Mac 上一键出 ipa
├── data/db.json           所有数据（首次启动自动生成）
├── public/                网页端
│   ├── index.html         首页
│   ├── detail.html        详情页
│   ├── claimed.html       已领取
│   ├── my.html            我的
│   ├── admin.html         后台管理
│   ├── devices.html       设备 UDID 清单（超级签用）
│   └── assets/            样式 + 各页面逻辑
├── ios/                   SwiftUI 原生工程（见下文）
├── preview/index.html     iOS 界面高保真预览
├── sign/                  超级签脚本 + 操作手册
├── scripts/               测试与巡检
└── docs/BUILD.md          出 IPA 的三条路
```

---

## 已实现的行为

- 首页顶部：日期 + 今日可领数量 + 今日最高预估奖励（都自动算，按未过期条目）
- 列表：置顶优先 → 未过期优先 → 发布时间倒序；过期条目灰显、标「已过期」、沉底
- 详情页：一句话介绍、预估奖励/截止时间/成本三宫格、3 步图文教程、跳官方页、我已领取
- 详情页底部固定安全提示：空投由项目方发放，本 App 仅提供信息，不保管资产，切勿透露助记词
- 已领取页：本月已领数量 + 领取时间列表，可撤销
- 后台：新增/编辑/删除/置顶/下架、图标上传压缩、口令保护、表单校验

---

## v2 新增

### 1. 注册体系（不强制登录）

- 打开 App 直接看首页，不登录也能浏览所有空投
- 底部 **3 个 Tab**：首页 / 已领取 / 我的
- 注册入口在「我的」：用户名 + 密码，**用户名 4-20 位字母数字且唯一，密码 ≥8 位字母+数字**
- 密码用 **bcrypt**（`$2b$10$`）加密存储
- 登录态 **7 天**（服务端会话表控制）
- 不做手机号 / 邮箱 / 验证码 / Apple ID
- 忘记密码 → 后台「用户」→「重置密码」，生成新密码转发给用户

| 接口 | 说明 |
|---|---|
| `POST /api/auth/register` | 注册，返回 token + user |
| `POST /api/auth/login` | 登录 |
| `POST /api/auth/logout` | 退出 |
| `GET /api/auth/me` | 当前用户 |
| `POST /api/auth/share` | 分享一次 → 开通提前推送 |

**分享 / 推送规则**

- 注册用户「我的」页有专属分享链接 `域名/s/<shareCode>`
- 点一次分享 → 开通「提前 1 小时」，每天 **08:00** 收到「明日空投预告」
- 没分享的注册用户 → 每天 **09:00** 收到「今日空投」
- 不做邀请奖励、不做返佣

实现：服务端到点生成摘要存 `db.digests`，iOS 用 `UNCalendarNotificationTrigger` 本地通知提醒（不依赖 APNs 证书）。

### 2. 采集（首次安装上报一次）

只采 5 个字段：**机型、系统版本、IP、IP 归属地区、首次打开时间**。

- iOS 用 `utsname` 拿硬件标识映射成 `iPhone 15 Pro` 这种可读机型
- IP 由服务端取，归属地走 ip-api.com 解析并缓存到 `data/geo-cache.json`，失败降级「未知」
- **不采**：定位、通讯录、相册、设备唯一标识、最后登录时间

### 3. 「我的」页面通用链接框

- 位置在注册框下方，**不管有没有注册都显示**
- 长方形框 + 右侧「一键复制」
- 后台「设置」里改，保存后立刻同步，**不用重新发版**
- 全局同一条；和「专属分享链接」是两回事

---

## 上传 GitHub 自动打包（不需要 Mac）

```bash
cd D:\空投APP制作

git add -A
git commit -m "feat: 空投 App 完整实现（网页端 + SwiftUI + 后台）"
git branch -M main
git remote add origin https://github.com/你的用户名/airdrop-app.git
git push -u origin main
```

推上去之后：

1. 仓库 → **Actions** 标签，`Build unsigned IPA` 自动开始（3-5 分钟）
2. 跑完点进去 → 页面底部 **Artifacts** → 下载 `AirdropApp-unsigned-ipa`
3. 解压得到 `AirdropApp-unsigned.ipa`

> **建议仓库设成 Public**：私有仓库的 macOS runner 按 10 倍消耗免费额度
> （2000 分钟/月 ≈ 只能跑 4 次），公开仓库完全免费。

---

## 部署到服务器

```bash
git clone 你的仓库地址
cd airdrop-app
npm install          # 装 bcryptjs
PORT=80 ADMIN_KEY=换成你的口令 node server.js
```

默认监听 `0.0.0.0:5178`。数据在 `data/db.json`，备份这个文件就行。

> **`bcryptjs` 是运行时依赖**。不跑 `npm install` 会降级到 Node 内置 scrypt ——
> 功能正常，但**已经用 bcrypt 存过密码的账号会登录失败**，所以务必装。

---

## iOS 原生版（SwiftUI）

```
ios/
├── AirdropApp.xcodeproj/          Xcode 工程（双击打开）
│   ├── project.pbxproj
│   └── xcshareddata/xcschemes/    CI 用的 shared scheme
└── AirdropApp/
    ├── AirdropApp.swift           入口 + 首次打开上报
    ├── Models.swift               数据模型 + 日期格式化
    ├── APIClient.swift            网络层 + 全局状态 AppModel
    ├── Theme.swift                配色 / 渐变 / 卡片样式
    ├── Components.swift           图标、标签、卡片、安全提示条
    ├── DeviceInfo.swift           机型识别（iPhone 15 Pro 这种）
    ├── Notify.swift               本地通知（8:00 / 9:00）
    ├── Views/
    │   ├── HomeView.swift         今日空投 + RootView（3 Tab）
    │   ├── DetailView.swift       详情页
    │   ├── ClaimedView.swift      已领取
    │   ├── MyView.swift           我的 + 注册登录
    │   ├── SettingsView.swift     服务器地址
    │   └── AdminView.swift        管理功能（已无前台入口，代码保留）
    ├── Assets.xcassets/           AppIcon（1024）+ AccentColor
    └── Info.plist
```

**部署目标 iOS 16.0**，纯 SwiftUI + async/await，无第三方依赖。

### 先看效果

```
http://127.0.0.1:5178/preview        电脑
http://电脑局域网IP:5178/preview     手机（同一个 WiFi）
```

`preview/index.html` 是 SwiftUI 布局的 1:1 还原——颜色/圆角/字号/间距全部取自 `Theme.swift`，带 iPhone 外框、状态栏、灵动岛、Home Indicator，可以点。

### 出包与超级签

| 文件 | 用途 |
|---|---|
| [`.github/workflows/ios.yml`](.github/workflows/ios.yml) | GitHub Actions 出未签名 ipa |
| [`build.sh`](build.sh) | Mac 上一条命令出包（可接签名 + OTA 页） |
| [`sign/resign.ps1`](sign/resign.ps1) / [`sign/resign.sh`](sign/resign.sh) | zsign 重签 |
| [`sign/mkota.ps1`](sign/mkota.ps1) | 生成 OTA 安装页 + manifest.plist |
| `/udid.mobileconfig` + `/udid` | 收 UDID，落地 `data/devices.json` |

完整流程见 [`sign/README.md`](sign/README.md)，三条出包路线见 [`docs/BUILD.md`](docs/BUILD.md)。

**超级签一句话版**：GitHub 出未签名 ipa → 用开发者证书 + 含设备 UDID 的 Ad Hoc 描述文件重签 → 放 https 站点，用户 Safari 打开 `/ota/` 安装。一个开发者账号每年最多 100 台设备。

### 改 App 图标

```bash
python tools/make_icon.py     # 重新生成 1024 图标 + 网页 favicon
```

---

## 测试

```bash
node scripts/check-all.js            # 全面巡检：205 项
node scripts/smoke.js                # 接口回归：24 项
node scripts/verify-requirements.js  # 原始需求：34 项
node scripts/verify-v2.js            # 新增三项：31 项
```
