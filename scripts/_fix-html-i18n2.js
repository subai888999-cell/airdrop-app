const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

const patches = {
  'public/index.html': [
    ['<span id="banner-text">今日 0 个可领</span>', '<span id="banner-text" data-i18n="home.noData">今日 0 个可领</span>'],
  ],
  'public/claimed.html': [
    ['<div class="empty"><span class="emoji">⏳</span>加载中…</div>',
     '<div class="empty"><span class="emoji">⏳</span><span data-i18n="common.loading">加载中…</span></div>'],
  ],
  'public/my.html': [
    ['<div class="empty"><span class="emoji">⏳</span>加载中…</div>',
     '<div class="empty"><span class="emoji">⏳</span><span data-i18n="common.loading">加载中…</span></div>'],
    ['<h2 id="modal-title">注册</h2>', '<h2 id="modal-title" data-i18n="my.register">注册</h2>'],
    ['<p class="modal-sub" id="modal-sub">用户名 4-20 位，字母 + 数字</p>',
     '<p class="modal-sub" id="modal-sub" data-i18n="auth.usernameHint">用户名 4-20 位，字母 + 数字</p>'],
    ['<button class="btn btn-primary" id="modal-submit" style="margin-top:16px">注册</button>',
     '<button class="btn btn-primary" id="modal-submit" style="margin-top:16px" data-i18n="my.register">注册</button>'],
  ],
  'public/detail.html': [
    ['<div class="empty"><span class="emoji">⏳</span>加载中…</div>',
     '<div class="empty"><span class="emoji">⏳</span><span data-i18n="common.loading">加载中…</span></div>'],
    ['<div class="sheet-hint" id="addr-hint">先选一个网络</div>',
     '<div class="sheet-hint" id="addr-hint" data-i18n="sheet.pickFirst">先选一个网络</div>'],
    ['<button class="btn btn-primary" id="sheet-submit">确认领取</button>',
     '<button class="btn btn-primary" id="sheet-submit" data-i18n="sheet.confirm">确认领取</button>'],
  ],
};

for (const [file, pairs] of Object.entries(patches)) {
  let h = fs.readFileSync(file, 'utf8');
  let n = 0;
  for (const [a, b] of pairs) {
    if (h.includes(a)) { h = h.split(a).join(b); n++; }
    else console.log('    未匹配 ' + file + ': ' + a.slice(0, 40));
  }
  fs.writeFileSync(file, h, 'utf8');
  log(n > 0, file + ' -> ' + n);
}
