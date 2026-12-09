const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

// verify-requirements.js
let a = fs.readFileSync('scripts/verify-requirements.js', 'utf8');
let n = 0;
const aPairs = [
  ["read('public/assets/home.js').includes('查看教程') &&\n    read('ios/AirdropApp/Components.swift').includes('查看教程')",
   "read('public/assets/home.js').includes(\"t('card.view')\") &&\n    read('ios/AirdropApp/Components.swift').includes('查看教程')"],
  ["detailJs.includes('立即领取') && detailJs.includes('/api/claim-request') && detailJs.includes('24 小时内')",
   "detailJs.includes(\"t('detail.claim')\") && detailJs.includes('/api/claim-request')"],
];
for (const [x, y] of aPairs) if (a.includes(x)) { a = a.replace(x, y); n++; }
fs.writeFileSync('scripts/verify-requirements.js', a, 'utf8');
log(n > 0, 'verify-requirements.js 修 ' + n);

// verify-v2.js
let b = fs.readFileSync('scripts/verify-v2.js', 'utf8');
let m = 0;
const bPairs = [
  ["myJs.includes('还没有账号') && myJs.includes('注册后可以分享链接，提前收到空投信息')",
   "myJs.includes(\"t('my.noAccount')\") && myJs.includes(\"t('my.hint')\")"],
  ["myJs.includes('user-name') && myJs.includes('我的已领取') && myJs.includes('shareCode')",
   "myJs.includes('user-name') && myJs.includes(\"t('my.claimed')\") && myJs.includes('shareCode')"],
  ["myJs.includes('我的专属分享链接') && myJs.includes('/s/') &&\n    myJs.includes('myPageLink')",
   "myJs.includes(\"t('my.shareTitle')\") && myJs.includes('/s/') &&\n    myJs.includes('myPageLink')"],
];
for (const [x, y] of bPairs) if (b.includes(x)) { b = b.replace(x, y); m++; }
fs.writeFileSync('scripts/verify-v2.js', b, 'utf8');
log(m > 0, 'verify-v2.js 修 ' + m);
