const fs = require('fs');
process.chdir(__dirname + '/..');
const P = (f, pairs) => {
  let s = fs.readFileSync(f, 'utf8');
  let n = 0;
  for (const [a, b] of pairs) {
    if (s.includes(a)) { s = s.split(a).join(b); n++; }
    else console.log('    未匹配: ' + a.slice(0, 70).replace(/\n/g, ' '));
  }
  fs.writeFileSync(f, s, 'utf8');
  console.log('  ' + f + ' -> ' + n + ' 处');
};

// ---------- smoke.js：首页不再返回已领取条目 ----------
P('scripts/smoke.js', [
  [
    "  const boot4 = await req('/api/bootstrap');\n  const target = boot4.data.airdrops.find((a) => a.id === id);\n  ok('状态标记为已领取', target && target.claimed === true);",
    "  const boot4 = await req('/api/bootstrap');\n  const stillInList = boot4.data.airdrops.some((a) => a.id === id);\n  const inClaimed = boot4.data.claimed.some((c) => c.airdropId === id);\n  ok('领取后移出首页并进入已领取列表', !stillInList && inClaimed);"
  ],
]);

// ---------- verify-requirements.js ----------
P('scripts/verify-requirements.js', [
  // 1.1 日期行已删
  [
    "  rec('页面1 首页', '1.1', '顶部：日期',\n    read('public/assets/home.js').includes('dateLabel(new Date())') &&\n    read('ios/AirdropApp/Views/HomeView.swift').includes('Fmt.dateLabel()'),\n    'home.js + HomeView.swift 用系统日期实时渲染「2026年12月10日 · 星期四」');",
    "  rec('页面1 首页', '1.1', '首页不显示日期行（按最新要求删除）',\n    !read('public/index.html').includes('today-label'),\n    'index.html 已删除日期行，首页只保留标题');"
  ],

  // 2.4 官网按钮已删
  [
    "  rec('页面2 详情', '2.4', '按钮：去项目官网（跳外部浏览器）',\n    detailJs.includes('target=\"_blank\"') &&\n    read('ios/AirdropApp/Views/DetailView.swift').includes('openURL(url)'),\n    '网页 target=_blank 新窗口；iOS 用 openURL 交给 Safari');",
    "  rec('页面2 详情', '2.4', '不显示「去项目官网查看」跳转（按最新要求删除）',\n    !detailJs.includes('official-link'),\n    'detail.js 已移除官网链接，页面只保留领取入口');"
  ],

  // 3.1 领取后从首页移出
  [
    "  const afterClaim = await api('/api/bootstrap');\n  const target = afterClaim.data.airdrops.find(x => x.id === f.id);\n\n  rec('页面3 已领取', '3.1', '提交领取后进入已领取列表',\n    claimReq.status === 200 && target && target.claimed === true,\n    `提交地址后 claimed=${target && target.claimed}，共 ${afterClaim.data.claimed.length} 条记录`);",
    "  const afterClaim = await api('/api/bootstrap');\n  const goneFromHome = !afterClaim.data.airdrops.some(x => x.id === f.id);\n  const inClaimedList = afterClaim.data.claimed.some(c => c.airdropId === f.id);\n\n  rec('页面3 已领取', '3.1', '提交领取后从首页移除并进入已领取列表',\n    claimReq.status === 200 && goneFromHome && inClaimedList,\n    `首页已移除=${goneFromHome}，已领取共 ${afterClaim.data.claimed.length} 条`);"
  ],
]);

console.log('done');
