const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

// ═════════ 1. my.js：fmtNext 按语言格式化日期
let m = fs.readFileSync('public/assets/my.js', 'utf8');

const oldFn = [
  '  function fmtNext(iso) {',
  "    if (!iso) return '\u2014';",
  '    const d = new Date(iso);',
  "    if (isNaN(d.getTime())) return '\u2014';",
  "    const p = (n) => String(n).padStart(2, '0');",
  '    return `${d.getMonth() + 1}\u6708${d.getDate()}\u65E5 ${p(d.getHours())}:${p(d.getMinutes())}`;',
  '  }',
].join('\n');

const newFn = [
  '  function fmtNext(iso) {',
  "    if (!iso) return '\u2014';",
  '    const d = new Date(iso);',
  "    if (isNaN(d.getTime())) return '\u2014';",
  "    const p = (n) => String(n).padStart(2, '0');",
  "    if (lang() === 'en') {",
  "      const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];",
  '      return `${MON[d.getMonth()]} ${d.getDate()}, ${p(d.getHours())}:${p(d.getMinutes())}`;',
  '    }',
  '    return `${d.getMonth() + 1}\u6708${d.getDate()}\u65E5 ${p(d.getHours())}:${p(d.getMinutes())}`;',
  '  }',
].join('\n');

if (m.includes(oldFn)) { m = m.replace(oldFn, newFn); log(true, 'my.js fmtNext 已双语'); }
else log(false, 'my.js fmtNext 未匹配');

fs.writeFileSync('public/assets/my.js', m, 'utf8');

// ═════════ 2. claimed.js：领取时间的「领取」后缀走 i18n
let c = fs.readFileSync('public/assets/claimed.js', 'utf8');
const oldTime = "    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())} \u9886\u53D6`;";
const newTime = "    const base = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;\n    return t('claimed.time', { t: base });";

if (c.includes(oldTime)) { c = c.replace(oldTime, newTime); log(true, 'claimed.js 领取时间已双语'); }
else log(false, 'claimed.js 领取时间未匹配');

fs.writeFileSync('public/assets/claimed.js', c, 'utf8');

// ═════════ 3. 顺带检查其他中文日期格式
const checks = [
  ['public/assets/detail.js', /\u6708[\s\S]{0,10}\u65E5/],
  ['public/assets/home.js', /\u6708[\s\S]{0,10}\u65E5/],
  ['public/assets/news.js', /\u6708[\s\S]{0,10}\u65E5/],
];
for (const [f, re] of checks) {
  const s = fs.readFileSync(f, 'utf8');
  const hits = s.match(re);
  console.log('  ' + f + ' 中文日期: ' + (hits ? '有 -> ' + hits[0] : '无'));
}

// ═════════ 4. 语法
for (const f of ['my.js', 'claimed.js']) {
  try { new Function(fs.readFileSync('public/assets/' + f, 'utf8')); console.log('  ✓ ' + f); }
  catch (e) { console.log('  ✗ ' + f + ' -> ' + e.message); }
}
