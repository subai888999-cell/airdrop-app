const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

// ─────────────── 1. 补回 h1 中文兜底文案
const titles = {
  'public/index.html': '今日空投',
  'public/news.html': '资讯',
  'public/claimed.html': '已领取',
  'public/my.html': '我的',
};
for (const [p, text] of Object.entries(titles)) {
  let h = fs.readFileSync(p, 'utf8');
  const re = /(<h1[^>]*data-i18n="[^"]+"[^>]*>)<\/h1>/;
  if (re.test(h)) {
    h = h.replace(re, '$1' + text + '</h1>');
    fs.writeFileSync(p, h, 'utf8');
    log(true, p + ' 标题兜底已补：' + text);
  } else log(false, p + ' 未匹配空 h1');
}

// ─────────────── 2. my.html 加语言切换行
let my = fs.readFileSync('public/my.html', 'utf8');
if (!my.includes('id="lang-row"')) {
  const anchor = '  <main class="list" id="content" style="padding-top:10px">';
  const block = `  <div class="lang-row" id="lang-row">
    <span class="lang-icon" id="lang-icon"></span>
    <span class="lang-text" data-i18n="my.lang">语言 / Language</span>
    <span class="lang-value" data-lang-label>EN</span>
  </div>

` + anchor;
  my = my.replace(anchor, block);
  fs.writeFileSync('public/my.html', my, 'utf8');
  log(true, 'my.html 已加语言切换行');
} else log(false, '语言行已存在');

// ─────────────── 3. CSS
let css = fs.readFileSync('public/assets/style.css', 'utf8');
if (!css.includes('.lang-row')) {
  css += `
/* 语言切换 */
.lang-row {
  display: flex; align-items: center; gap: 10px;
  margin: 0 18px 8px;
  background: var(--card); border: 1px solid var(--line);
  border-radius: 16px; padding: 13px 15px;
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition: transform .16s var(--ease), border-color .16s var(--ease);
}
.lang-row:active { transform: scale(.99); }
.lang-icon { display: inline-flex; color: var(--blue); }
.lang-icon svg { width: 17px; height: 17px; }
.lang-text { flex: 1; font-size: 14.5px; font-weight: 600; color: var(--ink); }
.lang-value {
  font-size: 12.5px; font-weight: 700; color: var(--blue);
  background: var(--blue-soft); padding: 4px 11px; border-radius: 9px;
  border: 1px solid var(--blue-line);
}
`;
  fs.writeFileSync('public/assets/style.css', css, 'utf8');
  log(true, 'style.css 已加语言行样式');
}

// ─────────────── 4. my.js 绑定切换
let mj = fs.readFileSync('public/assets/my.js', 'utf8');
if (!mj.includes('lang-row')) {
  mj = mj.replace(
    "const { api, escapeHtml, toast, copyText, token, currentUser, setAuth, logout, ICONS } = window.App;",
    "const { api, escapeHtml, toast, copyText, token, currentUser, setAuth, logout, ICONS, lang, setLang, t } = window.App;"
  );

  const bind = `
  // 语言切换
  (function () {
    const row = document.getElementById('lang-row');
    const icon = document.getElementById('lang-icon');
    if (icon) icon.innerHTML = ICONS.settings;
    if (!row) return;
    row.addEventListener('click', () => {
      setLang(lang() === 'zh' ? 'en' : 'zh');
      location.reload();   // 最简单可靠：整页刷新
    });
  })();
`;
  mj = mj.replace('  load();\n  window.addEventListener(\'focus\', load);', bind + '\n  load();\n  window.addEventListener(\'focus\', load);');
  fs.writeFileSync('public/assets/my.js', mj, 'utf8');
  log(true, 'my.js 已绑定语言切换');
} else log(false, 'my.js 已有语言切换');

console.log('done');
