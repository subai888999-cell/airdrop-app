const fs = require('fs');
process.chdir(__dirname + '/..');

const B = process.env.TARGET || 'http://127.0.0.1:5178';
const KEY = process.env.ADMIN_KEY || 'admin888';

const EN = {
  'zkBase 测试网': {
    introEn: 'zkBase is a ZK-Rollup based Ethereum L2; testnet interactions count toward the airdrop snapshot.',
    costEn: '~0.0005 ETH Gas · 3 min',
  },
  'LayerSwap 代币领取': {
    introEn: 'LayerSwap season 1 airdrop: past bridge users can claim LSW tokens directly.',
    costEn: '~0.0008 ETH Gas · 3 min',
  },
  'Orbita 交互任务': {
    introEn: 'Orbita privacy protocol launch event: one small swap puts you on the airdrop list.',
    costEn: '~0.0003 ETH Gas · 3 min',
  },
  'Manta 生态空投': {
    introEn: 'Manta Network ecosystem incentive round 2; holders can claim directly.',
    costEn: '0 Gas · 1 min',
  },
  'Scroll 快照登记': {
    introEn: 'Scroll mainnet address registration (already ended, kept as an expired sample).',
    costEn: '0 Gas · 1 min',
  },
};

(async () => {
  const H = { 'Content-Type': 'application/json', 'x-admin-key': KEY };
  const list = await fetch(B + '/api/admin/airdrops', { headers: H }).then((r) => r.json());
  let n = 0;
  for (const a of list.airdrops) {
    const en = EN[a.title];
    if (!en) continue;
    await fetch(B + '/api/admin/airdrops/' + a.id, {
      method: 'PUT', headers: H,
      body: JSON.stringify({ title: a.title, titleEn: a.titleEn || '', ...en }),
    });
    n++;
    console.log('  已补:', a.title);
  }
  const check = await fetch(B + '/api/bootstrap').then((r) => r.json());
  const a0 = check.airdrops[0];
  console.log('');
  console.log('  验证第一条:');
  console.log('    titleEn:', a0.titleEn || '(空)');
  console.log('    introEn:', (a0.introEn || '(空)').slice(0, 50));
  console.log('    costEn :', a0.costEn || '(空)');
})();
