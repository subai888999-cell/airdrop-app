const fs = require('fs');
process.chdir(__dirname + '/..');
const f = 'public/assets/common.js';
let s = fs.readFileSync(f, 'utf8');

const oldInit = [
  '  function initTheme() {',
  '    const saved = localStorage.getItem(THEME_KEY);',
  "    applyTheme(saved === 'light' || saved === 'dark' ? saved : systemTheme());",
  '  }',
].join('\n');

const newInit = [
  '  function initTheme() {',
  '    // ?theme=light|dark 可直接指定（调试 / 分享用）',
  '    const q = new URLSearchParams(location.search).get(\'theme\');',
  '    if (q === \'light\' || q === \'dark\') { applyTheme(q); return; }',
  '    const saved = localStorage.getItem(THEME_KEY);',
  '    applyTheme(saved === \'light\' || saved === \'dark\' ? saved : systemTheme());',
  '  }',
].join('\n');

if (s.includes(oldInit)) {
  s = s.replace(oldInit, newInit);
  fs.writeFileSync(f, s, 'utf8');
  console.log('OK 已支持 ?theme= 参数');
} else {
  console.log('WARN 未匹配，当前 initTheme:');
  const i = s.indexOf('function initTheme');
  console.log(s.slice(i, i + 200));
}
