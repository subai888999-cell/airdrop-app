const fs = require('fs');
process.chdir(__dirname + '/..');
const f = 'public/assets/common.js';
let s = fs.readFileSync(f, 'utf8');

const oldFn = [
  '  function lang() {',
  "    const saved = localStorage.getItem(LANG_KEY);",
  "    if (saved === 'zh' || saved === 'en') return saved;",
  "    return (navigator.language || 'zh').toLowerCase().startsWith('zh') ? 'zh' : 'en';",
  '  }',
].join('\n');

const newFn = [
  '  function lang() {',
  '    // ?lang=zh|en 可直接指定（分享 / 调试用）',
  '    try {',
  "      const q = new URLSearchParams(location.search).get('lang');",
  "      if (q === 'zh' || q === 'en') return q;",
  '    } catch (e) { /* ignore */ }',
  "    const saved = localStorage.getItem(LANG_KEY);",
  "    if (saved === 'zh' || saved === 'en') return saved;",
  "    return (navigator.language || 'zh').toLowerCase().startsWith('zh') ? 'zh' : 'en';",
  '  }',
].join('\n');

if (s.includes(oldFn)) {
  s = s.replace(oldFn, newFn);
  fs.writeFileSync(f, s, 'utf8');
  console.log('OK lang() 已支持 URL 参数');
} else {
  console.log('WARN 未匹配，当前 lang 函数：');
  const i = s.indexOf('function lang()');
  console.log(s.slice(i, i + 260));
}
