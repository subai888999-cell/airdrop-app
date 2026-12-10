const fs = require('fs');
process.chdir(__dirname + '/..');
const f = 'public/assets/admin.js';
let a = fs.readFileSync(f, 'utf8');

const old = 'filters: { air: {}, user: {}, dev: {}, claim: {} },';
const neu = [
  'filters: {',
  '    air: {}, user: {},',
  '    dev: (function () {',
  '      const q = new URLSearchParams(location.search);',
  "      const from = q.get('from') || '';",
  "      const to = q.get('to') || '';",
  '      return (from || to) ? { from: from, to: to } : {};',
  '    })(),',
  '    claim: {},',
  '  },',
].join('\n');

if (a.includes(old) && !a.includes("q.get('from')")) {
  a = a.replace(old, neu);
  fs.writeFileSync(f, a, 'utf8');
  console.log('OK 已支持 URL 时间参数 ?from=&to=');
} else {
  console.log('跳过（已存在或未匹配）');
}

try { new Function(a); console.log('  ✓ 语法通过'); } catch (e) { console.log('  ✗ ' + e.message); }
