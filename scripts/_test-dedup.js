const B = 'http://127.0.0.1:5178';
const H = { 'Content-Type': 'application/json' };
const A = { 'Content-Type': 'application/json', 'x-admin-key': 'admin888' };

const post = (body) => fetch(B + '/api/visit', { method: 'POST', headers: H, body: JSON.stringify(body) }).then((r) => r.json());

(async () => {
  // 清空旧设备
  const before = await fetch(B + '/api/admin/devices', { headers: A }).then((r) => r.json());
  for (const d of before.devices || []) {
    await fetch(B + '/api/admin/devices/' + d.id, { method: 'DELETE', headers: A });
  }
  console.log('  清空旧设备:', (before.devices || []).length, '条\n');

  // ── 场景1：同一 deviceId 连续上报 5 次
  console.log('【场景1】同一设备上报 5 次（带 deviceId）');
  for (let i = 1; i <= 5; i++) {
    const r = await post({ deviceId: 'w_test_abc123', model: 'iPhone 15 Pro', os: 'iOS 18.1', platform: 'ios' });
    console.log(`  第${i}次 -> ${r.deduped ? '已存在，跳过' : '新增'}`);
  }
  let devs = await fetch(B + '/api/admin/devices', { headers: A }).then((r) => r.json());
  console.log(`  => 设备表共 ${devs.devices.length} 条（应为 1）`);
  console.log(`     访问次数: ${devs.devices[0] && devs.devices[0].visitCount}`);

  // ── 场景2：不同设备
  console.log('\n【场景2】另一台设备上报');
  const r2 = await post({ deviceId: 'w_test_def456', model: 'iPhone 14', os: 'iOS 17.2', platform: 'ios' });
  console.log(`  -> ${r2.deduped ? '已存在' : '新增'}`);
  devs = await fetch(B + '/api/admin/devices', { headers: A }).then((r) => r.json());
  console.log(`  => 设备表共 ${devs.devices.length} 条（应为 2）`);

  // ── 场景3：无 deviceId，靠 IP+机型+系统 指纹
  console.log('\n【场景3】客户端没传 deviceId，靠指纹去重（连续 3 次）');
  for (let i = 1; i <= 3; i++) {
    const r = await post({ model: 'Android Phone', os: 'Android 14', platform: 'web' });
    console.log(`  第${i}次 -> ${r.deduped ? '已存在，跳过' : '新增'}`);
  }
  devs = await fetch(B + '/api/admin/devices', { headers: A }).then((r) => r.json());
  console.log(`  => 设备表共 ${devs.devices.length} 条（应为 3）`);

  console.log('\n=== 最终设备表 ===');
  for (const d of devs.devices) {
    console.log(`  ${String(d.model).padEnd(16)} ${String(d.os).padEnd(12)} 访问${d.visitCount || 1}次  ${d.region || '-'}`);
  }
})();
