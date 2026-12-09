const fs = require('fs');
process.chdir(__dirname + '/..');
const f = 'public/assets/admin.js';
let s = fs.readFileSync(f, 'utf8');
const before = s;

const pairs = [
  // 设置页预览：蓝色小标签
  ['background:#eaf0ff;color:#2f5bea', 'background:var(--bd-blue-soft);color:var(--bd-blue)'],
  // 次要说明文字
  ['color:#8b949e', 'color:var(--bd-text-2)'],
  // 三级灰字
  ['color:#5b6675', 'color:var(--bd-text-3)'],
  // 强调正文
  ['color:#c9d1d9', 'color:var(--bd-text)'],
  // 表格主标题（白字 → 主题色）
  ['<b style="color:#fff">', '<b style="color:var(--bd-text)">'],
];

let n = 0;
for (const [a, b] of pairs) {
  const c = s.split(a).length - 1;
  if (c > 0) { s = s.split(a).join(b); n += c; }
}
fs.writeFileSync(f, s, 'utf8');
console.log('替换', n, '处');

// 检查残留
const left = (s.match(/style="[^"]*#[0-9a-fA-F]{3,6}/g) || []);
console.log('剩余内联色值:', left.length ? left.join('\n  ') : '无');
