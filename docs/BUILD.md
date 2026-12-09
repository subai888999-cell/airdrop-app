# 出 IPA 的三条路

先说清楚一件事：

> **IPA = 编译 + 签名，两步都要特定条件，缺一不可。**
>
> - **编译**必须 macOS + Xcode。Windows / Linux 上没有 Apple 的工具链，`xcodebuild` 装不了、模拟不了、也跑不了。
> - **签名**必须有你的 Apple 开发者证书（.p12）+ 包含目标设备 UDID 的描述文件。

所以在这台 Windows 机器上点一下出一个 IPA 这件事，物理上做不到。但除了"编译"这一步，其它全部已经自动化好了——你只要给它一台能跑 Xcode 的机器。

---

## 路线对比

| | GitHub Actions | 借/租一台 Mac | 第三方签名平台 |
|---|---|---|---|
| 花钱 | 免费（公开仓库无限，私有仓库每月 2000 分钟） | 借：0；云 Mac：约 $30–60/月 | 平台收签名费 |
| 要多久 | 注册账号 ~5 分钟，跑一次 3–5 分钟 | 装好 Xcode 就能跑，~10 分钟 | 上传 ipa 等审核 |
| 出什么 | 未签名 ipa | 未签名 ipa（或直接签好的） | 直接给你能装的 ipa |
| 适合 | 只验证"能不能编过" | 要真机调试 | 不想碰证书 |

---

## 路线 A · GitHub Actions（推荐，不用买 Mac）

### 一次性准备（你来做）

1. 注册 GitHub 账号（免费）
2. 新建一个仓库，**Private 也行**
3. 装上 GitHub CLI 并登录（可选，用网页也能传）

### 推送代码

仓库已经准备好（`.github/workflows/ios.yml` 在仓库里），在项目根目录执行：

```bash
git init
git add .
git commit -m "init: 空投 App"
git branch -M main
git remote add origin https://github.com/你的用户名/airdrop-app.git
git push -u origin main
```

### 拿 ipa

推上去之后 GitHub 自动开始跑：

1. 打开仓库 → **Actions** 标签
2. 看到 `Build unsigned IPA` 正在跑（约 3–5 分钟）
3. 跑完点进去 → 页面底部 **Artifacts** → 下载 `AirdropApp-unsigned-ipa`
4. 解压得到 `AirdropApp-unsigned.ipa`

**这一步的意义**：编译通过 = 1439 行 Swift 没写错。如果报错，把红色那几行贴给我，都是按行改的小事。

---

## 路线 B · 借或租一台 Mac（要真机调试走这条）

任何装了 Xcode 15 的 Mac 都行（MacBook Air M1 就够）。

```bash
# 1. 把整个项目拷到 Mac 上（或用 git clone）

# 2. 一条命令出包
cd 空投APP制作
chmod +x build.sh
./build.sh
```

`build.sh` 干的事：

```
检查 xcodebuild → archive（未签名）→ 打成 Payload/*.ipa → 输出 build/AirdropApp-unsigned.ipa
```

想连签名一起做：

```bash
./build.sh --sign sign/certs/dev.p12 sign/certs/adhoc.mobileprovision 你的p12密码
```

想直接生成安装页：

```bash
./build.sh --ota https://你的域名
```

**只是想看效果**（不打包）：在 Mac 上双击 `ios/AirdropApp.xcodeproj`，选 iPhone 模拟器按 `⌘R`，30 秒跑起来。

---

## 路线 C · 第三方签名平台

不用碰 Xcode，但要上传源码或 ipa，且要提供证书。

大致流程：

1. 先用路线 A 或 B 得到 `AirdropApp-unsigned.ipa`
2. 找一家超级签 / 企业签平台，注册并上传这个 ipa
3. 平台用**他们自己的证书**重签，生成安装链接
4. 把链接发给用户，用户 Safari 打开就能装

**代价**：证书是平台的，被吊销时全部用户一起掉签，你没法自己控制。适合快速验证，不适合长期。

---

## 出完 ipa 之后：签名与分发

拿到 `AirdropApp-unsigned.ipa` 只是半成品，iPhone 装不上。要变成 "能装的 ipa"：

```bash
# Windows
cd sign
.\resign.bat -Ipa ..\build\AirdropApp-unsigned.ipa ^
             -P12 certs\dev.p12 ^
             -Provision certs\adhoc.mobileprovision ^
             -Password 你的密码

# 然后生成安装页
.\mkota.bat -Ipa ..\build\AirdropApp-unsigned-signed.ipa -BaseUrl https://你的域名
```

完整签名流程、证书怎么导出、UDID 怎么收，全在 [`sign/README.md`](../sign/README.md)。

---

## 现在这台 Windows 机器上能做什么

| 能 | 不能 |
|---|---|
| ✅ 改代码、改文案、加字段 | ❌ 编译 iOS 工程 |
| ✅ 本地跑网页版 + 后台（`启动.bat`） | ❌ 生成 .ipa |
| ✅ 看 iOS 界面预览（`/preview`） | ❌ 签名 |
| ✅ 一键把仓库推到 GitHub 触发云端编译 | ❌ 装到 iPhone |

---

## 常见拦路问题

| 现象 | 原因 | 解决 |
|---|---|---|
| `xcodebuild: command not found` | 不在 macOS 上 | 走路线 A 或 B |
| Actions 里 `No such module 'SwiftUI'` | Xcode 版本太旧 | 换 `macos-14` runner（yml 里已是） |
| Actions 报某个 View 类型不匹配 | Swift 代码有 API 签名差异 | 贴报错，一行一行修 |
| `Unable to install ... not supported` | ipa 没签名或 UDID 没注册 | 回 `sign/README.md` 第 3 步 |
| 装完打开闪退 | 证书被吊销 / 描述文件过期 | 重新签 |
