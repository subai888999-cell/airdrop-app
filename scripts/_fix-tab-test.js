const fs = require('fs');
process.chdir(__dirname + '/..');
const f = 'scripts/verify-v2.js';
let s = fs.readFileSync(f, 'utf8');

const old = `  const tabsHtml = read('public/index.html');
  const tabCount = (tabsHtml.match(/class="tab[ "]/g) || []).length;
  rec('新增1 注册', '1.3', '底部导航 3 个 Tab：首页 / 已领取 / 我的',
    tabCount === 3 && tabsHtml.includes('>首页<') && tabsHtml.includes('>已领取<') && tabsHtml.includes('>我的<'),
    \`index.html 里 \${tabCount} 个 tab，标签齐全\`);`;

const neu = `  const tabsHtml = read('public/index.html');
  const tabCount = (tabsHtml.match(/class="tab[ "]/g) || []).length;
  rec('新增1 注册', '1.3', '底部导航：首页 / 资讯 / 已领取 / 我的',
    tabCount === 4 && tabsHtml.includes('>首页<') && tabsHtml.includes('>资讯<')
      && tabsHtml.includes('>已领取<') && tabsHtml.includes('>我的<'),
    \`index.html 里 \${tabCount} 个 tab，标签齐全（资讯页为后续新增）\`);`;

if (s.includes(old)) {
  s = s.replace(old, neu);
  fs.writeFileSync(f, s, 'utf8');
  console.log('OK 断言已更新为 4 个 tab');
} else {
  console.log('WARN 未匹配');
}
