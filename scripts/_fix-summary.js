const fs = require('fs');
process.chdir(__dirname + '/..');
const f = 'public/assets/news.js';
const lines = fs.readFileSync(f, 'utf8').split('\n');

const idx = lines.findIndex((l) => l.includes('news-summary'));
if (idx < 0) {
  console.log('未找到 news-summary 行');
  process.exit(1);
}

console.log('原行:', lines[idx].trim());

// 中文模式不再显示英文摘要（避免中英混杂）
lines[idx] = '            ${lang() === \'en\' && it.summary ? `<div class="news-summary">${escapeHtml(it.summary)}</div>` : \'\'}';

fs.writeFileSync(f, lines.join('\n'), 'utf8');
console.log('新行:', lines[idx].trim());
