#!/usr/bin/env node
'use strict';
/** 冒烟测试：后台 CRUD + 领取流程。用法：node scripts/smoke.js [baseUrl] */
const BASE = process.argv[2] || 'http://127.0.0.1:5178';
const KEY = process.env.ADMIN_KEY || 'admin888';

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra ? '  -> ' + JSON.stringify(extra) : '')); }
}

async function req(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (opts.admin) headers['x-admin-key'] = KEY;
  const res = await fetch(BASE + path, { ...opts, headers: { ...headers, ...(opts.headers || {}) } });
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  return { status: res.status, data };
}

(async () => {
  console.log('API 冒烟测试 @ ' + BASE + '\n');

  console.log('[1] 前台读取');
  const boot = await req('/api/bootstrap');
  ok('bootstrap 200', boot.status === 200);
  ok('有示例空投', boot.data.airdrops.length >= 3);
  ok('统计字段齐全', typeof boot.data.stats.claimable === 'number' && typeof boot.data.stats.maxReward === 'number');

  console.log('\n[2] 后台鉴权');
  const noKey = await req('/api/admin/airdrops');
  ok('无口令返回 401', noKey.status === 401);
  const badKey = await req('/api/admin/airdrops', { headers: { 'x-admin-key': 'wrong' } });
  ok('错口令返回 401', badKey.status === 401);
  const login = await req('/api/admin/login', { method: 'POST', body: JSON.stringify({ key: KEY }) });
  ok('口令校验通过', login.data && login.data.ok === true);

  console.log('\n[3] 新增空投');
  const bad = await req('/api/admin/airdrops', { method: 'POST', admin: true, body: JSON.stringify({ title: '' }) });
  ok('缺字段被拦截 400', bad.status === 400 && Array.isArray(bad.data.messages));
  const created = await req('/api/admin/airdrops', {
    method: 'POST', admin: true,
    body: JSON.stringify({
      title: '冒烟测试项目', icon: '', reward: '$5-$15', tag: '3分钟任务',
      deadline: '2027-01-01T23:59', intro: '测试用',
      cost: '0 Gas · 1 分钟',
      steps: '打开官方链接\n连接钱包\n点 Claim 领取',
      link: 'https://example.com/test', pinned: false, hidden: false,
    }),
  });
  ok('创建成功', created.status === 200 && created.data.item && created.data.item.id);
  const id = created.data && created.data.item && created.data.item.id;
  ok('步骤解析为 3 条', created.data.item.steps.length === 3, created.data.item.steps);

  console.log('\n[4] 前台立即可见');
  const boot2 = await req('/api/bootstrap');
  ok('新条目出现在首页', boot2.data.airdrops.some((a) => a.id === id));

  console.log('\n[5] 编辑 / 置顶');
  const upd = await req('/api/admin/airdrops/' + id, {
    method: 'PUT', admin: true,
    body: JSON.stringify({ title: '冒烟测试项目改', reward: '$8-$20', pinned: true }),
  });
  ok('PUT 成功', upd.status === 200 && upd.data.item.title === '冒烟测试项目改');
  ok('保留原有步骤', upd.data.item.steps.length === 3);
  const boot3 = await req('/api/bootstrap');
  ok('置顶后排在首位', boot3.data.airdrops[0].id === id, boot3.data.airdrops.map((a) => a.title));
  const un = await req('/api/admin/airdrops/' + id, { method: 'PATCH', admin: true, body: JSON.stringify({ pinned: false }) });
  ok('取消置顶成功', un.data.item.pinned === false);

  console.log('\n[6] 我已领取');
  const claim = await req('/api/claimed', { method: 'POST', body: JSON.stringify({ id }) });
  ok('领取成功', claim.status === 200);
  const boot4 = await req('/api/bootstrap');
  const stillInList = boot4.data.airdrops.some((a) => a.id === id);
  const inClaimed = boot4.data.claimed.some((c) => c.airdropId === id);
  ok('领取后移出首页并进入已领取列表', !stillInList && inClaimed);
  const claim2 = await req('/api/claimed', { method: 'POST', body: JSON.stringify({ id }) });
  ok('重复领取不重复记录', claim2.data.claimed.filter((c) => c.airdropId === id).length === 1);
  const unclaim = await req('/api/claimed/' + id, { method: 'DELETE' });
  ok('撤销领取成功', unclaim.status === 200);

  console.log('\n[7] 下架 / 删除');
  await req('/api/admin/airdrops/' + id, { method: 'PATCH', admin: true, body: JSON.stringify({ hidden: true }) });
  const boot5 = await req('/api/bootstrap');
  ok('下架后前台不可见', !boot5.data.airdrops.some((a) => a.id === id));
  const detailHidden = await req('/api/airdrops/' + id);
  ok('下架后详情 404', detailHidden.status === 404);
  const del = await req('/api/admin/airdrops/' + id, { method: 'DELETE', admin: true });
  ok('删除成功', del.status === 200);
  const boot6 = await req('/api/bootstrap');
  ok('删除后彻底消失', !boot6.data.airdrops.some((a) => a.id === id));

  console.log('\n[8] 截止时间自动过期');
  const exp = await req('/api/admin/airdrops', {
    method: 'POST', admin: true,
    body: JSON.stringify({
      title: '过期测试', reward: '$1-$2', tag: '可直接领',
      deadline: '2020-01-01T00:00', steps: 'a', link: 'https://example.com',
    }),
  });
  const expId = exp.data.item.id;
  const boot7 = await req('/api/bootstrap');
  const expItem = boot7.data.airdrops.find((a) => a.id === expId);
  ok('过期条目 expired=true', expItem && expItem.expired === true);
  const arr = boot7.data.airdrops;
  const firstExpiredIdx = arr.findIndex((a) => a.expired);
  ok('过期条目统一排在未过期之后',
    firstExpiredIdx > 0 && arr.slice(firstExpiredIdx).every((a) => a.expired));
  await req('/api/admin/airdrops/' + expId, { method: 'DELETE', admin: true });

  console.log('\n----------------------------------------');
  console.log(`通过 ${pass} 项，失败 ${fail} 项`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('测试异常：', e); process.exit(1); });
