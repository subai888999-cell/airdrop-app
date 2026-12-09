const fs = require('fs');
process.chdir(__dirname + '/..');
function log(ok, msg) { console.log('  ' + (ok ? 'OK  ' : 'WARN ') + msg); }

// ─────────────── 1. claimed.js：删除「撤销」按钮
let c = fs.readFileSync('public/assets/claimed.js', 'utf8');
const undoBtn = '          <button class="mini-btn" data-undo="${item.id}" style="float:right;padding:3px 9px;font-size:11.5px">撤销</button>\n';
if (c.includes(undoBtn)) { c = c.replace(undoBtn, ''); log(true, 'claimed.js 撤销按钮已删'); }
else log(false, 'claimed.js 撤销按钮未匹配');

// 删掉撤销事件绑定整块
const bindRe = /\n    listEl\.querySelectorAll\('\[data-undo\]'\)\.forEach\(\(btn\) => \{[\s\S]*?\n    \}\);\n/;
if (bindRe.test(c)) { c = c.replace(bindRe, '\n'); log(true, 'claimed.js 撤销事件已删'); }
else log(false, 'claimed.js 撤销事件未匹配');

fs.writeFileSync('public/assets/claimed.js', c, 'utf8');

// ─────────────── 2. detail.js：删除「去项目官网查看」
let d = fs.readFileSync('public/assets/detail.js', 'utf8');
const linkRe = /\n\s*\$\{it\.link \? `<a class="official-link"[\s\S]*?<\/a>` : ''\}/;
if (linkRe.test(d)) { d = d.replace(linkRe, ''); log(true, 'detail.js 官网链接已删'); }
else log(false, 'detail.js 官网链接未匹配');
fs.writeFileSync('public/assets/detail.js', d, 'utf8');

// ─────────────── 3. index.html
let h = fs.readFileSync('public/index.html', 'utf8');

const dateLine = '    <div class="sub" id="today-label">—</div>\n';
if (h.includes(dateLine)) { h = h.replace(dateLine, ''); log(true, 'index.html 日期行已删'); }
else log(false, 'index.html 日期行未匹配');

const oldHeader = [
  '  <header class="hero">',
  '    <div class="banner" id="banner">',
  '      <span class="banner-icon">🎁</span>',
  '      <span id="banner-text">今日 0 个可领</span>',
  '    </div>',
  '    <h1>今日空投</h1>',
  '  </header>',
].join('\n');

const newHeader = [
  '  <header class="hero">',
  '    <div class="hero-top">',
  '      <div class="banner" id="banner">',
  '        <span class="banner-icon" id="banner-icon"></span>',
  '        <span id="banner-text">今日 0 个可领</span>',
  '      </div>',
  '      <button class="theme-toggle" id="theme-toggle" aria-label="切换深色模式"></button>',
  '    </div>',
  '    <h1>今日空投</h1>',
  '  </header>',
].join('\n');

if (h.includes(oldHeader)) { h = h.replace(oldHeader, newHeader); log(true, 'index.html 头部已更新'); }
else log(false, 'index.html 头部未匹配');

fs.writeFileSync('public/index.html', h, 'utf8');
console.log('done');
