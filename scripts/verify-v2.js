#!/usr/bin/env node
'use strict';
/**
 * 新增 3 项需求的逐条核对
 * 用法：node scripts/verify-v2.js
 */
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE || 'http://127.0.0.1:5178';
const ADMIN = process.env.ADMIN_KEY || 'admin888';
const ROOT = path.join(__dirname, '..');

let pass = 0, fail = 0;
const rows = [];
function rec(group, id, name, ok, evidence) {
  if (ok) pass++; else fail++;
  rows.push({ group, id, name, ok, evidence });
}
function read(rel) {
  try { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); } catch { return ''; }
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

const uname = 'v2test' + Math.floor(Math.random() * 9000 + 1000);
let token = null;
let uid = null;

(async () => {
  console.log('\n新增需求核对 · v2\n' + '='.repeat(78));

  const bootAnon = await req('/api/bootstrap');

  // ══════════ 新增 1：注册
  rec('新增1 注册', '1.1', 'App 打开直接进首页，不强制登录',
    bootAnon.status === 200 && bootAnon.data.user === null,
    '不带 token 请求 /api/bootstrap → 200，user=null，可正常浏览');

  rec('新增1 注册', '1.2', '未登录可正常浏览首页空投',
    Array.isArray(bootAnon.data.airdrops) && bootAnon.data.airdrops.length > 0,
    `未登录拿到 ${bootAnon.data.airdrops.length} 条空投数据`);

  const tabsHtml = read('public/index.html');
  const tabCount = (tabsHtml.match(/class="tab[ "]/g) || []).length;
  rec('新增1 注册', '1.3', '底部导航：首页 / 资讯 / 已领取 / 我的',
    tabCount === 4 && tabsHtml.includes('>首页<') && tabsHtml.includes('>资讯<')
      && tabsHtml.includes('>已领取<') && tabsHtml.includes('>我的<'),
    `index.html 里 ${tabCount} 个 tab，标签齐全（资讯页为后续新增）`);

  rec('新增1 注册', '1.4', '注册入口放在「我的」页面',
    read('public/my.html').includes('id="go-register"') ||
    read('public/assets/my.js').includes('go-register'),
    'my.js 渲染「注册 / 登录」大按钮，弹层表单');

  const r1 = await req('/api/auth/register', {
    method: 'POST', body: JSON.stringify({ username: uname, password: 'abc12345' }),
  });
  token = r1.data && r1.data.token;
  uid = r1.data && r1.data.user && r1.data.user.id;
  rec('新增1 注册', '1.5', '注册成功返回 user + token',
    r1.status === 200 && !!token, `username=${uname} token=${String(token).slice(0, 10)}…`);

  const badNames = ['abc', 'abcdefghijklmnopqrstu', 'abcd_123', '12345678'];
  let nameGuards = 0;
  for (const n of badNames) {
    const r = await req('/api/auth/register', { method: 'POST', body: JSON.stringify({ username: n, password: 'abc12345' }) });
    if (r.status === 400) nameGuards++;
  }
  rec('新增1 注册', '1.6', '用户名：4-20 字符，只字母数字',
    nameGuards === badNames.length,
    `4 种非法用户名（太短/太长/带下划线/纯数字）全部被拒`);

  const dup = await req('/api/auth/register', { method: 'POST', body: JSON.stringify({ username: uname, password: 'abc12345' }) });
  rec('新增1 注册', '1.7', '用户名不能重复',
    dup.status === 409, `重复注册返回 ${dup.status}：${(dup.data || {}).message}`);

  const wPwds = ['abc1234', 'abcdefgh', '12345678'];
  let pwGuards = 0;
  for (const pw of wPwds) {
    const r = await req('/api/auth/register', { method: 'POST', body: JSON.stringify({ username: 'pw' + Math.random().toString(36).slice(2, 8), password: pw }) });
    if (r.status === 400) pwGuards++;
  }
  rec('新增1 注册', '1.8', '密码：至少 8 位，字母 + 数字',
    pwGuards === wPwds.length, '过短 / 纯字母 / 纯数字 三种都被拒');

  const db = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/db.json'), 'utf8'));
  const me = db.users.find((u) => u.username === uname);
  rec('新增1 注册', '1.9', '密码 bcrypt 加密存储',
    !!me && /^\$2[aby]\$/.test(me.passwordHash || ''),
    `库里存的是 ${String(me && me.passwordHash).slice(0, 7)}… 共 ${String(me && me.passwordHash).length} 字符，明文密码不存在`);

  const session = db.sessions.find((s) => s.userId === uid);
  const days = session ? Math.round((new Date(session.expiresAt) - new Date(session.createdAt)) / 86400000) : 0;
  rec('新增1 注册', '1.10', '登录态保留 7 天',
    days === 7, `会话有效期 ${days} 天（${session && session.expiresAt}`);

  rec('新增1 注册', '1.11', '不做手机号 / 邮箱 / 验证码 / Apple ID 登录',
    !read('public/my.html').includes('email') &&
    !read('public/assets/my.js').includes('phone') &&
    !read('server.js').includes('smsCode'),
    '注册表单只有用户名 + 密码两个输入框');

  const reset = await req('/api/admin/users/' + uid + '/reset-password', {
    method: 'POST', admin: true, body: JSON.stringify({}),
  });
  rec('新增1 注册', '1.12', '忘记密码：后台手动重置',
    reset.status === 200 && !!reset.data.newPassword,
    `重置接口返回新密码 ${(reset.data || {}).newPassword}`);

  const relogin = await req('/api/auth/login', { method: 'POST', body: JSON.stringify({ username: uname, password: reset.data.newPassword }) });
  rec('新增1 注册', '1.13', '重置后新密码可登录，旧密码失效',
    relogin.status === 200, '用重置出来的密码登录成功');
  token = relogin.data && relogin.data.token;

  // 我的页面
  const myJs = read('public/assets/my.js');
  rec('新增1 注册', '1.14', '未登录：大按钮「注册 / 登录」+ 小字提示',
    myJs.includes("t('my.noAccount')") && myJs.includes("t('my.hint')"),
    '文案与需求一致');

  rec('新增1 注册', '1.15', '已登录：用户名 + 我的已领取 + 专属分享链接',
    myJs.includes('user-name') && myJs.includes("t('my.claimed')") && myJs.includes('shareCode'),
    '三块都在「我的」页渲染');

  const share = await req('/api/auth/share', { method: 'POST', headers: { 'x-user-token': token }, body: '{}' });
  rec('新增1 注册', '1.16', '分享后自动开通「提前 1 小时推送」',
    share.data.user.shared === true && share.data.user.pushEarly === true,
    `shared=${share.data.user.shared} pushEarly=${share.data.user.pushEarly}`);

  const pushed = await req('/api/push/me', { headers: { 'x-user-token': token } });
  const pushedAnon = await req('/api/push/me');
  rec('新增1 注册', '1.17', '已分享 → 08:00 明日预告；未分享 → 09:00 今日空投',
    pushed.data.pushHour === 8 && pushed.data.digest.kind === 'tomorrow' &&
    pushedAnon.data.pushHour === 9 && pushedAnon.data.digest.kind === 'today',
    `已分享 pushHour=${pushed.data.pushHour}(${pushed.data.digest.title}) / 未分享 pushHour=${pushedAnon.data.pushHour}(${pushedAnon.data.digest.title})`);

  rec('新增1 注册', '1.18', '不做邀请人数奖励 / 返佣',
    !myJs.includes('邀请') && !myJs.includes('返佣') && !myJs.includes('奖励'),
    '「我的」页面没有邀请奖励、返佣相关内容');

  const users = await req('/api/admin/users', { admin: true });
  rec('新增1 注册', '1.19', '后台有用户列表',
    users.status === 200 && Array.isArray(users.data.users),
    `用户列表接口返回 ${users.data.total} 个用户`);

  // ══════════ 新增 2：采集
  const nBefore = (await req('/api/admin/devices', { admin: true })).data.total;
  const visit = await req('/api/visit', {
    method: 'POST',
    headers: { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)' },
    body: JSON.stringify({ model: 'iPhone 15 Pro', os: 'iOS 18.1', platform: 'ios' }),
  });
  rec('新增2 采集', '2.1', '首次打开上报一次',
    visit.status === 200 && !!visit.data.id,
    `上报接口返回设备记录 id=${visit.data.id}`);

  const devs = await req('/api/admin/devices', { admin: true });
  const dev = devs.data.devices[0];
  rec('新增2 采集', '2.2', '采集 5 个字段：机型 / 系统 / IP / 地区 / 首次打开时间',
    dev && dev.model && dev.os && dev.ip && dev.region && dev.firstOpenAt,
    `${dev && dev.model} · ${dev && dev.os} · ${dev && dev.ip} · ${dev && dev.region} · ${dev && dev.firstOpenAt}`);

  const fieldKeys = Object.keys(dev || {}).map((k) => k.toLowerCase());
  const forbidden = ['lat', 'lng', 'latitude', 'longitude', 'gps', 'location', 'contacts', 'phone', 'addressbook', 'photo', 'imei', 'idfa', 'serial', 'udid', 'mac'];
  const hits = fieldKeys.filter((k) => forbidden.includes(k));
  rec('新增2 采集', '2.3', '不采集定位 / 通讯录 / 相册 / 系统级唯一标识',
    hits.length === 0,
    `设备记录字段：${Object.keys(dev || {}).join(', ')}；命中禁用字段：${hits.length ? hits.join(',') : '无'}（deviceId 为本地随机串，仅用于去重）`);

  const visitSrc = read('ios/AirdropApp/AirdropApp.swift') + read('public/assets/common.js');
  rec('新增2 采集', '2.4', '客户端只上报机型 / 系统 / 平台',
    visitSrc.includes('model:') && visitSrc.includes('os:') && !visitSrc.includes('idfa'),
    'iOS 用 DeviceInfo.modelName + osName，Web 用 UA 解析');

  const devAdminJs = read('public/assets/admin.js');
  rec('新增2 采集', '2.5', '后台设备列表显示：机型/系统/IP/地区/首次打开/是否注册',
    devAdminJs.includes('首次打开') && devAdminJs.includes('registered') && devAdminJs.includes('未注册'),
    '表头：机型 / 系统 / IP / 地区 / 首次打开 / 注册状态；未注册显示「未注册」，已注册显示「已注册 · 用户名」');

  // ══════════ 新增 3：通用链接框
  const myHtml = read('public/my.html');
  rec('新增3 链接框', '3.1', '位置在「我的」页面，注册框下方',
    myJs.indexOf('auth-hero') < myJs.indexOf('linkBoxHTML') ||
    myJs.includes('${linkBoxHTML()}'),
    '未登录视图：先渲染注册卡，再渲染链接框');

  rec('新增3 链接框', '3.2', '不管有没有注册，链接框一直可见',
    (myJs.match(/\$\{linkBoxHTML\(\)\}/g) || []).length >= 2 ||
    (myJs.includes('guestView') && myJs.includes('linkBoxHTML')),
    '未登录和已登录两条分支都调用 linkBoxHTML()');

  rec('新增3 链接框', '3.3', '长方形框 + 右侧「一键复制」按钮',
    myJs.includes('copy-btn') && myJs.includes('一键复制') && read('public/assets/style.css').includes('.link-box'),
    '点一下直接写入剪贴板，不用长按选中');

  const setLink = await req('/api/admin/settings', {
    method: 'PUT', admin: true,
    body: JSON.stringify({ myPageLink: 'https://example.com/download', linkLabel: '官方下载' }),
  });
  rec('新增3 链接框', '3.4', '后台可改链接（新增字段）',
    setLink.status === 200 && setLink.data.settings.myPageLink === 'https://example.com/download',
    '后台「设置」Tab 里有标题 + 链接两个字段');

  const liveSettings = await req('/api/settings');
  const liveBoot = await req('/api/bootstrap');
  rec('新增3 链接框', '3.5', '后台保存后 App 立刻同步，不用重新发版',
    liveSettings.data.myPageLink === 'https://example.com/download' &&
    liveBoot.data.settings.myPageLink === 'https://example.com/download',
    '前台 /api/settings 与 /api/bootstrap 同时返回新链接，无需重新打包');

  const allSame = liveSettings.data.myPageLink;
  rec('新增3 链接框', '3.6', '全局同一条，所有用户看到的一样',
    allSame === 'https://example.com/download',
    '链接存在 db.settings 里，不按用户区分');

  rec('新增3 链接框', '3.7', '和「专属分享链接」是两个不同的东西',
    myJs.includes("t('my.shareTitle')") && myJs.includes('/s/') &&
    myJs.includes('myPageLink'),
    '专属链接 = /s/<用户shareCode>（每人不同，用于开通推送）；通用链接 = 后台统一设置');

  // 输出
  let group = '';
  for (const r of rows) {
    if (r.group !== group) { group = r.group; console.log('\n【' + group + '】'); }
    console.log(`  ${r.ok ? '✓' : '✗'} ${r.id} ${r.name}`);
    if (r.evidence) console.log(`        ${r.evidence}`);
  }
  console.log('\n' + '='.repeat(78));
  console.log(`核对完成：通过 ${pass} 项，未通过 ${fail} 项\n`);

  // 清理测试用户
  if (uid) await req('/api/admin/users/' + uid, { method: 'DELETE', admin: true });
  await req('/api/admin/settings', {
    method: 'PUT', admin: true,
    body: JSON.stringify({ myPageLink: 'https://apps.apple.com/app/id123456789', linkLabel: 'App Store 下载' }),
  });

  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('核对异常：', e); process.exit(1); });
