const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

// ═════════ 1. 去掉撇号前多余的反斜杠
let c = fs.readFileSync('public/assets/common.js', 'utf8');
const before = c;
c = c.split('\\\u2019').join('\u2019');   // \’ -> ’
log(c !== before, '撇号反斜杠已清理');
fs.writeFileSync('public/assets/common.js', c, 'utf8');

// ═════════ 2. 后端：空投支持英文字段
let s = fs.readFileSync('server.js', 'utf8');
let n = 0;

// decorate 返回英文标题
if (!s.includes('titleEn')) {
  s = s.replace(
    "    id: a.id, title: a.title, icon: a.icon || '', reward: a.reward || '',",
    "    id: a.id, title: a.title, titleEn: a.titleEn || '', title: a.title,\n    icon: a.icon || '', reward: a.reward || '',"
  );
  // 上面会重复 title，改成干净写法
  s = s.replace(
    "    id: a.id, title: a.title, titleEn: a.titleEn || '', title: a.title,\n    icon: a.icon || '', reward: a.reward || '',",
    "    id: a.id, title: a.title, titleEn: a.titleEn || '',\n    icon: a.icon || '', reward: a.reward || '',"
  );
  n++;
}

// normalizePayload 支持
if (!s.includes("titleEn: String(pick('titleEn'")) {
  s = s.replace(
    "    title: String(pick('title', '') || '').trim(),",
    "    title: String(pick('title', '') || '').trim(),\n    titleEn: String(pick('titleEn', '') || '').trim().slice(0, 40),"
  );
  n++;
}

fs.writeFileSync('server.js', s, 'utf8');
log(n > 0, 'server.js 已加 titleEn（' + n + ' 处）');

// ═════════ 3. 前端按语言选标题
function patchFile(f, pairs) {
  let t = fs.readFileSync(f, 'utf8');
  let k = 0;
  for (const [a, b] of pairs) if (t.includes(a)) { t = t.split(a).join(b); k++; }
  fs.writeFileSync(f, t, 'utf8');
  log(k > 0, f + ' -> ' + k);
}

// home.js
patchFile('public/assets/home.js', [
  ["        <h3 class=\"card-title\">${pin}${escapeHtml(item.title)} ${claimedPill}</h3>",
   "        <h3 class=\"card-title\">${pin}${escapeHtml(titleOf(item))} ${claimedPill}</h3>"],
  ["  /** 标签本地化：数据库存中文，英文界面映射成英文 */",
   "  /** 英文界面优先用英文标题，没填就用中文标题 */\n  function titleOf(it) {\n    return (lang() === 'en' && it.titleEn) ? it.titleEn : it.title;\n  }\n\n  /** 标签本地化：数据库存中文，英文界面映射成英文 */"],
  ["const { api, iconHTML, escapeHtml, dateLabel, deadlineText, tagClass, toast, ICONS, t } = window.App;",
   "const { api, iconHTML, escapeHtml, dateLabel, deadlineText, tagClass, toast, ICONS, t, lang } = window.App;"],
]);

// claimed.js
patchFile('public/assets/claimed.js', [
  ["        <h3 class=\"card-title\">${escapeHtml(item.title)}",
   "        <h3 class=\"card-title\">${escapeHtml(lang() === 'en' && item.titleEn ? item.titleEn : item.title)}"],
  ["const { api, iconHTML, escapeHtml, deadlineText, toast, ICONS, t } = window.App;",
   "const { api, iconHTML, escapeHtml, deadlineText, toast, ICONS, t, lang } = window.App;"],
]);

// detail.js
patchFile('public/assets/detail.js', [
  ["        <h2>${escapeHtml(it.title)}</h2>",
   "        <h2>${escapeHtml(lang() === 'en' && it.titleEn ? it.titleEn : it.title)}</h2>"],
  ["const { api, iconHTML, escapeHtml, deadlineText, deadlineShort, toast, ICONS, copyText } = window.App;",
   "const { api, iconHTML, escapeHtml, deadlineText, deadlineShort, toast, ICONS, copyText, t, lang } = window.App;"],
]);

// news.js 已有 lang

// ═════════ 4. 后台表单加英文标题输入
let ah = fs.readFileSync('public/admin.html', 'utf8');
if (!ah.includes('f-title-en')) {
  const anchor = `          <div class="bd-form-row">
            <label for="f-reward">`;
  const block = `          <div class="bd-form-row">
            <label for="f-title-en"><span>英文标题（可选）</span><span class="count">英文界面显示</span></label>
            <input type="text" id="f-title-en" maxlength="40" placeholder="zkBase Testnet">
            <div class="help">不填则英文界面也显示中文标题</div>
          </div>

` + anchor;
  ah = ah.replace(anchor, block);
  fs.writeFileSync('public/admin.html', ah, 'utf8');
  log(true, 'admin.html 已加英文标题输入');
}

// admin.js：提交与回填
let aj = fs.readFileSync('public/assets/admin.js', 'utf8');
if (!aj.includes('f-title-en')) {
  aj = aj.replace(
    "      title: $('f-title').value.trim(),",
    "      title: $('f-title').value.trim(),\n      titleEn: ($('f-title-en') || {}).value ? $('f-title-en').value.trim() : '',"
  );
  aj = aj.replace(
    "    $('f-title').value = item ? item.title : '';",
    "    $('f-title').value = item ? item.title : '';\n    if ($('f-title-en')) $('f-title-en').value = item ? (item.titleEn || '') : '';"
  );
  fs.writeFileSync('public/assets/admin.js', aj, 'utf8');
  log(true, 'admin.js 已支持 titleEn');
}

// ═════════ 5. 检查语法
for (const f of ['common.js', 'home.js', 'news.js', 'claimed.js', 'my.js', 'detail.js', 'admin.js']) {
  try { new Function(fs.readFileSync('public/assets/' + f, 'utf8')); console.log('  ✓ ' + f); }
  catch (e) { console.log('  ✗ ' + f + ' -> ' + e.message); }
}
