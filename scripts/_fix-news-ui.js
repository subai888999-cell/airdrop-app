const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

// ═════════ 1. 中文源改成中文名（中文界面不出现英文）
let n = fs.readFileSync('lib/news.js', 'utf8');
let c1 = 0;
const renames = [
  ["key: 'panews', name: 'PANews', lang: 'zh'", "key: 'panews', name: 'PA快讯', lang: 'zh'"],
  ["key: 'wublock', name: '吴说', lang: 'zh'", "key: 'wublock', name: '吴说', lang: 'zh'"],
  ["key: 'gnews-zh', name: '加密资讯', lang: 'zh'", "key: 'gnews-zh', name: '加密资讯', lang: 'zh'"],
];
for (const [a, b] of renames) if (n.includes(a) && a !== b) { n = n.replace(a, b); c1++; }
fs.writeFileSync('lib/news.js', n, 'utf8');
log(c1 > 0, '中文源名已改（' + c1 + ' 个）');

// ═════════ 2. 删除顶部黄色横幅
let h = fs.readFileSync('public/news.html', 'utf8');
const oldBanner = `      <div class="banner" id="banner">
        <span class="banner-icon" id="banner-icon"></span>
        <span id="banner-text">正在获取最新资讯…</span>
      </div>
`;
if (h.includes(oldBanner)) {
  h = h.replace(oldBanner, '');
  // hero-top 只剩主题按钮，右对齐
  h = h.replace('<div class="hero-top">', '<div class="hero-top" style="justify-content:flex-end">');
  fs.writeFileSync('public/news.html', h, 'utf8');
  log(true, 'news.html 已删除黄色横幅');
} else {
  log(false, 'news.html 横幅未匹配');
}

// ═════════ 3. news.js 兜底（banner 元素已不存在）
let nj = fs.readFileSync('public/assets/news.js', 'utf8');
if (!nj.includes("if (bannerEl) bannerEl")) {
  nj = nj.replace(/bannerEl\.textContent = /g, 'if (bannerEl) bannerEl.textContent = ');
  nj = nj.replace(/bannerEl\.innerHTML = /g, 'if (bannerEl) bannerEl.innerHTML = ');
  fs.writeFileSync('public/assets/news.js', nj, 'utf8');
  log(true, 'news.js banner 已加空值保护');
} else log(false, 'news.js 已有保护');

// ═════════ 4. 语法检查
for (const f of ['lib/news.js', 'public/assets/news.js']) {
  try { new Function(fs.readFileSync(f, 'utf8')); console.log('  ✓ ' + f); }
  catch (e) { console.log('  ✗ ' + f + ' -> ' + e.message); }
}
