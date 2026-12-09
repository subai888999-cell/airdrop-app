#!/usr/bin/env bash
# ============================================================
#  空投 APP · 一键出 IPA（在 macOS 上运行）
#
#  只出未签名包：
#      ./build.sh
#
#  出包 + 直接重签（证书和描述文件准备好时）：
#      ./build.sh --sign sign/certs/dev.p12 sign/certs/adhoc.mobileprovision 你的p12密码
#
#  出包 + 重签 + 生成 OTA 安装页：
#      ./build.sh --ota https://你的域名
# ============================================================
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

OUT_DIR="$ROOT/build"
ARCHIVE="$OUT_DIR/AirdropApp.xcarchive"
IPA="$OUT_DIR/AirdropApp-unsigned.ipa"
SIGNED_IPA="$OUT_DIR/AirdropApp-signed.ipa"

MODE="unsigned"
P12=""; PROV=""; PASS=""; BASE_URL=""

while [ $# -gt 0 ]; do
  case "$1" in
    --sign) MODE="sign"; P12="$2"; PROV="$3"; PASS="${4:-}"; shift 3 ;;
    --ota)  MODE="ota";  BASE_URL="$2"; shift 1 ;;
    -h|--help) sed -n '2,14p' "$0"; exit 0 ;;
    *) echo "未知参数：$1"; exit 1 ;;
  esac
  shift
done

# ---------- 环境检查 ----------
if ! command -v xcodebuild >/dev/null 2>&1; then
  echo ""
  echo "[错误] 找不到 xcodebuild。"
  echo "  IPA 必须在 macOS 上编译，Windows / Linux 都出不了。"
  echo "  三条路：GitHub Actions / 借一台 Mac / 云 Mac，详见 docs/BUILD.md"
  echo ""
  exit 1
fi

echo ""
echo "  Xcode: $(xcodebuild -version | head -1)"
echo "  工程 : ios/AirdropApp.xcodeproj"
echo ""

# ---------- 1. 编译 ----------
echo "→ [1/3] 编译中（约 1-2 分钟）…"
rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"

xcodebuild \
  -project ios/AirdropApp.xcodeproj \
  -scheme AirdropApp \
  -configuration Release \
  -sdk iphoneos \
  -destination 'generic/platform=iOS' \
  -archivePath "$ARCHIVE" \
  -derivedDataPath "$OUT_DIR/dd" \
  CODE_SIGN_IDENTITY="" \
  CODE_SIGNING_REQUIRED=NO \
  CODE_SIGNING_ALLOWED=NO \
  CODE_SIGN_ENTITLEMENTS="" \
  archive 2>&1 | tail -25

APP="$ARCHIVE/Products/Applications/AirdropApp.app"
if [ ! -d "$APP" ]; then
  echo ""
  echo "[失败] 没生成 .app，把上面编译报错贴出来，按行修。"
  exit 1
fi

# ---------- 2. 打成 ipa ----------
echo ""
echo "→ [2/3] 打包 ipa…"
mkdir -p "$OUT_DIR/Payload"
cp -R "$APP" "$OUT_DIR/Payload/"
( cd "$OUT_DIR" && zip -qry "$IPA" Payload )
rm -rf "$OUT_DIR/Payload"

SIZE=$(du -h "$IPA" | cut -f1)
echo "    ✓ $IPA ($SIZE)"

# ---------- 3. 签名（可选） ----------
if [ "$MODE" = "sign" ] || [ "$MODE" = "ota" ]; then
  if [ -z "$P12" ]; then
    # --ota 模式没给证书，去 sign/certs 里找默认的
    P12="$ROOT/sign/certs/dev.p12"
    PROV="$ROOT/sign/certs/adhoc.mobileprovision"
    PASS="${SIGN_PASS:-}"
  fi

  if [ -f "$P12" ] && [ -f "$PROV" ]; then
    echo ""
    echo "→ [3/3] 重签名…"
    ZSIGN="$(command -v zsign || true)"
    [ -x "$ROOT/sign/bin/zsign" ] && ZSIGN="$ROOT/sign/bin/zsign"
    if [ -z "$ZSIGN" ]; then
      echo "  [跳过] 没装 zsign，先 brew install zsign"
    else
      "$ZSIGN" -k "$P12" -p "$PASS" -m "$PROV" -o "$SIGNED_IPA" -z 9 "$IPA"
      echo "    ✓ $SIGNED_IPA"
      IPA="$SIGNED_IPA"
    fi
  else
    echo ""
    echo "  [跳过签名] 没找到证书："
    echo "    $P12"
    echo "    $PROV"
  fi
fi

# ---------- 4. OTA 安装页 ----------
if [ "$MODE" = "ota" ] && [ -n "$BASE_URL" ]; then
  echo ""
  echo "→ 生成 OTA 安装页…"
  mkdir -p "$ROOT/public/ota"
  cp "$IPA" "$ROOT/public/ota/airdrop.ipa"
  cp "$ROOT/public/assets/appicon.png" "$ROOT/public/ota/icon.png"
  # manifest + 安装页用 PowerShell 脚本逻辑太长，这里直接生成
  cat > "$ROOT/public/ota/manifest.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>items</key>
    <array>
        <dict>
            <key>assets</key>
            <array>
                <dict><key>kind</key><string>software-package</string>
                      <key>url</key><string>${BASE_URL%/}/ota/airdrop.ipa</string></dict>
                <dict><key>kind</key><string>display-image</string>
                      <key>url</key><string>${BASE_URL%/}/ota/icon.png</string></dict>
            </array>
            <key>metadata</key>
            <dict>
                <key>bundle-identifier</key><string>com.yg.airdrop</string>
                <key>bundle-version</key><string>1.0.0</string>
                <key>kind</key><string>software</string>
                <key>title</key><string>空投</string>
            </dict>
        </dict>
    </array>
</dict>
</plist>
PLIST
  cat > "$ROOT/public/ota/index.html" <<HTML
<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>空投 · 安装</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#eef1f7;
font-family:-apple-system,"PingFang SC",sans-serif;padding:24px}
.box{max-width:360px;background:#fff;border-radius:22px;padding:26px 22px;text-align:center;
box-shadow:0 20px 50px rgba(20,27,56,.12)}
.ic{width:92px;height:92px;border-radius:22px;margin:0 auto 14px;overflow:hidden;
background:linear-gradient(135deg,#3f6dff,#2049d8)}
.ic img{width:100%;height:100%;object-fit:cover}
h1{font-size:21px;margin:0 0 4px}p{color:#8a90a6;font-size:13px;margin:0 0 20px}
a{display:block;padding:15px;border-radius:14px;background:linear-gradient(135deg,#3f6dff,#2049d8);
color:#fff;font-size:16px;font-weight:700;text-decoration:none}
.tip{margin-top:16px;font-size:12px;color:#8a90a6;line-height:1.7;text-align:left}</style>
</head><body><div class="box">
<div class="ic"><img src="${BASE_URL%/}/ota/icon.png"></div>
<h1>空投</h1><p>版本 1.0.0</p>
<a href="itms-services://?action=download-manifest&url=${BASE_URL%/}/ota/manifest.plist">点击安装</a>
<div class="tip">必须用 Safari 打开。装完去 设置 › 通用 › 设备管理 信任证书。提示"无法安装"说明这台设备 UDID 还没注册。</div>
</div></body></html>
HTML
  echo "    ✓ public/ota/  手机 Safari 打开 ${BASE_URL%/}/ota/"
fi

echo ""
echo "======== 完成 ========"
echo "  ipa: $IPA"
echo ""
