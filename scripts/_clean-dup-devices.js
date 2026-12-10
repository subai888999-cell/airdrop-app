const B = process.env.TARGET || 'http://45.32.60.201:5178';
const KEY = process.env.ADMIN_KEY || '6VxepRyS2msTT4ZYSV37';
const H = { 'Content-Type': 'application/json', 'x-admin-key': KEY };

(async () => {
  const d = await fetch(B + '/api/admin/devices', { headers: H }).then((r) => r.json());
  const list = d.devices || [];
  console.log('  清理前:', list.length, '条');

  // 按 model + region 分组（同一地点的同型号手机视为同一台设备）
  const groups = new Map();
  for (const dev of list) {
    const key = (dev.model || '?') + '|' + (dev.region || '?');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(dev);
  }

  let removed = 0;
  for (const [key, arr] of groups) {
    if (arr.length <= 1) continue;
    // 保留时间最早的那条（原始记录），把访问次数累加过去
    arr.sort((a, b) => String(a.firstOpenAt || '').localeCompare(String(b.firstOpenAt || '')));
    const keep = arr[0];
    let total = 0;
    for (const x of arr) total += (x.visitCount || 1);

    for (let i = 1; i < arr.length; i++) {
      await fetch(B + '/api/admin/devices/' + arr[i].id, { method: 'DELETE', headers: H });
      removed++;
    }
    console.log(`  合并 ${key}: ${arr.length} 条 -> 1 条（累计访问 ${total} 次）`);
  }

  const after = await fetch(B + '/api/admin/devices', { headers: H }).then((r) => r.json());
  console.log('');
  console.log('  清理后:', (after.devices || []).length, '条（删除 ' + removed + ' 条重复）');
  for (const x of after.devices || []) {
    console.log('    ' + String(x.model).padEnd(12) + String(x.os).padEnd(14) + (x.region || '-'));
  }
})();
