const fs = require('fs');
process.chdir(__dirname + '/..');
const P = (f, pairs) => {
  let s = fs.readFileSync(f, 'utf8');
  let n = 0;
  for (const [a, b] of pairs) if (s.includes(a)) { s = s.split(a).join(b); n++; }
  fs.writeFileSync(f, s, 'utf8');
  console.log('  ' + f + ' -> ' + n);
};

// home.js：tag 去掉 ✓/⚡，claimed-pill 用图标
P('public/assets/home.js', [
  ["<span class=\"tag ${tagClass(item.tag)}\">${item.tag.includes('直接') ? '✓ ' : '⚡ '}${escapeHtml(item.tag)}</span>",
   "<span class=\"tag ${tagClass(item.tag)}\">${escapeHtml(item.tag)}</span>"],
  ["<span class=\"claimed-pill\">✓ 已领取</span>",
   "<span class=\"claimed-pill\">${ICONS.check}<span>已领取</span></span>"],
]);

// claimed.js：空状态箭头
P('public/assets/claimed.js', [
  ['去今日空投 →</a>', '去今日空投 ${ICONS.arrow}</a>'],
]);

// my.js：错误 emoji
P('public/assets/my.js', [
  ['<span class="emoji">⚠️</span>', '<span class="emoji">${ICONS.alert}</span>'],
]);

// common.js：tabbar 图标换成 SVG
P('public/assets/common.js', [
  ["{ key: 'home', href: '/', icon: '🎁', label: '首页' },",
   "{ key: 'home', href: '/', icon: ICONS.gift, label: '首页' },"],
  ["{ key: 'claimed', href: '/claimed', icon: '☑︎', label: '已领取' },",
   "{ key: 'claimed', href: '/claimed', icon: ICONS.check, label: '已领取' },"],
  ["{ key: 'my', href: '/my', icon: '👤', label: '我的' },",
   "{ key: 'my', href: '/my', icon: ICONS.user, label: '我的' },"],
]);

console.log('done');
