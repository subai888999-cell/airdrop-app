<#
  超级签 · OTA 安装页生成（Windows）
  ------------------------------------------------------------
  把签好的 ipa 扔进 public/ota/，同时生成 manifest.plist 和安装页 index.html。
  手机 Safari 打开 https://你的域名/ota/ 就能装。

  参数：
    -Ipa       签名后的 ipa（resign.ps1 的输出）
    -BaseUrl   对外地址，必须 https，例如 https://airdrop.yourdomain.com
    -Title     App 名字，默认「空投」
    -BundleId  Bundle Identifier，默认 com.yg.airdrop
    -Version   版本号，默认 1.0.0

  示例：
    .\mkota.ps1 -Ipa ..\build\AirdropApp-unsigned-signed.ipa -BaseUrl https://airdrop.xx.com
#>
param(
    [Parameter(Mandatory = $true)][string]$Ipa,
    [string]$BaseUrl = "",
    [string]$Title = "空投",
    [string]$BundleId = "com.yg.airdrop",
    [string]$Version = "1.0.0",
    [string]$OtaDir = ""
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $Ipa)) { Write-Host "[失败] ipa 不存在：$Ipa" -ForegroundColor Red; exit 1 }

$root = Split-Path $PSScriptRoot -Parent
if (-not $OtaDir) { $OtaDir = Join-Path $root "public\ota" }
New-Item -ItemType Directory -Force -Path $OtaDir | Out-Null

# 复制 ipa
$ipaName = "airdrop.ipa"
Copy-Item $Ipa (Join-Path $OtaDir $ipaName) -Force

# 图标
$iconSrc = Join-Path $root "public\assets\appicon.png"
if (Test-Path $iconSrc) { Copy-Item $iconSrc (Join-Path $OtaDir "icon.png") -Force }

if (-not $BaseUrl) {
    $BaseUrl = "https://REPLACE-WITH-YOUR-HTTPS-DOMAIN"
} else {
    $BaseUrl = $BaseUrl.TrimEnd("/")
}

$manifest = @"
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>items</key>
    <array>
        <dict>
            <key>assets</key>
            <array>
                <dict>
                    <key>kind</key>
                    <string>software-package</string>
                    <key>url</key>
                    <string>$BaseUrl/ota/$ipaName</string>
                </dict>
                <dict>
                    <key>kind</key>
                    <string>display-image</string>
                    <key>url</key>
                    <string>$BaseUrl/ota/icon.png</string>
                </dict>
                <dict>
                    <key>kind</key>
                    <string>full-size-image</string>
                    <key>url</key>
                    <string>$BaseUrl/ota/icon.png</string>
                </dict>
            </array>
            <key>metadata</key>
            <dict>
                <key>bundle-identifier</key>
                <string>$BundleId</string>
                <key>bundle-version</key>
                <string>$Version</string>
                <key>kind</key>
                <string>software</string>
                <key>title</key>
                <string>$Title</string>
            </dict>
        </dict>
    </array>
</dict>
</plist>
"@
Set-Content -Path (Join-Path $OtaDir "manifest.plist") -Value $manifest -Encoding UTF8

$manifestUrl = "$BaseUrl/ota/manifest.plist"
$installUrl = "$BaseUrl/ota/"

$page = @"
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>$Title · 安装</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  body {
    margin: 0; min-height: 100vh; display: grid; place-items: center;
    background: #eef1f7; color: #12172b; padding: 24px;
    font-family: -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
  }
  .box {
    width: 100%; max-width: 380px; background: #fff; border-radius: 24px;
    padding: 28px 22px; text-align: center;
    box-shadow: 0 20px 50px rgba(20,27,56,.12);
  }
  .icon {
    width: 96px; height: 96px; border-radius: 22px; margin: 0 auto 16px;
    background: linear-gradient(135deg,#3f6dff,#2049d8);
    display: grid; place-items: center; overflow: hidden;
    box-shadow: 0 12px 28px rgba(47,91,234,.3);
  }
  .icon img { width: 100%; height: 100%; object-fit: cover; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .sub { color: #8a90a6; font-size: 13px; margin-bottom: 22px; }
  .btn {
    display: block; width: 100%; padding: 15px; border-radius: 14px;
    background: linear-gradient(135deg,#3f6dff,#2049d8); color: #fff;
    font-size: 16px; font-weight: 700; text-decoration: none;
    box-shadow: 0 10px 24px rgba(47,91,234,.3);
  }
  .tip { margin-top: 18px; font-size: 12.5px; color: #8a90a6; line-height: 1.7; text-align: left; }
  .tip b { color: #4a5169; }
  code { background: #f3f5fa; padding: 1px 5px; border-radius: 5px; font-size: 11.5px; }
</style>
</head>
<body>
  <div class="box">
    <div class="icon"><img src="$BaseUrl/ota/icon.png" alt=""></div>
    <h1>$Title</h1>
    <div class="sub">版本 $Version · 超级签分发</div>
    <a class="btn" href="itms-services://?action=download-manifest&url=$manifestUrl">点击安装</a>
    <div class="tip">
      <b>装不上看这里：</b><br>
      1. 必须用 <b>Safari</b> 打开本页，微信/支付宝内置浏览器不行<br>
      2. 点安装后回到桌面看进度，装完首次打开要去
         <code>设置 › 通用 › 设备管理</code> 里信任证书<br>
      3. 提示「无法安装」说明这台设备的 UDID 还没注册进描述文件<br>
      4. 本页必须是 https，http 地址 iOS 不允许安装
    </div>
  </div>
</body>
</html>
"@
Set-Content -Path (Join-Path $OtaDir "index.html") -Value $page -Encoding UTF8

Write-Host ""
Write-Host "[完成] OTA 安装页已生成" -ForegroundColor Green
Write-Host "  ipa       : $(Join-Path $OtaDir $ipaName)"
Write-Host "  manifest  : $(Join-Path $OtaDir 'manifest.plist')"
Write-Host "  安装页    : $(Join-Path $OtaDir 'index.html')"
Write-Host ""
if ($BaseUrl -like "*REPLACE*") {
    Write-Host "[注意] 还没填真实域名，重新跑一次并加 -BaseUrl https://你的域名" -ForegroundColor Yellow
} else {
    Write-Host "手机 Safari 打开：$installUrl" -ForegroundColor Cyan
}
