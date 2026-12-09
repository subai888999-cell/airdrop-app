const fs = require('fs');
process.chdir(__dirname + '/..');
const f = 'lib/news.js';
let s = fs.readFileSync(f, 'utf8');
let n = 0;

// 1. 引入翻译 + 频率改 1 小时
if (!s.includes("require('./translate')")) {
  s = s.replace("const path = require('path');",
                "const path = require('path');\nconst translate = require('./translate');");
  n++;
}

s = s.replace('const REFRESH_MS = 30 * 60 * 1000; // 30 分钟',
              'const REFRESH_MS = 60 * 60 * 1000; // 1 小时');

// 2. 每轮翻译条数（有邮箱额度高，可以多翻）
if (!s.includes('TRANSLATE_PER_ROUND')) {
  s = s.replace("const MAX_ITEMS = 120;          // 缓存上限",
    "const MAX_ITEMS = 120;          // 缓存上限\n"
    + "// 每轮新翻译多少条标题（受 MyMemory 每日额度限制，填了邮箱额度涨 10 倍）\n"
    + "const TRANSLATE_PER_ROUND = process.env.TRANSLATE_EMAIL ? 18 : 4;");
  n++;
}

// 3. fetchAll 里加翻译
const oldReturn = `  return {
    updatedAt: new Date().toISOString(),
    count: list.length,
    sources: status,
    items: list,
  };`;
const newReturn = `  // 给英文标题补中文译文（只翻没翻过的，结果永久缓存）
  await attachTranslation(list);

  return {
    updatedAt: new Date().toISOString(),
    count: list.length,
    sources: status,
    translate: translate.stats(),
    items: list,
  };`;
if (s.includes(oldReturn)) { s = s.replace(oldReturn, newReturn); n++; }

// 4. 插入 attachTranslation 函数
const fnAnchor = '// ---------------------------------------------------------------- 缓存';
const fn = `// ---------------------------------------------------------------- 翻译
/** 给列表里的英文标题补中文，只处理还没有译文的 */
async function attachTranslation(list) {
  const need = [];
  const seen = new Set();
  for (const it of list) {
    if (it.titleZh) continue;
    if (need.includes(it.title)) continue;
    need.push(it.title);
    if (need.length >= TRANSLATE_PER_ROUND) break;   // 控制每轮额度
  }
  if (!need.length) return;

  let map;
  try {
    map = await translate.translateBatch(need, TRANSLATE_PER_ROUND);
  } catch (e) {
    console.error('[news] 翻译失败', e.message);
    return;
  }
  if (!map || !map.size) return;

  for (const it of list) {
    if (!it.titleZh) {
      const zh = map.get(it.title);
      if (zh) it.titleZh = zh;
    }
  }
}

` + fnAnchor;
if (!s.includes('attachTranslation')) { s = s.replace(fnAnchor, fn); n++; }

// 5. 缓存复用时保留 titleZh
// （readCache 原样返回，不需要改）

fs.writeFileSync(f, s, 'utf8');
console.log('修改', n, '处');
console.log('  REFRESH_MS:', /REFRESH_MS = (.*);/.exec(s)?.[1]);
console.log('  TRANSLATE_PER_ROUND:', /TRANSLATE_PER_ROUND = (.*);/.exec(s)?.[1]);
