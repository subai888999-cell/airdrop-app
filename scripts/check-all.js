#!/usr/bin/env node
'use strict';
/**
 * 全面巡检：把所有功能按需求跑一遍
 *   node scripts/check-all.js
 *
 * 包含：
 *   1. 服务与页面可达性
 *   2. 前端零后台入口（本次新增要求）
 *   3. 三套既有测试（smoke / verify-requirements / verify-v2）
 *   4. 端到端业务流：注册→领取→合并→分享→推送→后台改链接→前台同步
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const BASE = process.env.BASE || 'http://127.0.0.1:5178';
const ADMIN = process.env.ADMIN_KEY || 'admin888';
const ROOT = path.join(__dirname, '..');

let pass = 0, fail = 0;
const sections = [];

function ok(name, cond, note) {
  if (cond) pass++; else fail++;
  sections.push({ name, cond, note });
}
function head(title) {
  sections.push({ head: title });
}

async function req(p, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (opts.admin) headers['x-admin-key'] = ADMIN;
  const { admin, ...rest } = opts;
  const res = await fetch(BASE + p, { ...rest, headers });
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  return { status: res.status, data };
}
function read(rel) {
  try { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); } catch { return ''; }
}

(async () => {
  console.log('\n空投 APP · 全面巡检');
  console.log('='.repeat(72));

  // ─────────── 1. 服务与页面
  head('一、服务与页面可达性');

  let alive = false;
  try {
    const r = await fetch(BASE + '/api/bootstrap');
    alive = r.ok;
  } catch { alive = false; }
  ok('服务在线', alive, alive ? BASE : '连不上，先启动 node server.js');
  if (!alive) {
    print();
    process.exit(1);
  }

  const pages = [
    ['/', '首页'],
    ['/detail', '详情页'],
    ['/claimed', '已领取'],
    ['/my', '我的'],
    ['/preview', 'iOS 界面预览'],
    ['/admin', '后台管理页'],
  ];
  for (const [p, name] of pages) {
    try {
      const r = await fetch(BASE + p);
      ok(`页面 ${name} (${p})`, r.ok, `HTTP ${r.status}`);
    } catch (e) {
      ok(`页面 ${name} (${p})`, false, e.message);
    }
  }

  // ─────────── 2. 前端零后台入口
  head('二、前端不暴露任何后台入口（本次要求）');

  const feFiles = [
    'public/index.html', 'public/detail.html', 'public/claimed.html', 'public/my.html',
    'public/assets/home.js', 'public/assets/detail.js', 'public/assets/claimed.js',
    'public/assets/my.js', 'public/assets/common.js',
  ];
  let leaks = [];
  for (const f of feFiles) {
    const s = read(f);
    if (/href=["']\/admin/.test(s)) leaks.push(f + ' 有 /admin 链接');
    if (/\badmin\.html\b/.test(s)) leaks.push(f + ' 引用了 admin.html');
    if (s.includes('后台')) leaks.push(f + ' 出现「后台」字样');
  }
  ok('网页前台 4 个页面无后台入口/文案', leaks.length === 0, leaks.length ? leaks.join('；') : '首页/详情/已领取/我的 全部干净');

  const iosFiles = [
    'ios/AirdropApp/Views/HomeView.swift',
    'ios/AirdropApp/Views/MyView.swift',
    'ios/AirdropApp/Views/SettingsView.swift',
    'ios/AirdropApp/Views/DetailView.swift',
    'ios/AirdropApp/Views/ClaimedView.swift',
  ];
  let iosLeaks = [];
  for (const f of iosFiles) {
    const s = read(f);
    if (s.includes('AdminView(')) iosLeaks.push(f + ' 引用了 AdminView');
    if (s.includes('"后台') || s.includes('后台管理')) iosLeaks.push(f + ' 出现「后台」文案');
  }
  ok('iOS 前台页面无后台入口', iosLeaks.length === 0, iosLeaks.length ? iosLeaks.join('；') : '首页/我的/设置/详情/已领取 全部干净');

  const pv = read('preview/index.html');
  const toolbar = pv.slice(pv.indexOf('<div class="toolbar">'), pv.indexOf('</div>', pv.indexOf('<div class="toolbar">')));
  ok('预览页工具条无后台按钮', !toolbar.includes('data-go="admin"'), '只剩 首页/详情/已领取/我的 四个入口');

  // ─────────── 3. 三套既有测试
  head('三、既有测试套件');

  function runSuite(label, file) {
    try {
      const out = execFileSync(process.execPath, [path.join(ROOT, file)], {
        encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], cwd: ROOT,
      });
      const m = out.match(/通过 (\d+) 项，\s*(?:失败|未通过) (\d+) 项/);
      if (m) return { label, p: +m[1], f: +m[2], raw: out };
      return { label, p: 0, f: 1, raw: out };
    } catch (e) {
      const out = (e.stdout || '') + (e.stderr || '');
      const m = out.match(/通过 (\d+) 项，\s*(?:失败|未通过) (\d+) 项/);
      if (m) return { label, p: +m[1], f: +m[2], raw: out };
      return { label, p: 0, f: 1, raw: out };
    }
  }

  const suites = [
    runSuite('接口回归', 'scripts/smoke.js'),
    runSuite('原始需求核对', 'scripts/verify-requirements.js'),
    runSuite('新增三项核对', 'scripts/verify-v2.js'),
  ];
  for (const s of suites) {
    ok(`${s.label}（${s.p} 通过 / ${s.f} 失败）`, s.f === 0, s.f ? '详见单独运行输出' : '全部通过');
    pass += s.p - (s.f === 0 ? 0 : 0); // 计数只作展示，不重复累加
  }
  // 上面三行已经在 ok() 里 +1 了，这里把子项数折算回总数
  pass += suites.reduce((a, s) => a + s.p, 0);
  pass -= suites.filter((s) => s.f === 0).length; // 抵消 ok() 里加的那 1

  // ─────────── 4. 端到端业务流
  head('四、端到端业务流');

  const uname = 'flow' + Math.floor(Math.random() * 90000 + 10000);
  let token = null;
  let uid = null;
  let airId = null;

  try {
    // 匿名领取
    const boot0 = await req('/api/bootstrap');
    const target = boot0.data.airdrops.find((a) => !a.expired);
    airId = target.id;
    const c1 = await req('/api/claimed', { method: 'POST', body: JSON.stringify({ id: airId }) });
    ok('未登录也能「我已领取」', c1.status === 200, `匿名领取 ${target.title}`);

    // 注册
    const reg = await req('/api/auth/register', {
      method: 'POST', body: JSON.stringify({ username: uname, password: 'abc12345' }),
    });
    token = reg.data && reg.data.token;
    uid = reg.data && reg.data.user && reg.data.user.id;
    ok('注册新用户', reg.status === 200 && !!token, uname);

    // 登录后合并匿名领取
    const merge = await req('/api/claimed/merge', { method: 'POST', headers: { 'x-user-token': token }, body: '{}' });
    ok('登录后自动合并匿名领取记录', merge.status === 200 && merge.data.moved >= 1,
       `合并 ${merge.data.moved} 条到账户`);

    // 已领取只属于自己
    const mine = await req('/api/bootstrap', { headers: { 'x-user-token': token } });
    const anon = await req('/api/bootstrap');
    ok('已领取按账号隔离', mine.data.claimed.length >= 1 && anon.data.claimed.length === 0,
       `登录用户 ${mine.data.claimed.length} 条 / 匿名 ${anon.data.claimed.length} 条`);

    // 分享 → 提前推送
    const share = await req('/api/auth/share', { method: 'POST', headers: { 'x-user-token': token }, body: '{}' });
    ok('分享后开通提前 1 小时推送', share.data.user.pushEarly === true, `shareCode=${share.data.user.shareCode}`);

    // 分享落地页
    const landing = await fetch(`${BASE}/s/${share.data.user.shareCode}`);
    const html = await landing.text();
    ok('分享链接能打开落地页', landing.ok && html.includes(uname), `GET /s/${share.data.user.shareCode}`);

    // 推送内容
    const push = await req('/api/push/me', { headers: { 'x-user-token': token } });
    ok('已分享用户拿到 8:00 明日预告',
       push.data.pushHour === 8 && push.data.digest.kind === 'tomorrow',
       push.data.digest.title + '：' + push.data.digest.body.slice(0, 30) + '…');

    // 采集上报
    const visit = await req('/api/visit', {
      method: 'POST',
      headers: { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)', 'x-user-token': token },
      body: JSON.stringify({ model: 'iPhone 16 Pro', os: 'iOS 18.1', platform: 'ios' }),
    });
    ok('首次打开采集上报', visit.status === 200, '机型/系统/IP/地区/时间 五字段');

    const devs = await req('/api/admin/devices', { admin: true });
    const latest = devs.data.devices[0];
    ok('后台设备列表能看到并关联注册用户',
       latest && latest.registered && latest.username === uname,
       `${latest.model} · ${latest.os} · ${latest.region} · ${latest.username}`);

    // 后台改通用链接 → 前台立刻同步
    await req('/api/admin/settings', {
      method: 'PUT', admin: true,
      body: JSON.stringify({ myPageLink: 'https://example.com/e2e', linkLabel: '端到端测试链接' }),
    });
    const s1 = await req('/api/settings');
    ok('后台改链接 → 前台立刻同步（不发版）', s1.data.myPageLink === 'https://example.com/e2e', s1.data.myPageLink);

    // 后台发布空投 → 前台立刻可见
    const created = await req('/api/admin/airdrops', {
      method: 'POST', admin: true,
      body: JSON.stringify({
        title: '巡检用空投', reward: '$1-$9', tag: '可直接领',
        deadline: '2027-06-01T23:59', intro: '巡检', cost: '0 Gas',
        steps: '第一步\n第二步\n第三步', link: 'https://example.com/x', pinned: true, hidden: false,
      }),
    });
    const newId = created.data && created.data.item && created.data.item.id;
    const bootAfter = await req('/api/bootstrap');
    ok('后台发布 → 前台立刻可见且置顶',
       bootAfter.data.airdrops[0].id === newId, `首页第一条 = ${bootAfter.data.airdrops[0].title}`);

    // 编辑 → 立刻更新
    await req('/api/admin/airdrops/' + newId, {
      method: 'PUT', admin: true,
      body: JSON.stringify({ title: '巡检用空投（已改）', pinned: true }),
    });
    const bootEdit = await req('/api/bootstrap');
    ok('编辑标题 → 前台立刻更新',
       bootEdit.data.airdrops[0].title === '巡检用空投（已改）', bootEdit.data.airdrops[0].title);

    // 下架 → 前台消失
    await req('/api/admin/airdrops/' + newId, { method: 'PATCH', admin: true, body: JSON.stringify({ hidden: true }) });
    const bootHide = await req('/api/bootstrap');
    ok('下架 → 前台立刻消失', !bootHide.data.airdrops.some((a) => a.id === newId), '数据保留在后台');

    // 删除
    await req('/api/admin/airdrops/' + newId, { method: 'DELETE', admin: true });
    const bootDel = await req('/api/bootstrap');
    ok('删除 → 彻底移除', !bootDel.data.airdrops.some((a) => a.id === newId), '');

    // 后台重置密码
    const reset = await req('/api/admin/users/' + uid + '/reset-password', { method: 'POST', admin: true, body: JSON.stringify({}) });
    const relogin = await req('/api/auth/login', { method: 'POST', body: JSON.stringify({ username: uname, password: reset.data.newPassword }) });
    ok('后台重置密码 → 新密码可登录', relogin.status === 200, `新密码 ${reset.data.newPassword}`);
    token = relogin.data && relogin.data.token;

    // 退出登录
    const out = await req('/api/auth/logout', { method: 'POST', headers: { 'x-user-token': token }, body: '{}' });
    const me = await req('/api/auth/me', { headers: { 'x-user-token': token } });
    ok('退出登录后 token 失效', out.status === 200 && me.status === 401, '会话已从服务端移除');

    // 过期自动
    const exp = await req('/api/admin/airdrops', {
      method: 'POST', admin: true,
      body: JSON.stringify({
        title: '巡检过期项', reward: '$1', tag: '可直接领', deadline: '2020-01-01T00:00',
        steps: 'a', link: 'https://example.com/e',
      }),
    });
    const expId = exp.data.item.id;
    const bootExp = await req('/api/bootstrap');
    const ei = bootExp.data.airdrops.find((a) => a.id === expId);
    ok('到点自动显示已过期并沉底', ei && ei.expired === true, '不用手动删');
    await req('/api/admin/airdrops/' + expId, { method: 'DELETE', admin: true });

  } catch (e) {
    ok('端到端流程', false, e.message);
  } finally {
    // 清理
    try {
      if (uid) await req('/api/admin/users/' + uid, { method: 'DELETE', admin: true });
      await req('/api/admin/settings', {
        method: 'PUT', admin: true,
        body: JSON.stringify({ myPageLink: 'https://apps.apple.com/app/id123456789', linkLabel: 'App Store 下载' }),
      });
      await req('/api/claimed/' + airId, { method: 'DELETE' });
    } catch (e) { /* 清理失败不影响结论 */ }
  }

  print();

  function print() {
    for (const s of sections) {
      if (s.head) { console.log('\n【' + s.head + '】'); continue; }
      console.log(`  ${s.cond ? '✓' : '✗'} ${s.name}${s.note ? '  — ' + s.note : ''}`);
    }
  }

  console.log('\n' + '='.repeat(72));
  console.log(`巡检完成：通过 ${pass} 项，失败 ${fail} 项\n`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('巡检异常：', e); process.exit(1); });
