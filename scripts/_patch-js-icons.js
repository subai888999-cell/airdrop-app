const fs = require('fs');
process.chdir(__dirname + '/..');
const P = (f, pairs) => {
  let s = fs.readFileSync(f, 'utf8');
  let n = 0;
  for (const [a, b] of pairs) {
    if (s.includes(a)) { s = s.split(a).join(b); n++; }
    else console.log('    未匹配: ' + a.slice(0, 60));
  }
  fs.writeFileSync(f, s, 'utf8');
  console.log('  ' + f + ' -> ' + n + ' 处');
};

// ---------- home.js ----------
P('public/assets/home.js', [
  // 解构加 ICONS
  ["const { api, iconHTML, escapeHtml, dateLabel, deadlineText, tagClass, toast } = window.App;",
   "const { api, iconHTML, escapeHtml, dateLabel, deadlineText, tagClass, toast, ICONS } = window.App;"],

  // banner 图标
  ["  dateEl.textContent = dateLabel(new Date());",
   "  dateEl.textContent = dateLabel(new Date());\n  const bannerIcon = document.getElementById('banner-icon');\n  if (bannerIcon) bannerIcon.innerHTML = ICONS.gift;"],

  // 时钟前缀
  ['<span class="deadline">已结束</span>',
   '<span class="deadline">已结束</span>'],
  ['⏰ ${escapeHtml(deadlineText(item.deadline))}',
   '${ICONS.clock}<span>${escapeHtml(deadlineText(item.deadline))}</span>'],

  // 空状态图标
  ['<span class="emoji">🌤</span>', '<span class="emoji">${ICONS.inbox}</span>'],
  ['<span class="emoji">⏳</span>', '<span class="emoji">${ICONS.hourglass}</span>'],
  ['<span class="emoji">⚠️</span>', '<span class="emoji">${ICONS.alert}</span>'],
]);

// ---------- detail.js ----------
P('public/assets/detail.js', [
  ["const { api, iconHTML, escapeHtml, deadlineText, deadlineShort, toast } = window.App;",
   "const { api, iconHTML, escapeHtml, deadlineText, deadlineShort, toast, ICONS, copyText } = window.App;"],

  // 状态卡图标
  ["<span class=\"req-icon\">${req.status === 'paid' ? '✓' : req.status === 'rejected' ? '!' : '⏳'}</span>",
   "<span class=\"req-icon\">${req.status === 'paid' ? ICONS.check : req.status === 'rejected' ? ICONS.alert : ICONS.hourglass}</span>"],

  // 成功后按钮里的勾
  ['`<button class="btn btn-done" id="claim-btn">✓ 已提交领取</button>`',
   '`<button class="btn btn-done" id="claim-btn">${ICONS.check}<span>已提交领取</span></button>`'],

  // 立即领取按钮箭头
  ['`<button class="btn btn-primary" id="claim-btn">立即领取 <span>→</span></button>`',
   '`<button class="btn btn-primary" id="claim-btn"><span>立即领取</span>${ICONS.arrow}</button>`'],

  // 空状态
  ['<span class="emoji">⏳</span>', '<span class="emoji">${ICONS.hourglass}</span>'],
  ['<span class="emoji">🤔</span>', '<span class="emoji">${ICONS.inbox}</span>'],
  ['<span class="emoji">⚠️</span>', '<span class="emoji">${ICONS.alert}</span>'],

  // 分享改用 copyText（已从 App 解构）
  ["else { await App.copyText(location.href); toast('链接已复制'); }",
   "else { await copyText(location.href); toast('链接已复制'); }"],
]);

// ---------- claimed.js ----------
P('public/assets/claimed.js', [
  ["const { api, iconHTML, escapeHtml, deadlineText, toast } = window.App;",
   "const { api, iconHTML, escapeHtml, deadlineText, toast, ICONS } = window.App;"],
  ['<span class="emoji">🗂</span>', '<span class="emoji">${ICONS.inbox}</span>'],
  ['<span class="emoji">⏳</span>', '<span class="emoji">${ICONS.hourglass}</span>'],
  ['<span class="emoji">⚠️</span>', '<span class="emoji">${ICONS.alert}</span>'],
  // 已领取小标换成图标
  ['<span class="claimed-pill">✓ 已领</span>', '<span class="claimed-pill">${ICONS.check}<span>已领</span></span>'],
]);

// ---------- my.js ----------
P('public/assets/my.js', [
  ["const { api, escapeHtml, toast, copyText, token, currentUser, setAuth, logout } = window.App;",
   "const { api, escapeHtml, toast, copyText, token, currentUser, setAuth, logout, ICONS } = window.App;"],
  ['<div class="auth-avatar">👤</div>', '<div class="auth-avatar">${ICONS.user}</div>'],
  ['<span class="my-row-icon">☑︎</span>', '<span class="my-row-icon">${ICONS.check}</span>'],
  ['<span class="my-row-arrow">›</span>', '<span class="my-row-arrow">${ICONS.right}</span>'],
  ['<span class="claimed-pill">✓ 已领取</span>', '<span class="claimed-pill">${ICONS.check}<span>已领取</span></span>'],
]);

console.log('done');
