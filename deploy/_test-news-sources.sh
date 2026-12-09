#!/bin/bash
# 在服务器上测试新闻源可达性（服务器在国外，结果更接近真实部署环境）
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"

test_one() {
  local name="$1" url="$2"
  local out
  out=$(curl -s -o /tmp/_t.txt -w "%{http_code}|%{content_type}|%{time_total}" -m 12 -A "$UA" "$url" 2>/dev/null)
  local code=$(echo "$out" | cut -d'|' -f1)
  local ctype=$(echo "$out" | cut -d'|' -f2 | cut -d';' -f1)
  local size=$(stat -c%s /tmp/_t.txt 2>/dev/null || echo 0)
  local kind="?"
  if head -c 200 /tmp/_t.txt 2>/dev/null | grep -qi '<?xml\|<rss'; then kind="RSS"; 
  elif head -c 100 /tmp/_t.txt 2>/dev/null | grep -qi '^\s*{\|^\s*\['; then kind="JSON";
  elif [ "$size" -gt 0 ]; then kind="HTML"; else kind="EMPTY"; fi
  printf "  %-26s %s  %-10s %-7s %sB\n" "$name" "$code" "$ctype" "$kind" "$size"
  rm -f /tmp/_t.txt
}

echo "=== 国际源 ==="
test_one "Cointelegraph"        "https://cointelegraph.com/rss"
test_one "Cointelegraph Markets" "https://cointelegraph.com/rss/tag/markets"
test_one "Decrypt"              "https://decrypt.co/feed"
test_one "The Block"            "https://www.theblock.co/rss.xml"
test_one "CoinDesk"             "https://www.coindesk.com/arc/outboundfeeds/rss/"
test_one "Bitcoin Magazine"     "https://bitcoinmagazine.com/.rss/full/"
test_one "CryptoSlate"          "https://cryptoslate.com/feed/"
test_one "CoinGape"             "https://coingape.com/feed/"
test_one "BeInCrypto"           "https://beincrypto.com/feed/"

echo ""
echo "=== 中文源 ==="
test_one "PANews RSS"           "https://www.panewslab.com/zh/rss"
test_one "金色财经RSS"           "https://www.jinse.cn/rss"
test_one "Odaily RSS"           "https://www.odaily.news/rss"
test_one "BlockBeats RSS"       "https://www.theblockbeats.info/rss"
test_one "ChainCatcher RSS"     "https://www.chaincatcher.com/rss"
test_one "Foresight RSS"        "https://foresightnews.pro/rss"

echo ""
echo "=== RSSHub 公共实例 ==="
test_one "rsshub.app/odaily"    "https://rsshub.app/odaily/newsflash"
test_one "rsshub.app/panews"    "https://rsshub.app/panewslab/news"
test_one "rsshub.app/jinse"     "https://rsshub.app/jinse/lives"
test_one "rsshub.app/cointeleg" "https://rsshub.app/cointelegraph/zh"
test_one "rssforever/odaily"    "https://rsshub.rssforever.com/odaily/newsflash"
