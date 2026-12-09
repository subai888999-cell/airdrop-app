const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

// ═════════════ 1. 字典补键 + applyI18n 支持 HTML
let c = fs.readFileSync('public/assets/common.js', 'utf8');

const zhKeys = {
  'claimed.hint': '继续加油，别忘了每天来看看',
  'detail.safetyHtml': '<b>安全提示</b>：空投由项目方发放，本 App 仅提供信息，不保管资产，切勿透露助记词。',
  'sheet.noteHtml': '提交后预计 <b>24 小时内</b> 到账，可在「已领取」查看进度',
};
const enKeys = {
  'claimed.hint': 'Keep going, check back every day',
  'detail.safetyHtml': '<b>Safety</b>: Airdrops are distributed by the projects. This app only provides information, never holds assets, and never asks for your seed phrase.',
  'sheet.noteHtml': 'Arrives within <b>24 hours</b>, track it in "Claimed"',
};

let zhAnchor = "      'my.pushNoteBody': '注册并分享一次后，每天 08:00 收到「明日空投预告」；没分享的注册用户，每天 09:00 收到「今日空投」。',\n";
let addZh = zhAnchor;
for (const [k, v] of Object.entries(zhKeys)) addZh += `      '${k}': '${v.replace(/'/g, "\\'")}',\n`;
if (c.includes(zhAnchor)) { c = c.replace(zhAnchor, addZh); console.log('OK zh 补 ' + Object.keys(zhKeys).length); }
else console.log('WARN zh 锚点未找到');

let enAnchor = "      'my.pushNoteBody': 'Share once to get tomorrow\\'s airdrops at 08:00. Without sharing, you get today\\'s list at 09:00.',\n";
if (!c.includes(enAnchor)) {
  // 兼容另一种写法
  enAnchor = c.match(/      'my\.pushNoteBody': '[^\n]*',\n/)[0];
}
let addEn = enAnchor;
for (const [k, v] of Object.entries(enKeys)) addEn += `      '${k}': '${v.replace(/'/g, "\\'")}',\n`;
if (c.includes(enAnchor)) { c = c.replace(enAnchor, addEn); console.log('OK en 补 ' + Object.keys(enKeys).length); }
else console.log('WARN en 锚点未找到');

// applyI18n 支持 data-i18n-html
if (!c.includes('data-i18n-html')) {
  c = c.replace(
    "    // 语言按钮上的文字",
    `    // 含 HTML 标签的文案
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      el.innerHTML = t(el.getAttribute('data-i18n-html'));
    });
    // 语言按钮上的文字`
  );
  console.log('OK applyI18n 支持 data-i18n-html');
}

fs.writeFileSync('public/assets/common.js', c, 'utf8');

// ═════════════ 2. 各 HTML 加 data-i18n
function patchHtml(file, pairs) {
  let h = fs.readFileSync(file, 'utf8');
  let n = 0;
  for (const [a, b] of pairs) {
    if (h.includes(a)) { h = h.split(a).join(b); n++; }
    else console.log('    未匹配: ' + a.slice(0, 50));
  }
  fs.writeFileSync(file, h, 'utf8');
  log(n > 0, file + ' -> ' + n);
}

// claimed.html
patchHtml('public/claimed.html', [
  ['<div class="sub">你点过「我已领取」的空投都在这儿</div>',
   '<div class="sub" data-i18n="claimed.sub">你点过「我已领取」的空投都在这儿</div>'],
  ['<div class="label">本月已领</div>',
   '<div class="label" data-i18n="claimed.month">本月已领</div>'],
  ['<div class="big"><span id="month-count">0</span> <span>个</span></div>',
   '<div class="big"><span id="month-count">0</span> <span data-i18n="claimed.unit">个</span></div>'],
  ['<div class="hint" id="month-hint">继续加油，别忘了每天来看看</div>',
   '<div class="hint" id="month-hint" data-i18n="claimed.hint">继续加油，别忘了每天来看看</div>'],
]);

// news.html
patchHtml('public/news.html', [
  ['<div class="empty"><span class="emoji" id="loading-icon"></span>加载中…</div>',
   '<div class="empty"><span class="emoji" id="loading-icon"></span><span data-i18n="common.loading">加载中…</span></div>'],
]);

// index.html
patchHtml('public/index.html', [
  ['<div class="empty"><span class="emoji">⏳</span>加载中…</div>',
   '<div class="empty"><span class="emoji">⏳</span><span data-i18n="common.loading">加载中…</span></div>'],
]);

// my.html
patchHtml('public/my.html', [
  ['<button class="modal-tab active" data-mode="register">注册</button>',
   '<button class="modal-tab active" data-mode="register" data-i18n="my.register">注册</button>'],
  ['<button class="modal-tab" data-mode="login">登录</button>',
   '<button class="modal-tab" data-mode="login" data-i18n="my.login">登录</button>'],
  ['<label>用户名</label>', '<label data-i18n="auth.username">用户名</label>'],
  ['<label>密码</label>', '<label data-i18n="auth.password">密码</label>'],
]);

// detail.html
patchHtml('public/detail.html', [
  ['<div class="nav-title">空投详情</div>',
   '<div class="nav-title" data-i18n="detail.title">空投详情</div>'],
  ['<span><b>安全提示</b>：空投由项目方发放，本 App 仅提供信息，不保管资产，切勿透露助记词。</span>',
   '<span data-i18n-html="detail.safetyHtml"><b>安全提示</b>：空投由项目方发放，本 App 仅提供信息，不保管资产，切勿透露助记词。</span>'],
  ['<span id="sheet-title">领取空投</span>',
   '<span id="sheet-title" data-i18n="sheet.title">领取空投</span>'],
  ['<div class="sheet-label">选择收款网络</div>',
   '<div class="sheet-label" data-i18n="sheet.network">选择收款网络</div>'],
  ['<div class="sheet-label" style="margin-top:18px">填写收款地址</div>',
   '<div class="sheet-label" style="margin-top:18px" data-i18n="sheet.address">填写收款地址</div>'],
  ['<button class="addr-paste" id="addr-paste">粘贴</button>',
   '<button class="addr-paste" id="addr-paste" data-i18n="sheet.paste">粘贴</button>'],
  ['<div class="sheet-note">提交后预计 <b>24 小时内</b> 到账，可在「已领取」查看进度</div>',
   '<div class="sheet-note" data-i18n-html="sheet.noteHtml">提交后预计 <b>24 小时内</b> 到账，可在「已领取」查看进度</div>'],
  ['<input type="text" id="addr-input" placeholder="粘贴或输入你的钱包地址"',
   '<input type="text" id="addr-input" data-i18n="sheet.placeholder" data-i18n-attr="placeholder" placeholder="粘贴或输入你的钱包地址"'],
]);

// ═════════════ 3. 复查
console.log('');
const files = ['common.js', 'home.js', 'news.js', 'claimed.js', 'my.js', 'detail.js'];
for (const f of files) {
  try { new Function(fs.readFileSync('public/assets/' + f, 'utf8')); console.log('  ✓ ' + f); }
  catch (e) { console.log('  ✗ ' + f + ' -> ' + e.message); }
}
