const fs = require('fs');
const path = require('path');
process.chdir(__dirname + '/..');

const I = {
  gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12v9H4v-9"/><rect x="2" y="7" width="20" height="5" rx="1.2"/><path d="M12 22V7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.1V12a10 10 0 1 1-5.9-9.1"/><path d="M22 4L12 14l-3-3"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5V20a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.5"/><path d="M16 6.5L12 2.5l-4 4"/><path d="M12 2.5v13"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
};

// head 里插入主题初始化（防闪烁）
const THEME_SCRIPT = `<script>(function(){try{var t=localStorage.getItem('airdrop_theme');if(t!=='light'&&t!=='dark'){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=t;}catch(e){}})();</script>`;

function patch(file, pairs, addThemeScript = true) {
  let s = fs.readFileSync(file, 'utf8');
  let n = 0;
  for (const [from, to] of pairs) {
    if (s.includes(from)) { s = s.split(from).join(to); n++; }
  }
  if (addThemeScript && !s.includes('airdrop_theme')) {
    s = s.replace('</head>', '  ' + THEME_SCRIPT + '\n</head>');
  }
  fs.writeFileSync(file, s, 'utf8');
  console.log(`  ${file}: 替换 ${n} 处` + (addThemeScript && !s.includes('x') ? '' : ''));
}

// ---------- index.html ----------
patch('public/index.html', [
  ['<span class="ico">🎁</span>', '<span class="ico">' + I.gift + '</span>'],
  ['<span class="ico">☑︎</span>', '<span class="ico">' + I.check + '</span>'],
  ['<span class="ico">👤</span>', '<span class="ico">' + I.user + '</span>'],
]);

// ---------- claimed.html ----------
patch('public/claimed.html', [
  ['<span class="ico">🎁</span>', '<span class="ico">' + I.gift + '</span>'],
  ['<span class="ico">☑︎</span>', '<span class="ico">' + I.check + '</span>'],
  ['<span class="ico">👤</span>', '<span class="ico">' + I.user + '</span>'],
]);

// ---------- my.html ----------
patch('public/my.html', [
  ['<span class="ico">🎁</span>', '<span class="ico">' + I.gift + '</span>'],
  ['<span class="ico">☑︎</span>', '<span class="ico">' + I.check + '</span>'],
  ['<span class="ico">👤</span>', '<span class="ico">' + I.user + '</span>'],
  ['<div class="modal-close" id="modal-close">✕</div>', '<div class="modal-close" id="modal-close">' + I.close + '</div>'],
]);

// ---------- detail.html ----------
patch('public/detail.html', [
  ['<div class="nav-btn" id="share-btn" aria-label="分享">⤴</div>', '<button class="nav-btn" id="share-btn" aria-label="分享">' + I.share + '</button>'],
  ['<button class="nav-btn" id="share-btn" aria-label="分享">⤴</button>', '<button class="nav-btn" id="share-btn" aria-label="分享">' + I.share + '</button>'],
  ['<a class="nav-btn" href="/" id="back-btn" aria-label="返回">←</a>', '<a class="nav-btn" href="/" id="back-btn" aria-label="返回">' + I.left + '</a>'],
  ['<span class="ico">⚠️</span>', '<span class="ico">' + I.alert + '</span>'],
  ['<button class="sheet-close" id="sheet-close" aria-label="关闭">✕</button>', '<button class="sheet-close" id="sheet-close" aria-label="关闭">' + I.close + '</button>'],
]);

console.log('HTML 处理完成');
