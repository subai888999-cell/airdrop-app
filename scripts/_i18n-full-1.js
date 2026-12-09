const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

// ══════════════════ 1. 补充字典键
let c = fs.readFileSync('public/assets/common.js', 'utf8');

const extraZh = {
  'common.loading': '加载中…',
  'common.fail': '加载失败',
  'common.refresh': '刷新中…',
  'common.linkCopied': '链接已复制',
  'common.copyFailed': '复制失败',
  'common.clipEmpty': '剪贴板是空的',
  'common.clipFail': '无法读取剪贴板，请手动粘贴',
  'common.netFail': '网络列表加载失败',
  'auth.registerOk': '注册成功',
  'auth.loginOk': '登录成功',
  'auth.busy': '请稍候…',
  'auth.usernameHint': '用户名 4-20 位，字母 + 数字；密码至少 8 位',
  'auth.loginHint': '用你的用户名和密码登录',
  'auth.username': '用户名',
  'auth.password': '密码',
  'auth.usernamePh': '字母 + 数字，4-20 位',
  'auth.passwordPh': '至少 8 位，字母 + 数字',
  'auth.needLogin': '请先登录',
  'my.tapToCopy': '一键复制',
  'my.countUnit': '条',
};

const extraEn = {
  'common.loading': 'Loading…',
  'common.fail': 'Failed',
  'common.refresh': 'Refreshing…',
  'common.linkCopied': 'Link copied',
  'common.copyFailed': 'Copy failed',
  'common.clipEmpty': 'Clipboard is empty',
  'common.clipFail': 'Cannot read clipboard, please paste manually',
  'common.netFail': 'Failed to load networks',
  'auth.registerOk': 'Signed up',
  'auth.loginOk': 'Signed in',
  'auth.busy': 'Please wait…',
  'auth.usernameHint': 'Username 4-20 chars (letters + numbers); password 8+ chars',
  'auth.loginHint': 'Sign in with your username and password',
  'auth.username': 'Username',
  'auth.password': 'Password',
  'auth.usernamePh': 'Letters + numbers, 4-20',
  'auth.passwordPh': 'At least 8 chars, letters + numbers',
  'auth.needLogin': 'Please sign in first',
  'my.tapToCopy': 'Copy',
  'my.countUnit': '',
};

// 插到 zh 块末尾（'common.retry' 之后）
const zhAnchor = "      'common.retry': '重试',\n    },";
let addZh = "      'common.retry': '重试',\n";
for (const [k, v] of Object.entries(extraZh)) addZh += `      '${k}': '${v}',\n`;
addZh += '    },';
if (c.includes(zhAnchor)) { c = c.replace(zhAnchor, addZh); log(true, 'zh 字典补 ' + Object.keys(extraZh).length + ' 个键'); }
else log(false, 'zh 字典锚点未匹配');

const enAnchor = "      'common.retry': 'Retry',\n    },";
let addEn = "      'common.retry': 'Retry',\n";
for (const [k, v] of Object.entries(extraEn)) addEn += `      '${k}': '${v}',\n`;
addEn += '    },';
if (c.includes(enAnchor)) { c = c.replace(enAnchor, addEn); log(true, 'en 字典补 ' + Object.keys(extraEn).length + ' 个键'); }
else log(false, 'en 字典锚点未匹配');

// ══════════════════ 2. common.js 的日期文案走 i18n
const oldDeadline = [
  "  function deadlineText(deadline) {",
  "    const t = parseDeadline(deadline);",
  "    if (!t) return '长期有效';",
  "    const now = Date.now();",
  "    const diff = t.getTime() - now;",
  "    if (diff <= 0) return '已过期';",
  "    const dayStart = new Date();",
  "    dayStart.setHours(0, 0, 0, 0);",
  "    const todayEnd = dayStart.getTime() + 86400000;",
  "    if (t.getTime() <= todayEnd) return '截止今晚 ' + pad(t.getHours()) + ':' + pad(t.getMinutes());",
  "    const days = Math.ceil(diff / 86400000);",
  "    if (days <= 7) return `剩余 ${days} 天`;",
  "    return `${t.getMonth() + 1}月${t.getDate()}日截止`;",
  "  }",
].join('\n');

const newDeadline = [
  "  function deadlineText(deadline) {",
  "    const d = parseDeadline(deadline);",
  "    if (!d) return t('deadline.long');",
  "    const now = Date.now();",
  "    const diff = d.getTime() - now;",
  "    if (diff <= 0) return t('tag.expired');",
  "    const dayStart = new Date();",
  "    dayStart.setHours(0, 0, 0, 0);",
  "    const todayEnd = dayStart.getTime() + 86400000;",
  "    if (d.getTime() <= todayEnd) return t('deadline.tonight', { t: pad(d.getHours()) + ':' + pad(d.getMinutes()) });",
  "    const days = Math.ceil(diff / 86400000);",
  "    if (days <= 7) return t('deadline.days', { n: days });",
  "    return t('deadline.date', { m: d.getMonth() + 1, d: d.getDate() });",
  "  }",
].join('\n');

if (c.includes(oldDeadline)) { c = c.replace(oldDeadline, newDeadline); log(true, 'deadlineText 已 i18n'); }
else log(false, 'deadlineText 未匹配');

fs.writeFileSync('public/assets/common.js', c, 'utf8');

// ══════════════════ 3. 各页面文案替换
function patch(file, pairs) {
  let s = fs.readFileSync(file, 'utf8');
  let n = 0;
  for (const [a, b] of pairs) {
    if (s.includes(a)) { s = s.split(a).join(b); n++; }
  }
  fs.writeFileSync(file, s, 'utf8');
  log(n > 0, file + ' 替换 ' + n + '/' + pairs.length + ' 处');
}

// ---- home.js
patch('public/assets/home.js', [
  ["const { api, iconHTML, escapeHtml, dateLabel, deadlineText, tagClass, toast, ICONS } = window.App;",
   "const { api, iconHTML, escapeHtml, dateLabel, deadlineText, tagClass, toast, ICONS, t } = window.App;"],
  ['\'<span class="tag tag-expired">已过期</span>\'',
   '\'<span class="tag tag-expired">${t(\'tag.expired\')}</span>\''],
  ['? \'<span class="deadline">已结束</span>\'',
   '? `<span class="deadline">${t(\'deadline.done\')}</span>`'],
  ['<span>已领取</span>', '<span>${t(\'tag.claimed\')}</span>'],
  ['\'<span class="pin-badge">置顶</span>\'', '\'`<span class="pin-badge">${t(\'tag.pin\')}</span>`\''],
  ['<small>预估</small>', '<small>${t(\'tag.est\')}</small>'],
  ["${item.expired ? '查看详情' : '查看教程'}", '${item.expired ? t(\'card.detail\') : t(\'card.view\')}'],
  ["bannerEl.textContent = '今日暂无空投';", "bannerEl.textContent = t('home.noData');"],
  ['今天还没有可领的空投<br>晚点再来看看，每天都有更新',
   '${t(\'home.empty\')}<br>${t(\'home.emptySub\')}'],
  ["const totalTxt = total > 0 ? `，合计 <b>$${total}</b>` : '';",
   "const bannerHtml = total > 0\n      ? t('home.banner', { n: '<b>' + s.claimable + '</b>', v: total })\n      : t('home.bannerShort', { n: '<b>' + s.claimable + '</b>' });"],
  ["bannerEl.innerHTML = `今日 <b>${s.claimable}</b> 个可领${totalTxt}`;",
   "bannerEl.innerHTML = bannerHtml;"],
]);

// ---- news.js
patch('public/assets/news.js', [
  ["const { api, escapeHtml, toast, ICONS, t, lang } = window.App;",
   "const { api, escapeHtml, toast, ICONS, t, lang } = window.App;"],
  ['下拉刷新重试</small>', '${t(\'news.pullHint\')}</small>'],
  ["toast('刷新中…')", "toast(t('common.refresh'))"],
]);

// ---- claimed.js
patch('public/assets/claimed.js', [
  ["const { api, iconHTML, escapeHtml, deadlineText, toast, ICONS } = window.App;",
   "const { api, iconHTML, escapeHtml, deadlineText, toast, ICONS, t } = window.App;"],
  ["? '这个月还没有记录，去今日空投看看吧'", "? t('claimed.none')"],
  ["      : `本月共记录 ${monthCount} 条，累计 ${items.length} 条`;",
   "      : t('claimed.some', { n: monthCount, total: items.length });"],
  ['还没有领取记录<br><a href="/" style="color:var(--blue);font-weight:700">去今日空投</a>',
   '${t(\'claimed.empty\')}<br><a href="/" style="color:var(--blue);font-weight:700">${t(\'claimed.go\')}</a>'],
  ['<small>预估</small>', '<small>${t(\'tag.est\')}</small>'],
  ["${item.expired ? '已结束' : escapeHtml(deadlineText(item.deadline))}",
   '${item.expired ? t(\'deadline.done\') : escapeHtml(deadlineText(item.deadline))}'],
  ['加载失败：', '${t(\'common.fail\')}: '],
]);

console.log('done');
