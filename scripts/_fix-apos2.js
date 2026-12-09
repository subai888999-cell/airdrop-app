const fs = require('fs');
process.chdir(__dirname + '/..');
const f = 'public/assets/common.js';
let c = fs.readFileSync(f, 'utf8');

// 英文文案里的 ’ 统一换成 ASCII 单引号（转义），避免部分字体渲染出空隙
let n = 0;
c = c.replace(/(\ben: \{[\s\S]*?\n    \},)/, (block) => {
  return block.replace(/\u2019/g, "\\'");
});
fs.writeFileSync(f, c, 'utf8');

// 统计
const enPart = c.slice(c.indexOf('en: {'), c.indexOf('  };', c.indexOf('en: {')));
console.log('  英文块剩余 ’:', (enPart.match(/\u2019/g) || []).length);

try {
  new Function(c);
  console.log('  ✓ 语法通过');
} catch (e) {
  console.log('  ✗ ' + e.message);
}
