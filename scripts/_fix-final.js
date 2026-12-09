const fs = require('fs');
process.chdir(__dirname + '/..');

// ─────────── 1. 撇号前的反斜杠（正则，稳妥）
let c = fs.readFileSync('public/assets/common.js', 'utf8');
const before = c;
c = c.replace(/\\\u2019/g, '\u2019');       // \’  ->  ’
c = c.replace(/\\u2019/g, '\u2019');        // 字面 \u2019 -> ’
// 顺带处理可能残留的双空格
c = c.replace(/Today\u2019\s+s/g, 'Today\u2019s');
c = c.replace(/tomorrow\u2019\s+s/g, 'tomorrow\u2019s');
c = c.replace(/today\u2019\s+s/g, 'today\u2019s');

if (c !== before) {
  fs.writeFileSync('public/assets/common.js', c, 'utf8');
  console.log('OK common.js 撇号已清理');
}
const m = c.match(/'home\.title':\s*'([^']*)'/g);
console.log('  检查:', m ? m.join(' | ') : '-');

// ─────────── 2. 重新补英文标题（现在后端支持了）
(async () => {
  const B = 'http://127.0.0.1:5178';
  const H = { 'Content-Type': 'application/json', 'x-admin-key': 'admin888' };
  const map = {
    'zkBase 测试网': 'zkBase Testnet',
    'LayerSwap 代币领取': 'LayerSwap Token Claim',
    'Orbita 交互任务': 'Orbita Quests',
    'Manta 生态空投': 'Manta Ecosystem Airdrop',
    'Scroll 快照登记': 'Scroll Snapshot Registration',
  };
  const list = await fetch(B + '/api/admin/airdrops', { headers: H }).then((r) => r.json());
  for (const a of list.airdrops) {
    const en = map[a.title];
    if (!en) continue;
    await fetch(B + '/api/admin/airdrops/' + a.id, {
      method: 'PUT', headers: H,
      body: JSON.stringify({ title: a.title, titleEn: en }),
    });
    console.log('  已补:', a.title, '->', en);
  }
  const check = await fetch(B + '/api/bootstrap').then((r) => r.json());
  console.log('  验证 titleEn:', check.airdrops[0].titleEn || '(空)');
})();
