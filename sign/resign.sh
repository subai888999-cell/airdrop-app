#!/usr/bin/env bash
# 超级签 · 重签名脚本（macOS / Linux）
# 用法：
#   ./resign.sh -i build/AirdropApp-unsigned.ipa -k certs/dev.p12 -m certs/adhoc.mobileprovision -p 密码
# 依赖 zsign：brew install zsign  或  https://github.com/zhlynn/zsign/releases
set -euo pipefail

IPA=""; P12=""; PROV=""; PASS=""; OUT=""; ZSIGN="${ZSIGN:-zsign}"

while getopts "i:k:m:p:o:z:" opt; do
  case $opt in
    i) IPA="$OPTARG" ;;
    k) P12="$OPTARG" ;;
    m) PROV="$OPTARG" ;;
    p) PASS="$OPTARG" ;;
    o) OUT="$OPTARG" ;;
    z) ZSIGN="$OPTARG" ;;
    *) echo "用法: $0 -i <ipa> -k <p12> -m <mobileprovision> [-p 密码] [-o 输出] [-z zsign路径]"; exit 1 ;;
  esac
done

[ -f "$IPA" ]  || { echo "[失败] ipa 不存在：$IPA"; exit 1; }
[ -f "$P12" ]  || { echo "[失败] p12 不存在：$P12"; exit 1; }
[ -f "$PROV" ] || { echo "[失败] 描述文件不存在：$PROV"; exit 1; }
command -v "$ZSIGN" >/dev/null 2>&1 || { echo "[失败] 没找到 zsign：brew install zsign"; exit 1; }

if [ -z "$OUT" ]; then
  dir=$(dirname "$IPA")
  base=$(basename "$IPA" .ipa)
  OUT="$dir/${base}-signed.ipa"
fi

echo ""
echo "重签名开始"
echo "  ipa        : $IPA"
echo "  证书       : $P12"
echo "  描述文件   : $PROV"
echo "  输出       : $OUT"
echo ""

"$ZSIGN" -k "$P12" -p "$PASS" -m "$PROV" -o "$OUT" -z 9 "$IPA"

echo ""
echo "[成功] 已签名：$OUT ($(du -h "$OUT" | cut -f1))"
echo ""
echo "下一步："
echo "  ./mkota.sh -i \"$OUT\" -b https://你的域名 -t 空投"
