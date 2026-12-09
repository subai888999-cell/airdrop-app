'use strict';
/**
 * 空投预告 / 推送
 *
 * 规则（按需求）：
 *   已分享用户  → 每天 08:00 收到「明日空投预告」
 *   未分享用户  → 每天 09:00 收到「今日空投」
 *
 * 不接 APNs（那要证书），这里做两件事：
 *   1. 服务端到点生成摘要，存进 db.digests，App 打开就能看到
 *   2. 返回给客户端「下次推送时间」，iOS 端用本地通知到点提醒
 */

function todayStr(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function dayAdd(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return todayStr(d);
}

function deadlineDay(a) {
  return String(a.deadline || '').slice(0, 10);
}

const isExpired = (a) => {
  const t = new Date(String(a.deadline || '').replace(' ', 'T'));
  return !isNaN(t.getTime()) && t.getTime() < Date.now();
};

/** 从 "$20-$40" 里取上限 */
function rewardMax(a) {
  const m = String((a && a.reward) || '').match(/\d+(?:\.\d+)?/g);
  return m ? Math.max(...m.map(Number)) : 0;
}

function maxOf(list) {
  return list.length ? Math.max(...list.map(rewardMax)) : 0;
}

function pick(items, day) {
  return items
    .filter((a) => !a.hidden)
    .filter((a) => deadlineDay(a) === day)
    .sort((x, y) => (y.pinned ? 1 : 0) - (x.pinned ? 1 : 0));
}

/** 明日预告：明天截止的 + 今天之后新上、明天还活着的 */
function buildTomorrow(db) {
  const tomorrow = dayAdd(1);
  const items = db.airdrops
    .filter((a) => !a.hidden && !isExpired(a))
    .sort((x, y) => (y.pinned ? 1 : 0) - (x.pinned ? 1 : 0))
    .slice(0, 3);

  const endingTomorrow = pick(db.airdrops, tomorrow);
  const lines = [];
  if (endingTomorrow.length) {
    lines.push(`明天有 ${endingTomorrow.length} 条截止：${endingTomorrow.map((a) => a.title).join('、')}`);
  }
  if (items.length) {
    lines.push(`当前可领 ${items.length} 条，最高 $${maxOf(items)}`);
  }

  return {
    kind: 'tomorrow',
    title: '明日空投预告',
    body: lines.join('；') || '明天暂时没有新的空投，先去把今天的领了',
    items: items.map((a) => ({ id: a.id, title: a.title, reward: a.reward, deadline: a.deadline })),
    generatedAt: new Date().toISOString(),
  };
}

/** 今日空投：今天还能领的 */
function buildToday(db) {
  const live = db.airdrops.filter((a) => !a.hidden && !isExpired(a));
  const endingToday = pick(db.airdrops, todayStr());
  const lines = [];
  if (live.length) {
    lines.push(`今日 ${live.length} 条可领，最高 $${maxOf(live)}`);
  }
  if (endingToday.length) {
    lines.push(`${endingToday.length} 条今天截止，别错过`);
  }
  return {
    kind: 'today',
    title: '今日空投',
    body: lines.join('；') || '今天暂时没有可领的空投',
    items: live.slice(0, 5).map((a) => ({ id: a.id, title: a.title, reward: a.reward, deadline: a.deadline })),
    generatedAt: new Date().toISOString(),
  };
}

/** 某用户下次该在什么时候收到推送 */
function nextPushAt(user) {
  const now = new Date();
  const hour = user && user.pushEarly ? 8 : 9;
  const next = new Date(now);
  next.setHours(hour, 0, 0, 0);
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
  return next.toISOString();
}

/**
 * 启动调度：每分钟看一眼，到 08:00 生成明日预告，09:00 生成今日空投。
 * 用 lastRun 防止重启后重复生成。
 */
function startScheduler(readDb, writeDb, log = console.log) {
  let lastKey = '';

  const tick = () => {
    const now = new Date();
    const hh = now.getHours();
    const mm = now.getMinutes();
    const key = `${todayStr()}-${hh}`;
    if ((hh !== 8 && hh !== 9) || mm > 5) return;
    if (lastKey === key) return;

    try {
      const db = readDb();
      db.digests = db.digests || {};
      if (hh === 8) {
        db.digests.tomorrow = buildTomorrow(db);
        log('[push] 08:00 已生成明日空投预告（发给已分享用户）');
      } else {
        db.digests.today = buildToday(db);
        log('[push] 09:00 已生成今日空投（发给未分享用户）');
      }
      writeDb(db);
      lastKey = key;
    } catch (e) {
      console.error('[push] 调度失败', e.message);
    }
  };

  tick();
  const timer = setInterval(tick, 60 * 1000);
  if (timer.unref) timer.unref();
  return timer;
}

function digestFor(db, user) {
  db.digests = db.digests || {};
  if (user && user.pushEarly) {
    return db.digests.tomorrow || buildTomorrow(db);
  }
  return db.digests.today || buildToday(db);
}

module.exports = { startScheduler, buildToday, buildTomorrow, digestFor, nextPushAt, todayStr, dayAdd };
