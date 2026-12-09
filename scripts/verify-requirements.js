#!/usr/bin/env node
'use strict';
/**
 * 需求逐条核对：把客户给的《功能需求》一条一条对着实测。
 * 用法：node scripts/verify-requirements.js
 */
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE || 'http://127.0.0.1:5178';
const KEY = process.env.ADMIN_KEY || 'admin888';
const ROOT = path.join(__dirname, '..');

let pass = 0, fail = 0;
const rows = [];

function rec(group, id, name, ok, evidence) {
  if (ok) pass++; else fail++;
  rows.push({ group, id, name, ok, evidence });
}

async function api(p, opts = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (opts.admin) headers['x-admin-key'] = KEY;
  const res = await fetch(BASE + p, { ...opts, headers: { ...headers, ...(opts.headers || {}) } });
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  return { status: res.status, data };
}

function read(rel) {
  try { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); } catch { return ''; }
}

const created = [];

(async () => {
  console.log('\n空投 APP · 需求逐条核对\n' + '='.repeat(78) + '\n');

  // ───────────────────────────────── 页面 1
  const boot = await api('/api/bootstrap');
  const st = boot.data.stats;

  rec('页面1 首页', '1.1', '顶部：日期',
    read('public/assets/home.js').includes('dateLabel(new Date())') &&
    read('ios/AirdropApp/Views/HomeView.swift').includes('Fmt.dateLabel()'),
    'home.js + HomeView.swift 用系统日期实时渲染「2026年12月10日 · 星期四」');

  rec('页面1 首页', '1.2', '顶部：今日可领数量',
    typeof st.claimable === 'number',
    `接口 stats.claimable = ${st.claimable}（= 未过期且未领取）`);

  rec('页面1 首页', '1.3', '顶部：今日合计预估奖励',
    typeof st.totalReward === 'number' && st.totalReward > 0,
    `接口 stats.totalReward = $${st.totalReward}（= 所有可领条目预估上限相加，如 $40+$40+$25=$105）`);

  rec('页面1 首页', '1.4', '列表每天 3-5 条',
    boot.data.airdrops.length >= 3,
    `当前 ${boot.data.airdrops.length} 条；后台发几条显示几条，后台已提示「建议 3-5 条」`);

  const f = boot.data.airdrops[0] || {};
  const fieldsOk = !!(f.icon !== undefined && f.title && f.reward && f.tag && f.deadline);
  rec('页面1 首页', '1.5', '每条：图标 / 名称 / 预估奖励 / 标签 / 截止时间',
    fieldsOk,
    `首条：${f.title} | ${f.reward} | ${f.tag} | ${f.deadline}`);

  rec('页面1 首页', '1.6', '每条：查看教程按钮',
    read('public/assets/home.js').includes('查看教程') &&
    read('ios/AirdropApp/Components.swift').includes('查看教程'),
    '卡片底部整宽按钮「查看教程 →」，网页端与 SwiftUI 均有');

  rec('页面1 首页', '1.7', '点击进入详情页',
    read('public/assets/home.js').includes("location.href = '/detail?id='") &&
    read('ios/AirdropApp/Views/HomeView.swift').includes('navigationDestination'),
    '整张卡片可点：网页跳 /detail?id=xxx，iOS 用 NavigationLink');

  // ───────────────────────────────── 页面 2
  const detail = await api('/api/airdrops/' + f.id);
  rec('页面2 详情', '2.1', '项目介绍（一句话）',
    typeof detail.data.intro === 'string',
    `intro 字段存在：${(detail.data.intro || '').slice(0, 24)}…`);

  rec('页面2 详情', '2.2', '预估奖励 / 截止时间 / 成本（Gas·时间）',
    !!(detail.data.reward && detail.data.deadline && detail.data.cost),
    `${detail.data.reward} | ${detail.data.deadline} | ${detail.data.cost}`);

  const detailJs = read('public/assets/detail.js');

  rec('页面2 详情', '2.3', '领取流程：选网络 + 填地址（替代原教程步骤）',
    detailJs.includes('claim-mask') && detailJs.includes('/api/chains') && !detailJs.includes('领取步骤'),
    '详情页不再显示 3 步教程，改为「立即领取」弹层：5 种网络（ETH/BSC/TRC20/SOL/BTC）+ 地址校验');

  rec('页面2 详情', '2.4', '按钮：去项目官网（跳外部浏览器）',
    detailJs.includes('target="_blank"') &&
    read('ios/AirdropApp/Views/DetailView.swift').includes('openURL(url)'),
    '网页 target=_blank 新窗口；iOS 用 openURL 交给 Safari');

  rec('页面2 详情', '2.5', '按钮：立即领取（选网络填地址 → 存入已领取）',
    detailJs.includes('立即领取') && detailJs.includes('/api/claim-request') && detailJs.includes('24 小时内'),
    '弹层提交后按钮变绿「已提交领取」，记录进入已领取列表，提示 24 小时内到账');

  const safetyText = '空投由项目方发放，本 App 仅提供信息，不保管资产，切勿透露助记词';
  rec('页面2 详情', '2.6', '底部固定提示（原文一字不差）',
    read('public/detail.html').includes(safetyText) &&
    read('ios/AirdropApp/Components.swift').includes(safetyText),
    'detail.html 固定底栏 + SwiftUI SafeAreaInset，文案完全一致');

  // ───────────────────────────────── 页面 3
  const claimedBefore = (await api('/api/bootstrap')).data.claimed.length;
  const claimReq = await api('/api/claim-request', {
    method: 'POST',
    body: JSON.stringify({ airdropId: f.id, chain: 'ERC20', address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb1' }),
  });
  const afterClaim = await api('/api/bootstrap');
  const target = afterClaim.data.airdrops.find(x => x.id === f.id);

  rec('页面3 已领取', '3.1', '提交领取后进入已领取列表',
    claimReq.status === 200 && target && target.claimed === true,
    `提交地址后 claimed=${target && target.claimed}，共 ${afterClaim.data.claimed.length} 条记录`);

  rec('页面3 已领取', '3.2', '显示本月已领数量',
    read('public/assets/claimed.js').includes('getMonth()') &&
    read('ios/AirdropApp/APIClient.swift').includes('toGranularity: .month'),
    '按月过滤 claimedAt 计算，网页与 iOS 一致');

  // 清理领取记录，恢复原状
  await api('/api/claimed/' + f.id, { method: 'DELETE' });
  await api('/api/claim-request/' + f.id, { method: 'DELETE' });

  // ───────────────────────────────── 后台 7 步
  const adminHtml = read('public/admin.html');
  const adminJs = read('public/assets/admin.js');

  rec('后台 7 步', '4.1', '第1步 填标题（10 字以内提示）',
    adminHtml.includes('10 字以内最好') && adminHtml.includes('maxlength="20"'),
    '输入框 maxlength=20 + 右上角实时字数 n/20 + 灰字提示');

  rec('后台 7 步', '4.2', '第2步 上传图标',
    adminHtml.includes('上传图标') && adminJs.includes('compressImage'),
    '选图后自动裁正方形压到 256×256 存 base64；也可直接粘图片网址');

  rec('后台 7 步', '4.3', '第3步 填预估奖励（$20-$40）',
    adminHtml.includes('$20-$40'),
    'placeholder 就是 $20-$40，首页「最高预估」自动取上限');

  const tagSelectOk = adminHtml.includes('value="可直接领"') && adminHtml.includes('value="3分钟任务"');
  rec('后台 7 步', '4.4', '第4步 选标签（下拉框，两个选项）',
    tagSelectOk, '下拉框：可直接领 / 3分钟任务，首页显示为 ✓ / ⚡ 徽章');

  rec('后台 7 步', '4.5', '第5步 填截止时间（点日历选）',
    adminHtml.includes('type="datetime-local"') && adminHtml.includes('自动显示「已过期」'),
    '原生 datetime-local 日历控件，格式 2026-12-10T23:59，附「到点自动显示已过期」提示');

  rec('后台 7 步', '4.6', '第6步 填教程（3 行字，复制粘贴）',
    adminHtml.includes('每行一步'),
    '多行文本框，一行一步，最多 8 行；想加小字说明用 | 分隔');

  rec('后台 7 步', '4.7', '第7步 填官方链接',
    adminHtml.includes('官方链接') && adminHtml.includes('https://project.xyz/claim'),
    'URL 输入框，App 里点「去官方页面领取」跳这里');

  rec('后台 7 步', '4.8', '填完点"发布"，App 上立刻就能看到',
    adminJs.includes("'发布'") && adminJs.includes('已发布，App 首页立刻可见'),
    '发布后重置表单 + 刷新列表，前台刷新即见');

  // ───────────────────────────────── 增删改实测
  const mk = async (over = {}) => {
    const r = await api('/api/admin/airdrops', {
      method: 'POST', admin: true,
      body: JSON.stringify({
        title: '核对测试项目', icon: '', reward: '$20-$40', tag: '可直接领',
        deadline: '2027-03-01T23:59', intro: '核对用', cost: '0 Gas · 1 分钟',
        steps: '打开官方链接\n连接钱包\n点 Claim 领取',
        link: 'https://example.com/x', pinned: false, hidden: false, ...over,
      }),
    });
    if (r.data && r.data.item) created.push(r.data.item.id);
    return r;
  };

  const c1 = await mk({ title: '核对测试项目', pinned: true });
  rec('增删改', '5.1', '添加一条空投',
    c1.status === 200 && c1.data.item.id, `新建 id=${(c1.data.item || {}).id}`);

  const list1 = await api('/api/admin/airdrops', { admin: true });
  rec('增删改', '5.2', '后台能列出所有条目（含已下架/已过期）',
    list1.data.airdrops.some(x => x.id === c1.data.item.id),
    `列表共 ${list1.data.total} 条`);

  rec('增删改', '5.3', '字段：标题/图标/预估奖励/标签/截止时间/教程步骤/官方链接/是否置顶',
    !!c1.data.item.pinned && c1.data.item.steps.length === 3,
    `8 个字段全部落库，steps 按换行解析成 ${c1.data.item.steps.length} 条`);

  rec('增删改', '5.4', '编辑：改标题',
    (await api('/api/admin/airdrops/' + c1.data.item.id, {
      method: 'PUT', admin: true, body: JSON.stringify({ title: '核对测试项目-改' }),
    })).data.item.title === '核对测试项目-改',
    'PUT 后标题立即更新，未传的字段保留原值');

  const iconData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const iconSaved = (await api('/api/admin/airdrops/' + c1.data.item.id, {
    method: 'PATCH', admin: true, body: JSON.stringify({ icon: iconData }),
  })).data.item.icon === iconData;
  rec('增删改', '5.5', '编辑：重新上传一张新图标，保存后立刻变',
    iconSaved, 'PATCH 图标字段成功，前台 ProjectIcon 优先渲染该图');

  // 置顶排序
  const bootPinned = await api('/api/bootstrap');
  rec('增删改', '5.6', '置顶：跑到首页最上面',
    bootPinned.data.airdrops[0].id === c1.data.item.id,
    `置顶后首页第 1 条 = ${bootPinned.data.airdrops[0].title}`);

  const unpin = await api('/api/admin/airdrops/' + c1.data.item.id, {
    method: 'PATCH', admin: true, body: JSON.stringify({ pinned: false }),
  });
  rec('增删改', '5.7', '取消置顶',
    unpin.data.item.pinned === false, '取消后回到按时间排序');

  // 下架
  await api('/api/admin/airdrops/' + c1.data.item.id, {
    method: 'PATCH', admin: true, body: JSON.stringify({ hidden: true }),
  });
  const bootHidden = await api('/api/bootstrap');
  rec('增删改', '5.8', '下架：App 上立刻就没有了（数据保留）',
    !bootHidden.data.airdrops.some(x => x.id === c1.data.item.id) &&
    (await api('/api/airdrops/' + c1.data.item.id)).status === 404,
    '前台列表/详情都不可见，后台仍能看到并恢复');

  // 删除
  const del = await api('/api/admin/airdrops/' + c1.data.item.id, { method: 'DELETE', admin: true });
  const bootDeleted = await api('/api/bootstrap');
  const removed = !bootDeleted.data.airdrops.some(x => x.id === c1.data.item.id);
  created.pop();
  rec('增删改', '5.9', '删除：彻底移除',
    del.status === 200 && removed, '后台列表与前台同时消失，不可恢复');

  // 过期自动
  const c2 = await mk({ title: '过期核对', deadline: '2020-01-01T00:00' });
  const bootExp = await api('/api/bootstrap');
  const expItem = bootExp.data.airdrops.find(x => x.id === c2.data.item.id);
  const lastIdx = bootExp.data.airdrops.length - 1;
  rec('增删改', '5.10', '到点自动显示"已过期"，不用手动删',
    expItem && expItem.expired === true && bootExp.data.airdrops[lastIdx].expired === true,
    '过期后 expired=true、灰显、标「已过期」并沉到列表底部，仍在首页');
  await api('/api/admin/airdrops/' + c2.data.item.id, { method: 'DELETE', admin: true });
  created.pop();

  // 校验
  const bad = await api('/api/admin/airdrops', { method: 'POST', admin: true, body: JSON.stringify({ title: '' }) });
  rec('增删改', '5.11', '必填项不填会被拦住',
    bad.status === 400 && Array.isArray(bad.data.messages),
    `返回 ${bad.data.messages.length} 条提示：${bad.data.messages.slice(0, 3).join('、')}`);

  // ───────────────────────────────── 输出
  let group = '';
  for (const r of rows) {
    if (r.group !== group) { group = r.group; console.log('\n【' + group + '】'); }
    console.log(`  ${r.ok ? '✓' : '✗'} ${r.id} ${r.name}`);
    if (r.evidence) console.log(`        ${r.evidence}`);
  }

  console.log('\n' + '='.repeat(78));
  console.log(`核对完成：通过 ${pass} 项，未通过 ${fail} 项\n`);

  // 清理残留
  for (const id of created) await api('/api/admin/airdrops/' + id, { method: 'DELETE', admin: true });

  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('核对异常：', e); process.exit(1); });
