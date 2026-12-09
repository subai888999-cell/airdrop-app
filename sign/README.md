# 超级签分发 · 完整操作手册

## 0 · 先搞明白超级签是什么

超级签不是"签一次所有人都能装"。它的本质是**用你自己的 Apple 开发者证书，给每一台设备单独重签一次**：

```
用户装描述文件 → 拿到他的 UDID → 你把 UDID 加进描述文件
→ 重新生成描述文件 → 重新签 ipa → 他才能装
```

**硬限制（决定你能做多大）**

| 项目 | 数值 |
|---|---|
| 一个开发者账号每年能注册的设备 | **100 台**（iPhone + iPad，按 UDID 算） |
| 删除已注册设备 | 当年**不返还**配额，要等下个续费年 |
| 证书有效期 | 1 年，到期得重签 |
| 掉签 | 证书被苹果吊销就全部失效，要换证书重签 |

所以超级签适合 **100 台以内的私域分发 / 内测**，不适合当 App Store 用。要卖给一堆人，走 100 台就得再买账号（每个账号 100 台）。

---

## 1 · 你需要准备的东西

| # | 东西 | 说明 | 状态 |
|---|---|---|---|
| 1 | Apple Developer Program 账号 | $99/年，个人账号就行，注册后审核 1–3 天 | 你去办 |
| 2 | 编译环境 | GitHub Actions（免费额度够）或一台 Mac | 仓库已带 workflow |
| 3 | 证书 `.p12` + 密码 | 从开发者后台导出 | 你导出 |
| 4 | Ad Hoc 描述文件 `.mobileprovision` | 里面必须包含要装 App 的设备 | 你生成 |
| 5 | 一台 **https** 服务器 | 放 ipa + 安装页 + UDID 收集页 | 我可以帮你部署 |
| 6 | 已做的部分 | SwiftUI 工程、图标、重签脚本、OTA 页面、UDID 收集 | ✅ 都在这个仓库里 |

> 为什么必须 https：iOS 不允许从 http 地址安装 App 或安装描述文件，这是系统级限制。

---

## 2 · 出「未签名 ipa」

三条路，选一条。

### 方式 A · GitHub Actions（不用买 Mac，推荐）

推到 GitHub 后自动跑 [`.github/workflows/ios.yml`](../.github/workflows/ios.yml)：

1. 新建仓库，把整个 `空投APP制作` 目录推上去
2. Actions 页面等 `Build unsigned IPA` 跑完（约 3–5 分钟）
3. 下载 artifact `AirdropApp-unsigned-ipa`，解压得到 `AirdropApp-unsigned.ipa`

> 免费额度：公开仓库无限，私有仓库每月 2000 分钟 Mac 时长，够跑 400 次。

### 方式 B · 自己的 Mac

```bash
cd ios
xcodebuild -project AirdropApp.xcodeproj -scheme AirdropApp \
  -configuration Release -sdk iphoneos \
  -destination 'generic/platform=iOS' \
  -archivePath /tmp/AirdropApp.xcarchive \
  CODE_SIGN_IDENTITY="" CODE_SIGNING_REQUIRED=NO CODE_SIGNING_ALLOWED=NO \
  archive

mkdir -p /tmp/Payload
cp -R /tmp/AirdropApp.xcarchive/Products/Applications/AirdropApp.app /tmp/Payload/
cd /tmp && zip -qry AirdropApp-unsigned.ipa Payload
```

### 方式 C · Xcode 图形界面

打开 `ios/AirdropApp.xcodeproj` → 选中 target → Signing & Capabilities 里把 Team 设为 None → `Product › Archive` → Organizer 里右键 Archive → `Show in Finder` → 右键 `.xcarchive` → 显示包内容 → `Products/Applications/AirdropApp.app` → 拖进一个叫 `Payload` 的文件夹 → 压缩成 `.ipa`。

---

## 3 · 生成证书和描述文件

### 3.1 建 App ID

1. 打开 [developer.apple.com/account](https://developer.apple.com/account) → Certificates, Identifiers & Profiles
2. Identifiers → `+` → App IDs → App
3. Description 随便写，**Bundle ID 填 `com.yg.airdrop`**（要和工程里一致，改的话在 `project.pbxproj` 的 `PRODUCT_BUNDLE_IDENTIFIER` 里改）
4. Capabilities 什么都不用勾，Save

### 3.2 生成开发证书

1. Certificates → `+` → **Apple Development** → 按提示在 Mac 上生成 CSR 上传
2. 下载 `.cer`，双击导入钥匙串
3. 钥匙串里找到这张证书 → 右键 → 导出 → 选 `.p12` → **设一个密码，记住它**

> 没有 Mac 也能做：用 OpenSSL 生成 CSR，导入证书后用 OpenSSL 合并成 p12。需要就告诉我，我给你脚本。

### 3.3 收设备 UDID（重点）

用仓库自带的能力，两条路：

**路线一：你自己收（推荐，省事）**

1. 部署好 https 服务器后，让用户 **Safari** 打开：

   ```
   https://你的域名/udid.mobileconfig
   ```

2. 系统会提示"此网站正尝试下载一个配置描述文件" → 允许 → 去 `设置` 里点"已下载描述文件" → 安装
3. 装完会自动跳到 `/udid` 页面，**显示他的 UDID**
4. 你打开 `https://你的域名/devices?key=admin888` 就能看到所有设备清单

**路线二：用户自己报**

让用户连电脑用 Finder / iTunes 看"序列号"那一行，点一下会切成 UDID，或者装个「快捷指令」查 UDID，截图发你。

### 3.4 注册设备

开发者后台 → Devices → `+` → 选 iOS → 粘贴 UDID（可以一次粘贴多个）→ Continue → Register。

### 3.5 生成 Ad Hoc 描述文件

Profiles → `+` → **Ad Hoc** → 选 App ID `com.yg.airdrop` → 选证书 → **勾上刚注册的那些设备** → 命名 → Generate → 下载 `.mobileprovision`。

每次新增设备，都要回到这一步**重新生成描述文件**，然后重新签 ipa。

---

## 4 · 重签 ipa

把三样东西放到 `sign/certs/`：

```
sign/certs/dev.p12                 你导出的证书
sign/certs/adhoc.mobileprovision   刚下载的描述文件
```

再准备 zsign：下载 [zsign releases](https://github.com/zhlynn/zsign/releases) 的 Windows 版，把 `zsign.exe` 放进 `sign/bin/`。

**Windows：**

```powershell
cd sign
.\resign.ps1 -Ipa ..\build\AirdropApp-unsigned.ipa `
             -P12 .\certs\dev.p12 `
             -Provision .\certs\adhoc.mobileprovision `
             -Password 你的p12密码
```

> 报「禁止运行脚本」是 PowerShell 执行策略拦的。绕开它：直接双击 **`resign.bat`**，或者用
> `powershell -ExecutionPolicy Bypass -File .\resign.ps1 ...`。
> `.bat` 已经带 `-ExecutionPolicy Bypass`，参数写法完全一样。

**macOS / Linux：**

```bash
cd sign
./resign.sh -i ../build/AirdropApp-unsigned.ipa \
            -k certs/dev.p12 \
            -m certs/adhoc.mobileprovision \
            -p 你的p12密码
# 没装 zsign：brew install zsign
```

跑完得到 `AirdropApp-unsigned-signed.ipa`。

---

## 5 · 生成安装页并分发

```powershell
cd sign
.\mkota.ps1 -Ipa ..\build\AirdropApp-unsigned-signed.ipa `
            -BaseUrl https://你的域名 `
            -Title 空投
```

脚本会往 `public/ota/` 写入：

```
public/ota/index.html        安装页（itms-services 链接）
public/ota/manifest.plist    OTA 清单
public/ota/airdrop.ipa       签好的包
public/ota/icon.png          图标
```

把 `public/ota/` 部署到 https 站点，手机 **Safari** 打开 `https://你的域名/ota/` → 点"点击安装"。

**装完首次打开要信任证书**：`设置 › 通用 › VPN 与设备管理 › 开发者 App › 信任`。

---

## 6 · 上线前必须改的三件事

1. **服务器地址**：App 里点右上角 ⚙️ → 填你的域名（比如 `https://airdrop.xx.com`），不然装到别人手机上连的还是 `127.0.0.1`
   > 想让它默认就是你自己的服务器：改 `ios/AirdropApp/APIClient.swift` 里 `"http://127.0.0.1:5178"` 这个默认值。
2. **Bundle ID**：`project.pbxproj` 里的 `com.yg.airdrop` 要和你在开发者后台建的一致
3. **显示名称**：`Info.plist` 里的 `CFBundleDisplayName`（现在是「空投」）

---

## 7 · 掉签与维护

| 情况 | 表现 | 处理 |
|---|---|---|
| 证书被吊销 | 所有用户打开闪退 | 重新生成证书 + 描述文件，重新签、重新分发 |
| 证书过期（1 年） | 同上 | 同上，建议到期前 1 个月换 |
| 设备数满了（100） | 新设备装不上 | 换新账号，或等下个续费年 |
| 新用户要装 | 提示"无法安装" | 走 3.3 → 3.5 → 第 4 步重新签，只有这一步能解 |
| 用户升级 iOS | 一般没事 | 证书失效才需要重签 |

**降风险的做法**

- 证书**别外传**，尤其是给第三方签名平台——共享证书是最常见的掉签原因
- 用户装完 App 后让他把描述文件删掉（设置里可以删），少一个暴露面
- 自己留一份 `certs/` 的离线备份，别只存在一台机器上

---

## 8 · 常见报错对照

| 报错 | 原因 | 解决 |
|---|---|---|
| `zsign: p12 password wrong` | p12 密码错 | 重新导出 p12，注意导出时设的密码 |
| 安装时"无法安装 App" | UDID 没进描述文件 | 回 3.4 / 3.5 |
| 装完闪退 | 证书被吊销 / 描述文件过期 | 重签 |
| "未受信任的企业级开发者" | 正常现象 | 设置里手动信任 |
| 安装页一直转圈 | ipa 地址 404 或不是 https | 检查 `manifest.plist` 里的 url |
| `itms-services` 没反应 | 用了微信/QQ 内置浏览器 | 必须 Safari |
| App 打开一片空白/连不上 | 服务器地址没改 | App 里 ⚙️ 改成公网域名 |

---

## 9 · 一句话总结流程

```
推 GitHub → 下 unsigned.ipa
   → 开发者后台建 App ID / 证书 / 收 UDID / 生成 Ad Hoc 描述文件
   → resign.ps1 重签
   → mkota.ps1 生成安装页
   → 用户 Safari 打开 /ota/ 安装 → 设置里信任
```
