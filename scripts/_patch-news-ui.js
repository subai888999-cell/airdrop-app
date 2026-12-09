const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

// ─────────────── 1. common.js：加 news 图标 + 统一填充 tab 图标
let c = fs.readFileSync('public/assets/common.js', 'utf8');
let n = 0;

if (!c.includes('news: SVG(')) {
  c = c.replace(
    "    sun: SVG(",
    "    news: SVG('<path d=\"M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2'/>"
    + "<path d=\"M18 14h-8M15 18h-5M10 6h8v4h-8z\"/>'),\n    sun: SVG("
  );
  n++;
}

if (!c.includes('function initTabIcons')) {
  const fn = [
    '  // 统一给底部 tab 填图标（各页面不用手写 SVG）',
    '  function initTabIcons() {',
    "    const map = { '/': ICONS.gift, '/news': ICONS.news, '/claimed': ICONS.check, '/my': ICONS.user };",
    "    document.querySelectorAll('.tabbar .tab').forEach((a) => {",
    "      const ico = a.querySelector('.ico');",
    "      const href = a.getAttribute('href');",
    '      if (ico && map[href] && !ico.innerHTML.trim()) ico.innerHTML = map[href];',
    '    });',
    '  }',
    '',
    '',
  ].join('\n');
  c = c.replace('  // ---------------------------------------------------------------- 底部三个 Tab', fn + '  // ---------------------------------------------------------------- 底部 Tab');
  n++;
}

// 启动时调用
if (!c.includes('initTabIcons();')) {
  c = c.replace("  initTheme();", "  initTheme();\n  initTabIcons();");
  // 若 DOM 还没好，等 DOMContentLoaded
  n++;
}

// 导出
c = c.replace('reportVisitOnce, detectDevice, tabbarHTML, mountTabbar,',
              'reportVisitOnce, detectDevice, tabbarHTML, mountTabbar, initTabIcons,');

fs.writeFileSync('public/assets/common.js', c, 'utf8');
log(n > 0, 'common.js 修改 ' + n + ' 处');

// ─────────────── 2. 四个页面的 tabbar 统一成 4 个 tab（图标留空由 JS 填）
const pages = ['public/index.html', 'public/claimed.html', 'public/my.html'];
const TABS = `
  <nav class="tabbar">
    <a class="tab TAB0" href="/">
      <span class="ico"></span>
      <span>首页</span>
    </a>
    <a class="tab TAB1" href="/news">
      <span class="ico"></span>
      <span>资讯</span>
    </a>
    <a class="tab TAB2" href="/claimed">
      <span class="ico"></span>
      <span>已领取</span>
    </a>
    <a class="tab TAB3" href="/my">
      <span class="ico"></span>
      <span>我的</span>
    </a>
  </nav>`;

const activeIdx = { 'public/index.html': 0, 'public/claimed.html': 2, 'public/my.html': 3 };
const newsIdx = 1;

for (const p of pages) {
  let h = fs.readFileSync(p, 'utf8');
  const re = /<nav class="tabbar">[\s\S]*?<\/nav>/;
  if (!re.test(h)) { log(false, p + ' 未找到 tabbar'); continue; }
  const idx = activeIdx[p];
  let tabs = TABS;
  for (let i = 0; i < 4; i++) tabs = tabs.replace('TAB' + i, i === idx ? 'active' : '');
  h = h.replace(re, tabs.trim());
  fs.writeFileSync(p, h, 'utf8');
  log(true, p + ' tabbar 已改为 4 个（当前第 ' + (idx + 1) + ' 个）');
}

// ─────────────── 3. news.html 修掉 q 变量残留 + 填 tab
let nh = fs.readFileSync('public/news.html', 'utf8');
nh = nh.replace('document.documentElement.dataset.theme=q||t;', 'document.documentElement.dataset.theme=t;');
let tabs = TABS;
for (let i = 0; i < 4; i++) tabs = tabs.replace('TAB' + i, i === newsIdx ? 'active' : '');
nh = nh.replace(/<nav class="tabbar">[\s\S]*?<\/nav>/, tabs.trim());
fs.writeFileSync('public/news.html', nh, 'utf8');
log(true, 'news.html 已修正');

// ─────────────── 4. CSS：tabbar 4 列 + 新闻卡片样式
let css = fs.readFileSync('public/assets/style.css', 'utf8');
css = css.replace('grid-template-columns: repeat(3, 1fr);\n  z-index: 30;', 'grid-template-columns: repeat(4, 1fr);\n  z-index: 30;');
if (!css.includes('.news-card')) {
  css += `
/* ================= 资讯页 ================= */
.news-card {
  background: var(--card);
  border-radius: var(--radius);
  padding: 14px;
  border: 1px solid var(--line);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition: transform .18s var(--ease), box-shadow .18s var(--ease);
  display: block;
}
@media (hover: hover) { .news-card:hover { box-shadow: var(--shadow); transform: translateY(-1px); } }
.news-card:active { transform: scale(.985); }

.news-top { display: flex; align-items: center; gap: 7px; margin-bottom: 9px; }
.news-src {
  font-size: 10.5px; font-weight: 800; letter-spacing: .3px;
  padding: 2px 7px; border-radius: 6px;
  color: #fff;
}
.news-time { font-size: 11.5px; color: var(--ink-3); margin-left: auto; }

.news-title {
  font-size: 15px; font-weight: 700; line-height: 1.45;
  color: var(--ink);
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical;
  overflow: hidden;
}
.news-summary {
  margin-top: 7px; font-size: 12.5px; color: var(--ink-3); line-height: 1.6;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
  overflow: hidden;
}
.news-body { display: flex; gap: 12px; }
.news-body .txt { flex: 1; min-width: 0; }
.news-thumb {
  width: 72px; height: 72px; flex: 0 0 72px; border-radius: 12px;
  overflow: hidden; background: var(--card-2); border: 1px solid var(--line);
}
.news-thumb img { width: 100%; height: 100%; object-fit: cover; }

.news-foot {
  margin-top: 10px; padding-top: 9px; border-top: 1px solid var(--line-2);
  display: flex; align-items: center; gap: 5px;
  font-size: 11.5px; color: var(--ink-3);
}
.news-foot svg { width: 12px; height: 12px; opacity: .7; }

.news-sources {
  display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px;
  font-size: 11px; color: var(--ink-3);
}
.news-sources span {
  padding: 2px 7px; border-radius: 6px;
  background: var(--card-2); border: 1px solid var(--line);
}
`;
}
fs.writeFileSync('public/assets/style.css', css, 'utf8');
log(true, 'style.css 已加资讯样式 + tab 4 列');
