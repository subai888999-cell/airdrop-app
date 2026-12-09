const fs = require('fs');
process.chdir(__dirname + '/..');
const B = String.fromCharCode(96);
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

// ─────────── 1. common.js：英文撇号
let c = fs.readFileSync('public/assets/common.js', 'utf8');
const oldLine = "'my.pushNoteBody': 'Share once to get tomorrow's airdrops at 08:00. Without sharing, you get today's list at 09:00.',";
const newLine = "'my.pushNoteBody': 'Share once to get tomorrow" + '\\u2019' + "s airdrops at 08:00. Without sharing, you get today" + '\\u2019' + "s list at 09:00.',";
if (c.includes(oldLine)) { c = c.replace(oldLine, newLine); log(true, 'common.js 撇号已修'); }
else log(false, 'common.js 撇号未匹配');
fs.writeFileSync('public/assets/common.js', c, 'utf8');

// ─────────── 2. my.js：单引号里含 ${} 的行改成反引号
let m = fs.readFileSync('public/assets/my.js', 'utf8');
const lines = m.split('\n');
let fixed = 0;

for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  // 含 ${t( 但没有反引号，且以 ' 包裹的片段
  if (l.includes('${') && !l.includes(B)) {
    // 只把「单引号包住的整段」换成反引号： 'xxx${...}yyy'
    const replaced = l.replace(/'([^']*(?:\$\{[^}]*\})[^']*)'/g, B + '$1' + B);
    if (replaced !== l) { lines[i] = replaced; fixed++; }
  }
}
fs.writeFileSync('public/assets/my.js', lines.join('\n'), 'utf8');
log(fixed > 0, 'my.js 修 ' + fixed + ' 行');

// ─────────── 3. 复查所有文件
const files = ['common.js', 'home.js', 'news.js', 'claimed.js', 'my.js', 'detail.js'];
for (const f of files) {
  try {
    new Function(fs.readFileSync('public/assets/' + f, 'utf8'));
    console.log('  ✓ ' + f);
  } catch (e) {
    console.log('  ✗ ' + f + ' -> ' + e.message);
  }
}
