#!/bin/bash
# 中文加密新闻源测试（服务器上执行）
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"

test_one() {
  local name="$1" url="$2"
  local out code ctype size kind
  out=$(curl -s -o /tmp/_t -w "%{http_code}|%{content_type}" -m 15 -A "$UA" -L "$url" 2>/dev/null)
  code=$(echo "$out" | cut -d'|' -f1)
  ctype=$(echo "$out" | cut -d'|' -f2 | cut -d';' -f1)
  size=$(stat -c%s /tmp/_t 2>/dev/null || echo 0)
  kind="?"
  if head -c 300 /tmp/_t 2>/dev/null | grep -qi '<?xml\|<rss\|<feed'; then kind="RSS";
  elif head -c 80 /tmp/_t 2>/dev/null | grep -qi '^\s*{\|^\s*\['; then kind="JSON";
  elif [ "$size" -gt 0 ]; then kind="HTML"; else kind="EMPTY"; fi
  printf "  %-30s %s  %-8s %-6s %sB\n" "$name" "$code" "$kind" "$ctype" "$size"
  rm -f /tmp/_t
}

echo "=== Google News RSS（中文加密）==="
test_one "GoogleNews 加密货币" "https://news.google.com/rss/search?q=%E5%8A%A0%E5%AF%86%E8%B4%A7%E5%B8%81&hl=zh-CN&gl=CN&ceid=CN:zh-Hans"
test_one "GoogleNews 比特币" "https://news.google.com/rss/search?q=%E6%AF%94%E7%89%B9%E5%B8%81&hl=zh-CN&gl=CN&ceid=CN:zh-Hans"
test_one "GoogleNews 区块链" "https://news.google.com/rss/search?q=%E5%8C%BA%E5%9D%97%E9%93%BE&hl=zh-CN&gl=CN&ceid=CN:zh-Hans"

echo ""
echo "=== 中文站 RSS 变体 ==="
test_one "PANews feed" "https://www.panewslab.com/zh/feed"
test_one "PANews rss.xml" "https://www.panewslab.com/rss.xml"
test_one "PANews api rss" "https://universal-api.panewslab.com/api/rss"
test_one "金色财经 feed" "https://www.jinse.cn/feed"
test_one "金色财经 api" "https://api.jinse.cn/noah/v2/lives?limit=10&flag=down"
test_one "Odaily feed" "https://www.odaily.news/feed"
test_one "Odaily rss.xml" "https://www.odaily.news/rss.xml"
test_one "BlockBeats api" "https://api.theblockbeats.news/v1/open-api/open-flash?size=10&page=1&type=push"
test_one "BlockBeats feed" "https://www.theblockbeats.info/feed"
test_one "TechFlow" "https://www.techflowpost.com/rss"
test_one "WuBlockchain" "https://wublockchain.substack.com/feed"
test_one "链捕手 feed" "https://www.chaincatcher.com/feed"
test_one "Foresight feed" "https://foresightnews.pro/feed"

echo ""
echo "=== 其他聚合 ==="
test_one "Binance 公告" "https://www.binance.com/bapi/composite/v1/public/cms/article/list/query?type=1&pageNo=1&pageSize=10"
test_one "律动快讯" "https://api.theblockbeats.news/v1/open-api/home-x-information?type=push&page=1&size=10"
