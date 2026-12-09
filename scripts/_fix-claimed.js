const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

// ─────────────── 1. server.js：bootstrap 额外返回已领取空投的完整数据
let s = fs.readFileSync('server.js', 'utf8');
const old = `  return {
    serverTime: nowISO(),
    stats: {
      claimable: unclaimedLive.length,
      maxReward,
      totalReward,
      totalToday: live.length,
    },
    airdrops: list,`;
const neu = `  // 已领取的空投完整数据（首页已过滤掉它们，但「已领取」页要用）
  const claimedItems = all.filter((a) => a.claimed);
  return {
    serverTime: nowISO(),
    stats: {
      claimable: unclaimedLive.length,
      maxReward,
      totalReward,
      totalToday: live.length,
    },
    airdrops: list,
    claimedItems,`;
if (s.includes(old)) { s = s.replace(old, neu); fs.writeFileSync('server.js', s, 'utf8'); log(true, 'server.js 已加 claimedItems'); }
else log(false, 'server.js 未匹配');

// ─────────────── 2. claimed.js：用 claimedItems；删掉大箭头
let c = fs.readFileSync('public/assets/claimed.js', 'utf8');
let n = 0;

// 2a. 数据源
const oldSrc = '    const items = (data.airdrops || []).filter((a) => a.claimed);';
const newSrc = '    // 首页已过滤掉已领取的条目，这里用后端单独给的 claimedItems\n    const items = data.claimedItems || (data.airdrops || []).filter((a) => a.claimed);';
if (c.includes(oldSrc)) { c = c.replace(oldSrc, newSrc); n++; }

// 2b. 空状态里的巨箭头
const oldArrow = '去今日空投 ${ICONS.arrow}</a>';
if (c.includes(oldArrow)) { c = c.replace(oldArrow, '去今日空投</a>'); n++; }

// 2c. 统计文案：用 claimedItems 的数量，跟列表保持一致
const oldHint = '      : `本月共记录 ${monthCount} 条，累计 ${(data.claimed || []).length} 条`;';
const newHint = '      : `本月共记录 ${monthCount} 条，累计 ${items.length} 条`;';
if (c.includes(oldHint)) { c = c.replace(oldHint, newHint); n++; }

fs.writeFileSync('public/assets/claimed.js', c, 'utf8');
log(n === 3, 'claimed.js 修改 ' + n + ' 处');

// ─────────────── 3. CSS：给空状态里的 svg 加尺寸兜底，防止再撑爆
let css = fs.readFileSync('public/assets/style.css', 'utf8');
if (!css.includes('.empty a svg')) {
  css = css.replace(
    '.empty .emoji svg { width: 24px; height: 24px; color: var(--ink-3); }',
    '.empty .emoji svg { width: 24px; height: 24px; color: var(--ink-3); }\n'
    + '.empty a svg, .empty a > svg { width: 14px; height: 14px; display: inline-block; vertical-align: -2px; }\n'
    + '.empty svg { max-width: 100%; max-height: 28px; }'
  );
  fs.writeFileSync('public/assets/style.css', css, 'utf8');
  log(true, 'style.css 已加 svg 尺寸兜底');
} else log(false, 'style.css 已有兜底规则');
