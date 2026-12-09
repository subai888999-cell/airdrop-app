/* ============ 图标库 + 主题（插入到 common.js） ============ */
const ICON_PATCH = String.raw`
  // ---------------------------------------------------------------- 图标（线性风格，currentColor）
  const SVG = (d, extra) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
    + 'stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '>' + d + '</svg>';

  const ICONS = {
    gift: SVG('<path d="M20 12v9H4v-9"/><rect x="2" y="7" width="20" height="5" rx="1.2"/>'
      + '<path d="M12 22V7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/>'
      + '<path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>'),
    check: SVG('<path d="M22 11.1V12a10 10 0 1 1-5.9-9.1"/><path d="M22 4L12 14l-3-3"/>'),
    user: SVG('<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'),
    clock: SVG('<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 1.8"/>'),
    right: SVG('<path d="M9 6l6 6-6 6"/>'),
    left: SVG('<path d="M15 6l-6 6 6 6"/>'),
    arrow: SVG('<path d="M5 12h13M13 6l6 6-6 6"/>'),
    share: SVG('<path d="M4 12.5V20a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.5"/>'
      + '<path d="M16 6.5L12 2.5l-4 4"/><path d="M12 2.5v13"/>'),
    close: SVG('<path d="M18 6L6 18M6 6l12 12"/>'),
    alert: SVG('<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>'
      + '<path d="M12 9v4M12 17h.01"/>'),
    inbox: SVG('<path d="M22 12h-6l-2 3h-4l-2-3H2"/>'
      + '<path d="M5.4 5.1L2 12v5a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5l-3.4-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.8 1.1z"/>'),
    settings: SVG('<circle cx="12" cy="12" r="3"/>'
      + '<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33'
      + ' 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06'
      + 'a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09'
      + 'A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6'
      + 'a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06'
      + 'a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09'
      + 'a1.65 1.65 0 0 0-1.51 1z"/>'),
    sun: SVG('<circle cx="12" cy="12" r="4"/>'
      + '<path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    moon: SVG('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
    hourglass: SVG('<path d="M6 2h12M6 22h12"/><path d="M6 2c0 5 6 6 6 10 0-4 6-5 6-10"/>'
      + '<path d="M6 22c0-5 6-6 6-10 0 4 6 5 6 10"/>'),
    copy: SVG('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
    logout: SVG('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>'),
  };

  // ---------------------------------------------------------------- 主题
  const THEME_KEY = 'airdrop_theme';

  function systemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function currentTheme() {
    return document.documentElement.dataset.theme || systemTheme();
  }

  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#0b0f14' : '#f2f5fb');
    updateThemeButton();
  }

  /** 首次进入：有存过就用存的，没有就跟随系统 */
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    applyTheme(saved === 'light' || saved === 'dark' ? saved : systemTheme());
  }

  function toggleTheme() {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
    return next;
  }

  function updateThemeButton() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    const t = currentTheme();
    // 深色时显示太阳（点了变浅色），浅色时显示月亮
    btn.innerHTML = t === 'dark' ? ICONS.sun : ICONS.moon;
    btn.setAttribute('aria-label', t === 'dark' ? '切换到浅色模式' : '切换到深色模式');
  }

  // 系统主题变化时，只有用户没手动选过才跟随
  if (window.matchMedia) {
    try {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (!localStorage.getItem(THEME_KEY)) applyTheme(e.matches ? 'dark' : 'light');
      });
    } catch (err) { /* 老浏览器忽略 */ }
  }
`;

const fs = require('fs');
const COMMON = __dirname + '/../public/assets/common.js';
let src = fs.readFileSync(COMMON, 'utf8');

// 1) 在 GRADS 定义之后插入图标 + 主题
const anchor = '  const TOKEN_KEY = \'airdrop_token\';';
if (!src.includes('const ICONS = {')) {
  src = src.replace(anchor, ICON_PATCH.trim() + '\n\n' + anchor);
  console.log('OK 插入图标与主题模块');
} else {
  console.log('- 已存在，跳过');
}

// 2) 启动时初始化主题
const startAnchor = "  if (document.readyState === 'loading') {";
if (!src.includes('initTheme();')) {
  src = src.replace(startAnchor, '  initTheme();\n  document.addEventListener(\'click\', (e) => {\n    if (e.target.closest(\'#theme-toggle\')) { e.preventDefault(); toggleTheme(); }\n  });\n\n' + startAnchor);
  console.log('OK 主题初始化已挂载');
}

// 3) 导出
src = src.replace(
  'token, currentUser, setAuth, logout,',
  'token, currentUser, setAuth, logout, ICONS, toggleTheme, initTheme, currentTheme, applyTheme, updateThemeButton,'
);

fs.writeFileSync(COMMON, src, 'utf8');
console.log('done');
