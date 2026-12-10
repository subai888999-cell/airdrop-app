const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

let s = fs.readFileSync('server.js', 'utf8');

// ═════════ 1. /api/visit 改为按设备指纹 upsert
const oldBlock = `    const rec = {
      id: uid('dev'),
      model,
      os,
      platform,
      ip,
      region: g.region || '未知',
      firstOpenAt: nowISO(),
      userId: user ? user.id : null,
    };
    db.devices.push(rec);
    writeDb(db);
    console.log('[visit]', model, os, ip, g.region);
    return json(res, 200, { ok: true, id: rec.id });`;

const newBlock = `    // 设备指纹：优先用客户端给的稳定 ID，没有就用 IP + 机型 + 系统 组合
    const clientId = String(body.deviceId || '').slice(0, 64);
    const fingerprint = clientId || (ip + '|' + model + '|' + os);

    // 同一设备只保留一条：已存在就更新最后活跃时间，不再新增
    const existing = db.devices.find((d) => d.fingerprint === fingerprint)
      || (clientId ? null : db.devices.find((d) => !d.fingerprint && d.ip === ip && d.model === model && d.os === os));

    if (existing) {
      existing.lastSeenAt = nowISO();
      existing.visitCount = (existing.visitCount || 1) + 1;
      existing.fingerprint = fingerprint;
      // 补全可能缺失的字段
      if (!existing.ip && ip) existing.ip = ip;
      if (user && !existing.userId) existing.userId = user.id;
      writeDb(db);
      console.log('[visit] 已存在，跳过', model, ip, '(第 ' + existing.visitCount + ' 次)');
      return json(res, 200, { ok: true, id: existing.id, deduped: true });
    }

    const rec = {
      id: uid('dev'),
      fingerprint,
      deviceId: clientId || null,
      model,
      os,
      platform,
      ip,
      region: g.region || '未知',
      firstOpenAt: nowISO(),
      lastSeenAt: nowISO(),
      visitCount: 1,
      userId: user ? user.id : null,
    };
    db.devices.push(rec);
    writeDb(db);
    console.log('[visit] 新增设备', model, os, ip, g.region);
    return json(res, 200, { ok: true, id: rec.id });`;

if (s.includes(oldBlock)) {
  s = s.replace(oldBlock, newBlock);
  log(true, 'server.js /api/visit 已改为去重 upsert');
} else {
  log(false, 'server.js /api/visit 未匹配');
}

// ═════════ 2. 数据迁移：合并历史重复设备
if (!s.includes('dedupeDevices')) {
  const migrateFn = `
/** 合并历史重复设备：指纹相同的只保留最早一条，累加访问次数 */
function dedupeDevices(db) {
  if (!Array.isArray(db.devices) || db.devices.length < 2) return 0;
  const byKey = new Map();
  let removed = 0;

  for (const d of db.devices) {
    const key = d.fingerprint || (d.ip + '|' + d.model + '|' + d.os);
    const hit = byKey.get(key);
    if (!hit) {
      d.fingerprint = key;
      d.visitCount = d.visitCount || 1;
      d.lastSeenAt = d.lastSeenAt || d.firstOpenAt;
      byKey.set(key, d);
    } else {
      // 保留时间最早的那条作为主记录
      const keep = (hit.firstOpenAt || '') <= (d.firstOpenAt || '') ? hit : d;
      const drop = keep === hit ? d : hit;
      keep.visitCount = (hit.visitCount || 1) + (d.visitCount || 1);
      keep.lastSeenAt = [hit.lastSeenAt, d.lastSeenAt, hit.firstOpenAt, d.firstOpenAt]
        .filter(Boolean).sort().pop();
      if (!keep.userId && drop.userId) keep.userId = drop.userId;
      byKey.set(key, keep);
      removed++;
    }
  }

  if (removed > 0) {
    db.devices = Array.from(byKey.values());
  }
  return removed;
}
`;
  // 插到 decorate 之前
  s = s.replace('function decorate(a, claimedIds) {', migrateFn + '\nfunction decorate(a, claimedIds) {');

  // readDb 后自动合并一次
  s = s.replace(
    '  db.devices = Array.isArray(db.devices) ? db.devices : [];',
    '  db.devices = Array.isArray(db.devices) ? db.devices : [];\n  if (dedupeDevices(db) > 0) { try { writeDb(db); } catch (e) { /* ignore */ } }'
  );
  log(true, '已加历史设备去重迁移');
}

fs.writeFileSync('server.js', s, 'utf8');

// ═════════ 3. 检查顺序问题（dedupeDevices 必须在 readDb 之前定义）
const fnPos = s.indexOf('function dedupeDevices');
const readDbPos = s.indexOf('function readDb');
console.log('  dedupeDevices 位置:', fnPos, '| readDb 位置:', readDbPos, fnPos > 0 && fnPos < readDbPos ? '✓ 顺序正确' : '⚠ 需要调整');

try { new Function(s.replace(/^#!.*\n/, '')); console.log('  ✓ server.js 语法通过'); }
catch (e) { console.log('  ✗ server.js -> ' + e.message); }
