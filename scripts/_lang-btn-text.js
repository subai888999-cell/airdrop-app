const fs = require('fs');
process.chdir(__dirname + '/..');
const f = 'public/assets/common.js';
let c = fs.readFileSync(f, 'utf8');

const oldBlock = [
  '    const m = LANG_META[lang()] || LANG_META.zh;',
  '    btn.textContent = m.flag;',
  '    btn.title = m.name;',
].join('\n');

const newBlock = [
  '    const cur = lang();',
  "    btn.textContent = cur === 'zh' ? '\u4E2D' : 'EN';",
  '    btn.title = (LANG_META[cur] || LANG_META.zh).name;',
].join('\n');

if (c.includes(oldBlock)) {
  c = c.replace(oldBlock, newBlock);
  fs.writeFileSync(f, c, 'utf8');
  console.log('OK 按钮改为文字（中 / EN）');
} else {
  console.log('WARN 未匹配，当前片段：');
  const i = c.indexOf('function updateLangToggle');
  console.log(c.slice(i, i + 320));
}
