const fs = require('fs');
process.chdir(__dirname + '/..');

const files = ['public/assets/home.js', 'public/assets/claimed.js', 'public/assets/news.js'];
const BT = String.fromCharCode(96);   // 反引号
const D = String.fromCharCode(36);    // $

for (const f of files) {
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  let hits = 0;
  const fixed = lines.map((l) => {
    // 行里有 ${ 但没有反引号，且被单引号包裹 → 换成反引号
    if (l.includes(D + '{') && !l.includes(BT)) {
      hits++;
      return l.replace(/'/g, BT);
    }
    return l;
  });
  fs.writeFileSync(f, fixed.join('\n'), 'utf8');
  console.log('  ' + f + ' -> 修复 ' + hits + ' 行');
}
