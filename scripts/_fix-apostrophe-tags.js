const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

// ─────────── 1. 修复 \u2019 字面量 → 真撇号
let c = fs.readFileSync('public/assets/common.js', 'utf8');
const before = c;
c = c.split('\\u2019').join('\u2019');   // 真正的 ’
log(c !== before, 'common.js 撇号已转成真字符');

// ─────────── 2. 补标签翻译键
if (!c.includes("'tag.instant'")) {
  const zhAnchor = "      'tag.pin': '置顶',\n";
  const enAnchor = "      'tag.pin': 'Pinned',\n";
  c = c.replace(zhAnchor, zhAnchor
    + "      'tag.instant': '可直接领',\n"
    + "      'tag.task': '3分钟任务',\n");
  c = c.replace(enAnchor, enAnchor
    + "      'tag.instant': 'Instant',\n"
    + "      'tag.task': '3-min task',\n");
  log(true, '已加标签翻译键');
}

fs.writeFileSync('public/assets/common.js', c, 'utf8');

// ─────────── 3. 各页面把 item.tag 换成翻译后的标签
function patchTags(file, patterns) {
  let s = fs.readFileSync(file, 'utf8');
  let n = 0;
  for (const [a, b] of patterns) {
    if (s.includes(a)) { s = s.split(a).join(b); n++; }
  }
  fs.writeFileSync(file, s, 'utf8');
  log(n > 0, file + ' 标签替换 ' + n);
}

// home.js：卡片标签
patchTags('public/assets/home.js', [
  ["`<span class=\"tag ${tagClass(item.tag)}\">${escapeHtml(item.tag)}</span>`",
   "`<span class=\"tag ${tagClass(item.tag)}\">${escapeHtml(tagLabel(item.tag))}</span>`"],
  ["  function cardHTML(item) {",
   "  /** 标签本地化：数据库存中文，英文界面映射成英文 */\n  function tagLabel(tag) {\n    const s = String(tag || '');\n    if (s.indexOf('直接') >= 0) return t('tag.instant');\n    return t('tag.task');\n  }\n\n  function cardHTML(item) {"],
]);

// claimed.js：已领取卡片没有标签，跳过
// 后台管理页保持中文（管理员用）

// ─────────── 4. 检查语法
const files = ['common.js', 'home.js', 'news.js', 'claimed.js', 'my.js', 'detail.js'];
for (const f of files) {
  try {
    new Function(fs.readFileSync('public/assets/' + f, 'utf8'));
    console.log('  ✓ ' + f);
  } catch (e) {
    console.log('  ✗ ' + f + ' -> ' + e.message);
  }
}
