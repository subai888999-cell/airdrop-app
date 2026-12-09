const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

// ═════════ 1. my.html：语言按钮移到右上角，删掉中间的语言行
let h = fs.readFileSync('public/my.html', 'utf8');

// 删掉 lang-row 块
h = h.replace(/\s*<div class="lang-row" id="lang-row">[\s\S]*?<\/div>\s*\n/, '\n');

// 头部加右上角语言按钮
const oldHeader = `  <header class="hero" style="padding-bottom:0">
    <h1 style="margin-top:6px" data-i18n="my.title">我的</h1>
  </header>`;
const newHeader = `  <header class="hero" style="padding-bottom:0">
    <div class="hero-top" style="justify-content:flex-end">
      <button class="lang-toggle" id="lang-toggle" aria-label="切换语言"></button>
    </div>
    <h1 style="margin-top:6px" data-i18n="my.title">我的</h1>
  </header>`;

if (h.includes(oldHeader)) { h = h.replace(oldHeader, newHeader); log(true, 'my.html 语言按钮已移到右上角'); }
else log(false, 'my.html 头部未匹配');

// 加语言选择弹层（放在 modal 之前）
if (!h.includes('lang-mask')) {
  const anchor = '<!-- 注册 / 登录 弹层 -->';
  const picker = `<!-- 语言选择 -->
<div class="lang-mask" id="lang-mask">
  <div class="lang-sheet">
    <div class="lang-sheet-title" id="lang-sheet-title">语言 / Language</div>
    <button class="lang-option" data-lang="zh">
      <span class="flag">🇨🇳</span>
      <span class="name">中文</span>
      <span class="check" data-check="zh"></span>
    </button>
    <button class="lang-option" data-lang="en">
      <span class="flag">🇺🇸</span>
      <span class="name">English</span>
      <span class="check" data-check="en"></span>
    </button>
  </div>
</div>

` + anchor;
  h = h.replace(anchor, picker);
  log(true, 'my.html 已加语言选择弹层');
}

fs.writeFileSync('public/my.html', h, 'utf8');

// ═════════ 2. common.js：按钮渲染 + 弹层逻辑
let c = fs.readFileSync('public/assets/common.js', 'utf8');
if (!c.includes('initLangToggle')) {
  const fn = [
    '  // ---------------------------------------------------------------- 语言切换按钮',
    '  const LANG_META = {',
    "    zh: { flag: '\\u{1F1E8}\\u{1F1F3}', name: '\\u4E2D\\u6587' },",
    "    en: { flag: '\\u{1F1FA}\\u{1F1F8}', name: 'English' },",
    '  };',
    '',
    '  function updateLangToggle() {',
    "    const btn = document.getElementById('lang-toggle');",
    '    if (!btn) return;',
    '    const m = LANG_META[lang()] || LANG_META.zh;',
    '    btn.textContent = m.flag;',
    "    btn.title = m.name;",
    '    // 弹层里的勾选状态',
    "    document.querySelectorAll('[data-check]').forEach((el) => {",
    "      el.textContent = el.getAttribute('data-check') === lang() ? '\\u2713' : '';",
    '    });',
    '  }',
    '',
    '  function initLangToggle() {',
    "    const btn = document.getElementById('lang-toggle');",
    "    const mask = document.getElementById('lang-mask');",
    '    updateLangToggle();',
    '    if (btn && mask) {',
    "      btn.addEventListener('click', () => { updateLangToggle(); mask.classList.add('open'); });",
    "      mask.addEventListener('click', (e) => { if (e.target === mask) mask.classList.remove('open'); });",
    "      mask.querySelectorAll('[data-lang]').forEach((opt) => {",
    "        opt.addEventListener('click', () => {",
    "          const l = opt.getAttribute('data-lang');",
    "          if (l === lang()) { mask.classList.remove('open'); return; }",
    '          setLang(l);',
    '          location.reload();',
    '        });',
    '      });',
    '    }',
    '  }',
    '',
    '',
  ].join('\n');
  c = c.replace('  // ---------------------------------------------------------------- 底部 Tab', fn + '  // ---------------------------------------------------------------- 底部 Tab');

  // 启动调用
  c = c.replace('  initTheme();\n  initTabIcons();\n  applyI18n();',
                '  initTheme();\n  initTabIcons();\n  initLangToggle();\n  applyI18n();');

  // 导出
  c = c.replace('lang, setLang, t, applyI18n, DICT,', 'lang, setLang, t, applyI18n, DICT, updateLangToggle,');
  fs.writeFileSync('public/assets/common.js', c, 'utf8');
  log(true, 'common.js 已加语言切换逻辑');
} else log(false, 'common.js 已有逻辑');

// ═════════ 3. my.js：删掉旧的 lang-row 绑定
let m = fs.readFileSync('public/assets/my.js', 'utf8');
const oldBind = /  \/\/ 语言切换\n  \(function \(\) \{[\s\S]*?\}\)\(\);\n/;
if (oldBind.test(m)) { m = m.replace(oldBind, ''); fs.writeFileSync('public/assets/my.js', m, 'utf8'); log(true, 'my.js 旧绑定已删'); }
else log(false, 'my.js 旧绑定未找到');

// ═════════ 4. CSS
let css = fs.readFileSync('public/assets/style.css', 'utf8');
if (!css.includes('.lang-toggle')) {
  css += `
/* ================= 语言切换 ================= */
.lang-toggle {
  flex: 0 0 38px;
  width: 38px; height: 38px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--card);
  font-size: 19px;
  line-height: 1;
  display: grid; place-items: center;
  transition: all .18s var(--ease);
  padding: 0;
}
.lang-toggle:hover { border-color: var(--blue-line); }
.lang-toggle:active { transform: scale(.92); }

.lang-mask {
  position: fixed; inset: 0; background: rgba(8, 12, 20, .45);
  display: flex; align-items: flex-end; justify-content: center;
  opacity: 0; pointer-events: none; transition: opacity .2s var(--ease);
  z-index: 110; backdrop-filter: blur(3px);
}
.lang-mask.open { opacity: 1; pointer-events: auto; }
.lang-sheet {
  width: 100%; max-width: 430px; background: var(--card);
  border-radius: 22px 22px 0 0; padding: 18px 16px calc(20px + env(safe-area-inset-bottom));
  transform: translateY(20px); transition: transform .24s var(--ease);
  border-top: 1px solid var(--line);
}
.lang-mask.open .lang-sheet { transform: translateY(0); }
.lang-sheet-title {
  font-size: 13px; color: var(--ink-3); font-weight: 600;
  text-align: center; margin-bottom: 12px;
}
.lang-option {
  display: flex; align-items: center; gap: 12px;
  width: 100%; padding: 14px 16px; margin-bottom: 8px;
  border: 1.5px solid var(--line); border-radius: 14px;
  background: var(--card-2);
  font-family: inherit; font-size: 15px; font-weight: 600; color: var(--ink);
  text-align: left; cursor: pointer;
  transition: all .16s var(--ease);
}
.lang-option:last-child { margin-bottom: 0; }
.lang-option:active { transform: scale(.985); }
.lang-option .flag { font-size: 22px; line-height: 1; }
.lang-option .name { flex: 1; }
.lang-option .check { color: var(--blue); font-size: 16px; font-weight: 700; }
`;
  fs.writeFileSync('public/assets/style.css', css, 'utf8');
  log(true, 'style.css 已加语言切换样式');
}

// ═════════ 5. 语法
for (const f of ['common.js', 'my.js']) {
  try { new Function(fs.readFileSync('public/assets/' + f, 'utf8')); console.log('  ✓ ' + f); }
  catch (e) { console.log('  ✗ ' + f + ' -> ' + e.message); }
}
