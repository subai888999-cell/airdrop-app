const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

// ══════════════ 1. news.js 双语
let n = fs.readFileSync('public/assets/news.js', 'utf8');
const nOrig = n;

n = n.replace(
  "const { api, escapeHtml, toast, ICONS } = window.App;",
  "const { api, escapeHtml, toast, ICONS, t, lang } = window.App;"
);

// 相对时间
n = n.replace(
  `  function relTime(iso) {
    if (!iso) return '';
    const t = new Date(iso);
    if (isNaN(t.getTime())) return '';
    const diff = Date.now() - t.getTime();
    const min = Math.floor(diff / 60000);
    if (min < 1) return '刚刚';
    if (min < 60) return min + ' 分钟前';
    const h = Math.floor(min / 60);
    if (h < 24) return h + ' 小时前';
    const d = Math.floor(h / 24);
    if (d === 1) return '昨天';
    if (d < 7) return d + ' 天前';
    return (t.getMonth() + 1) + '-' + String(t.getDate()).padStart(2, '0');
  }`,
  `  function relTime(iso) {
    if (!iso) return '';
    const d0 = new Date(iso);
    if (isNaN(d0.getTime())) return '';
    const diff = Date.now() - d0.getTime();
    const min = Math.floor(diff / 60000);
    if (min < 1) return t('news.justNow');
    if (min < 60) return t('news.minsAgo', { n: min });
    const h = Math.floor(min / 60);
    if (h < 24) return t('news.hoursAgo', { n: h });
    const dd = Math.floor(h / 24);
    if (dd === 1) return t('news.yesterday');
    if (dd < 7) return t('news.daysAgo', { n: dd });
    return (d0.getMonth() + 1) + '-' + String(d0.getDate()).padStart(2, '0');
  }

  /** 中文模式优先用译文，没有就用英文原文 */
  function titleOf(it) {
    return lang() === 'zh' ? (it.titleZh || it.title) : it.title;
  }`
);

// 卡片标题用 titleOf
n = n.replace(
  '<div class="news-title">${escapeHtml(it.title)}</div>',
  '<div class="news-title">${escapeHtml(titleOf(it))}</div>'
);

// 摘要：中文模式且无译文时不显示英文摘要（避免中英混杂）
n = n.replace(
  "${it.summary ? `<div class=\"news-summary\">${escapeHtml(it.summary)}</div>` : ''}",
  "${(lang() === 'en' || it.titleZh) && it.summary ? `<div class=\"news-summary\">${escapeHtml(it.summary)}</div>` : ''}"
);

// 阅读原文
n = n.replace('<div class="news-foot">${ICONS.share}<span>阅读原文</span></div>',
  '<div class="news-foot">${ICONS.share}<span>${t(\'news.read\')}</span></div>');

// banner / 空状态 / 加载
n = n.replace("bannerEl.textContent = '暂无资讯';", "bannerEl.textContent = t('news.empty');");
n = n.replace(
  "bannerEl.innerHTML = `已更新 <b>${items.length}</b> 条 · ${srcNames.length} 个来源`;",
  "bannerEl.innerHTML = t('news.banner', { n: '<b>' + items.length + '</b>', s: srcNames.length });"
);
n = n.replace(
  "updatedEl.textContent = t && !isNaN(t.getTime())\n      ? `更新于 ${relTime(data.updatedAt)}`\n      : '';",
  "updatedEl.textContent = (updated && !isNaN(updated.getTime()))\n      ? t('news.updated', { t: relTime(data.updatedAt) })\n      : '';"
);
n = n.replace("const t = data.updatedAt ? new Date(data.updatedAt) : null;",
              "const updated = data.updatedAt ? new Date(data.updatedAt) : null;");
n = n.replace(
  `        暂时没有抓到资讯<br><small style="color:var(--ink-3)">下拉刷新试试</small></div>\`;`,
  `        \${t('news.empty')}<br><small style="color:var(--ink-3)">\${t('news.pullHint')}</small></div>\`;`
);
n = n.replace("listEl.innerHTML = `<div class=\"empty\"><span class=\"emoji\">${ICONS.hourglass}</span>加载中…</div>`;",
              "listEl.innerHTML = `<div class=\"empty\"><span class=\"emoji\">${ICONS.hourglass}</span>${t('news.loading')}</div>`;");
n = n.replace("加载失败：${escapeHtml(e.message)}<br>", "${t('news.fail')}: ${escapeHtml(e.message)}<br>");

fs.writeFileSync('public/assets/news.js', n, 'utf8');
log(n !== nOrig, 'news.js 双语改造');

// ══════════════ 2. 各页面 HTML：导航 + 标题加 data-i18n
const pages = {
  'public/index.html': [],
  'public/news.html': [],
  'public/claimed.html': [],
  'public/my.html': [],
};

const NAV = {
  '>首页<': 'nav.home',
  '>资讯<': 'nav.news',
  '>已领取<': 'nav.claimed',
  '>我的<': 'nav.my',
};

for (const p of Object.keys(pages)) {
  let h = fs.readFileSync(p, 'utf8');
  let changed = 0;

  // 导航文字
  for (const [from, key] of Object.entries(NAV)) {
    const re = new RegExp('<span' + from.replace('>', '>'));
    const target = '<span' + from.replace('>', ' data-i18n="' + key + '">');
    if (h.includes(target)) continue;
    if (h.includes('<span' + from)) { h = h.split('<span' + from).join(target); changed++; }
  }

  // 大标题
  const titles = {
    'public/index.html': ['<h1>今日空投</h1>', 'home.title'],
    'public/news.html': ['<h1>资讯</h1>', 'news.title'],
    'public/claimed.html': ['<h1 style="margin-top:6px">已领取</h1>', 'claimed.title'],
    'public/my.html': ['<h1 style="margin-top:6px">我的</h1>', 'my.title'],
  };
  if (titles[p]) {
    const [from, key] = titles[p];
    if (h.includes(from)) {
      const to = from.replace(/^(<h1[^>]*>)/, '$1').replace(/>([^<]+)<\/h1>$/, ' data-i18n="' + key + '">$1</h1>');
      // 简单处理：直接加属性
      const to2 = from.replace('<h1', '<h1 data-i18n="' + key + '"')
        .replace(/ data-i18n="([^"]+)"([^>]*)>[^<]+<\/h1>/, ' data-i18n="$1"$2></h1>');
      h = h.replace(from, to2);
      changed++;
    }
  }

  if (changed) { fs.writeFileSync(p, h, 'utf8'); log(true, p + ' 加 ' + changed + ' 个 i18n 标记'); }
}
