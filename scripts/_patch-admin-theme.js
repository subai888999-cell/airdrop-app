const fs = require('fs');
process.chdir(__dirname + '/..');
const f = 'public/admin.html';
let h = fs.readFileSync(f, 'utf8');
let n = 0;

// 1. head 里插入主题初始化脚本
const THEME = '<script>(function(){try{var t=localStorage.getItem("airdrop_theme");'
  + 'if(t!=="light"&&t!=="dark"){t=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}'
  + 'document.documentElement.dataset.theme=t;}catch(e){}})();</script>';

if (!h.includes('airdrop_theme')) {
  h = h.replace('</head>', '  ' + THEME + '\n</head>');
  n++;
  console.log('OK 主题初始化脚本已插入 head');
} else {
  console.log('- 主题脚本已存在');
}

// 2. 顶栏加主题切换按钮
const oldRight = '      <div class="right">\n        <span><span class="dot"></span><span id="top-health">服务正常</span></span>';
const newRight = '      <div class="right">\n'
  + '        <button class="bd-theme" id="theme-toggle" aria-label="切换主题"></button>\n'
  + '        <span><span class="dot"></span><span id="top-health">服务正常</span></span>';

if (h.includes(oldRight)) { h = h.replace(oldRight, newRight); n++; console.log('OK 顶栏主题按钮已加'); }
else console.log('WARN 顶栏结构未匹配');

fs.writeFileSync(f, h, 'utf8');
console.log('共修改', n, '处');
