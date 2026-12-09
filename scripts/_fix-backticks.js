const fs = require('fs');
process.chdir(__dirname + '/..');
const B = String.fromCharCode(96);   // `

const files = ['public/assets/home.js', 'public/assets/claimed.js', 'public/assets/news.js'];

for (const f of files) {
  let s = fs.readFileSync(f, 'utf8');
  const before = s;

  // 1. t(`key`) -> t('key')
  s = s.replace(new RegExp('t\\(' + B + '([\\w.]+)' + B + '\\)', 'g'), "t('$1')");

  // 2. 残留的「'`...`'」双层引号 -> 单层反引号
  s = s.replace(new RegExp("'(" + B + '[^' + B + ']*' + B + ")'", 'g'), '$1');

  // 3. 空字符串被误写成两个反引号
  s = s.replace(new RegExp(B + B, 'g'), "''");

  fs.writeFileSync(f, s, 'utf8');
  console.log('  ' + f + (s !== before ? ' 已修' : ' 无变化'));
}

// 检查结果
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8');
  const bad = (s.match(new RegExp('t\\(' + B, 'g')) || []).length;
  console.log('  ' + f + ' 剩余反引号 t(): ' + bad);
}
