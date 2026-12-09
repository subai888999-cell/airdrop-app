const fs = require('fs');
process.chdir(__dirname + '/..');
const f = 'public/assets/common.js';
let c = fs.readFileSync(f, 'utf8');

const zh = {
  'my.noLink': '链接暂未设置',
  'my.loggedOut': '已退出',
  'my.shareOnToast': '已开通提前 1 小时推送',
  'sheet.duplicated': '这条已经提交过了',
  'sheet.submitted': '提交成功，24 小时内到账',
  'sheet.pendingToast': '已提交，等待到账',
  'my.pushNote': '关于推送',
  'my.pushNoteBody': '注册并分享一次后，每天 08:00 收到「明日空投预告」；没分享的注册用户，每天 09:00 收到「今日空投」。',
};
const en = {
  'my.noLink': 'No link yet',
  'my.loggedOut': 'Signed out',
  'my.shareOnToast': 'Early push unlocked',
  'sheet.duplicated': 'Already submitted',
  'sheet.submitted': 'Submitted, arrives within 24h',
  'sheet.pendingToast': 'Submitted, awaiting transfer',
  'my.pushNote': 'About push',
  'my.pushNoteBody': 'Share once to get tomorrow\'s airdrops at 08:00. Without sharing, you get today\'s list at 09:00.',
};

const B = String.fromCharCode(96);

// 在 zh 块最后一个键之后插入（锚点用 my.countUnit）
const zhAnchor = "      'my.countUnit': '条',\n";
const enAnchor = "      'my.countUnit': '',\n";

let addZh = zhAnchor;
for (const [k, v] of Object.entries(zh)) addZh += `      '${k}': '${v}',\n`;
if (c.includes(zhAnchor)) { c = c.replace(zhAnchor, addZh); console.log('OK zh 补 ' + Object.keys(zh).length); }
else console.log('WARN zh 锚点未找到');

let addEn = enAnchor;
for (const [k, v] of Object.entries(en)) addEn += `      '${k}': '${v}',\n`;
if (c.includes(enAnchor)) { c = c.replace(enAnchor, addEn); console.log('OK en 补 ' + Object.keys(en).length); }
else console.log('WARN en 锚点未找到');

fs.writeFileSync(f, c, 'utf8');
console.log('done');
