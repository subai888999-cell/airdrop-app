#!/bin/bash
# 测试免费翻译接口是否可用（服务器上执行）
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"

echo "=== Google translate_a/single（无 key）==="
R1=$(curl -s -m 12 -A "$UA" "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-CN&dt=t&q=Bitcoin%20reclaims%20%2450K%20as%20markets%20await%20Fed%20decision")
echo "  ${R1:0:200}"

echo ""
echo "=== MyMemory（无 key）==="
R2=$(curl -s -m 12 -A "$UA" "https://api.mymemory.translated.net/get?q=Bitcoin%20reclaims%2050K&langpair=en|zh-CN")
echo "  ${R2:0:250}"

echo ""
echo "=== LibreTranslate 公共实例 ==="
R3=$(curl -s -m 12 -A "$UA" -X POST "https://libretranslate.com/translate" -H "Content-Type: application/json" -d '{"q":"Bitcoin reclaims 50K as markets await Fed decision","source":"en","target":"zh","format":"text"}')
echo "  ${R3:0:250}"

echo ""
echo "=== 批量测试（Google，用换行分隔 3 条）==="
Q=$(printf 'First headline here\nSecond headline here\nThird headline here' | jq -sRr @uri 2>/dev/null || python3 -c "import urllib.parse,sys;print(urllib.parse.quote(sys.stdin.read()))" <<< "$(printf 'First headline here\nSecond headline here\nThird headline here')")
R4=$(curl -s -m 15 -A "$UA" "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-CN&dt=t&q=$Q")
echo "  ${R4:0:300}"
