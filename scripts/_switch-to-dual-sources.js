const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

// ─────────────── 1. server.js：/api/news 支持 lang
let s = fs.readFileSync('server.js', 'utf8');

const oldApi = [
  "  if (p === '/api/news' && m === 'GET') {",
  "    const q = new URL(req.url, 'http://x').searchParams;",
  "    if (q.get('refresh') === '1') await news.refresh(true);",
  '    let cache = news.readCache();',
  '    if (!cache || !cache.items || !cache.items.length) {',
  '      await news.refresh();',
  '      cache = news.readCache();',
  '    }',
  '    return json(res, 200, cache || { items: [], count: 0, updatedAt: null, sources: [] });',
  '  }',
].join('\n');

const newApi = [
  "  if (p === '/api/news' && m === 'GET') {",
  "    const q = new URL(req.url, 'http://x').searchParams;",
  "    const lng = q.get('lang') === 'en' ? 'en' : 'zh';",
  "    if (q.get('refresh') === '1') await news.refresh();",
  '    let cache = news.readCache(lng);',
  '    if (!cache || !cache.items || !cache.items.length) {',
  '      await news.refresh();',
  '      cache = news.readCache(lng);',
  '    }',
  "    return json(res, 200, cache || { lang: lng, items: [], count: 0, updatedAt: null, sources: [] });",
  '  }',
].join('\n');

if (s.includes(oldApi)) { s = s.replace(oldApi, newApi); log(true, 'server.js /api/news 支持 lang'); }
else log(false, 'server.js 旧接口未匹配');

fs.writeFileSync('server.js', s, 'utf8');

// ─────────────── 2. news.js：按语言请求
let n = fs.readFileSync('public/assets/news.js', 'utf8');
const before = n;

// 请求带 lang
n = n.replace(
  "api('/api/news' + (force ? '?refresh=1' : ''))",
  "api('/api/news?lang=' + lang() + (force ? '&refresh=1' : ''))"
);

// 不再按 titleZh 判断，直接显示 title（中文源本来就是中文）
n = n.replace(
  "    return lang() === 'zh' ? (it.titleZh || it.title) : it.title;",
  '    return it.title;'
);

// 摘要：中英都显示（各自语言内容）
n = n.replace(
  "            ${lang() === 'en' && it.summary ? `<div class=\"news-summary\">${escapeHtml(it.summary)}</div>` : ''}",
  '            ${it.summary ? `<div class="news-summary">${escapeHtml(it.summary)}</div>` : \'\'}'
);

fs.writeFileSync('public/assets/news.js', n, 'utf8');
log(n !== before, 'news.js 按语言请求 + 显示原文');
