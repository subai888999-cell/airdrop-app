const fs = require('fs');
process.chdir(__dirname + '/..');
const f = 'server.js';
let s = fs.readFileSync(f, 'utf8');
let n = 0;

// 1. require news
if (!s.includes("require('./lib/news')")) {
  s = s.replace("const push = require('./lib/push');",
                "const push = require('./lib/push');\nconst news = require('./lib/news');");
  n++;
}

// 2. API 路由
const anchor = '  // 当前用户该收到的预告';
const route = [
  '  // ---------------- 加密新闻资讯 ----------------',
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
  '',
  anchor,
].join('\n');

if (!s.includes('/api/news')) { s = s.replace(anchor, route); n++; }

// 3. 启动时初始化
if (!s.includes('news.start()')) {
  s = s.replace('push.startScheduler(readDb, writeDb);',
                'push.startScheduler(readDb, writeDb);\nnews.start();');
  n++;
}

fs.writeFileSync(f, s, 'utf8');
console.log('修改', n, '处');

// 校验
['require(\'./lib/news\')', '/api/news', 'news.start()'].forEach((k) => {
  console.log('  ' + (s.includes(k) ? '✓' : '✗') + ' ' + k);
});
