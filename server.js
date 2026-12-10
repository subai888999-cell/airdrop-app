#!/usr/bin/env node
'use strict';
/**
 * 空投 APP —— 零依赖服务端
 *  - 静态托管 public/
 *  - REST API：空投列表 / 详情 / 我已领取 / 后台 CRUD
 *  - 数据落盘 data/db.json（首次启动自动写入示例数据）
 * 启动：node server.js   （默认 http://127.0.0.1:5178）
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const auth = require('./lib/auth');
const geo = require('./lib/geo');
const push = require('./lib/push');
const news = require('./lib/news');

const PORT = Number(process.env.PORT || 5178);
const HOST = process.env.HOST || '0.0.0.0';
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// 后台口令。想改：设置环境变量 ADMIN_KEY，或直接改这一行。
const ADMIN_KEY = process.env.ADMIN_KEY || 'admin888';
const MAX_BODY = 12 * 1024 * 1024; // 12MB，够放 base64 图标

// ---------------------------------------------------------------- 收币网络
const CHAINS = {
  TRC20:    { label: 'TRC20',    re: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,              hint: 'T 开头的 34 位地址' },
  ERC20:    { label: 'ERC20',    re: /^0x[a-fA-F0-9]{40}$/,                      hint: '0x 开头的 42 位地址' },
  BEP20:    { label: 'BEP20',    re: /^0x[a-fA-F0-9]{40}$/,                      hint: '0x 开头的 42 位地址' },
  SPL:      { label: 'SPL',      re: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/,            hint: '32-44 位 Solana 地址' },
  Arbitrum: { label: 'Arbitrum', re: /^0x[a-fA-F0-9]{40}$/,                      hint: '0x 开头的 42 位地址' },
  TON:      { label: 'TON',      re: /^((EQ|UQ|kQ|0Q)[A-Za-z0-9_-]{46}|-?\d+:[0-9a-fA-F]{64})$/, hint: 'EQ / UQ 开头的 48 位地址' },
  BTC:      { label: 'BTC',      re: /^(bc1[a-z0-9]{20,60}|[13][1-9A-HJ-NP-Za-km-z]{24,34})$/, hint: '1 / 3 / bc1 开头' },
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

// ---------------------------------------------------------------- 数据层
function nowISO() { return new Date().toISOString(); }
function uid(prefix) { return prefix + '_' + crypto.randomBytes(6).toString('hex'); }

function seed() {
  const d = (days, hh, mm) => {
    const t = new Date();
    t.setDate(t.getDate() + days);
    t.setHours(hh, mm, 0, 0);
    const p = (n) => String(n).padStart(2, '0');
    return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}T${p(hh)}:${p(mm)}`;
  };
  return {
    airdrops: [
      {
        id: uid('air'), title: 'zkBase 测试网', icon: '', reward: '$20-$40', tag: '可直接领',
        deadline: d(0, 23, 59), intro: 'zkBase 是基于 ZK-Rollup 的以太坊二层网络，测试网交互记录用于空投快照。',
        cost: '约 0.0005 ETH Gas · 3 分钟',
        steps: ['打开官方活动页', '连接钱包并切换到测试网', '点击 Claim 完成领取'],
        link: 'https://example.com/zkbase', pinned: true, hidden: false,
        createdAt: nowISO(), updatedAt: nowISO(),
      },
      {
        id: uid('air'), title: 'LayerSwap 代币领取', icon: '', reward: '$20-$40', tag: '3分钟任务',
        deadline: d(2, 23, 59), intro: 'LayerSwap 跨链桥第一季空投，历史跨链用户可直接领取 LSW 代币。',
        cost: '约 0.0008 ETH Gas · 3 分钟',
        steps: ['打开官方领取页', '连接钱包验证资格', '点击 Claim 并确认交易'],
        link: 'https://example.com/layerswap', pinned: false, hidden: false,
        createdAt: nowISO(), updatedAt: nowISO(),
      },
      {
        id: uid('air'), title: 'Orbita 交互任务', icon: '', reward: '$10-$25', tag: '3分钟任务',
        deadline: d(5, 23, 59), intro: 'Orbita 隐私交易协议上线活动，完成一次小额交互即可进入空投名单。',
        cost: '约 0.0003 ETH Gas · 3 分钟',
        steps: ['打开 Orbita 官网', '连接钱包并完成一次兑换', '回到活动页提交地址'],
        link: 'https://example.com/orbita', pinned: false, hidden: false,
        createdAt: nowISO(), updatedAt: nowISO(),
      },
      {
        id: uid('air'), title: 'Manta 生态空投', icon: '', reward: '$30-$60', tag: '可直接领',
        deadline: d(1, 23, 59), intro: 'Manta Network 生态激励第二期，持币地址可直接申领。',
        cost: '0 Gas · 1 分钟',
        steps: ['打开官方领取入口', '连接钱包查询资格', '点击 Claim 领取'],
        link: 'https://example.com/manta', pinned: false, hidden: false,
        createdAt: nowISO(), updatedAt: nowISO(),
      },
      {
        id: uid('air'), title: 'Scroll 快照登记', icon: '', reward: '$15-$35', tag: '可直接领',
        deadline: d(-1, 23, 59), intro: 'Scroll 主网交互地址登记，已结束（用于验证过期自动置灰）。',
        cost: '0 Gas · 1 分钟',
        steps: ['打开登记页', '连接钱包', '提交地址'],
        link: 'https://example.com/scroll', pinned: false, hidden: false,
        createdAt: nowISO(), updatedAt: nowISO(),
      },
    ],
    claimed: [],
    claimRequests: [],
    users: [],
    sessions: [],
    devices: [],
    settings: { myPageLink: '', linkLabel: '官方下载链接' },
  };
}

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(seed(), null, 2), 'utf8');
    console.log('[db] 已生成示例数据 ->', DB_FILE);
  }
}

function readDb() {
  ensureDb();
  try {
    const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    db.airdrops = Array.isArray(db.airdrops) ? db.airdrops : [];
    db.claimed = Array.isArray(db.claimed) ? db.claimed : [];
    db.claimRequests = Array.isArray(db.claimRequests) ? db.claimRequests : [];
    db.users = Array.isArray(db.users) ? db.users : [];
    db.sessions = Array.isArray(db.sessions) ? db.sessions : [];
    db.devices = Array.isArray(db.devices) ? db.devices : [];
  if (dedupeDevices(db) > 0) { try { writeDb(db); } catch (e) { /* ignore */ } }
    db.settings = db.settings && typeof db.settings === 'object'
      ? { myPageLink: '', linkLabel: '官方下载链接', ...db.settings }
      : { myPageLink: '', linkLabel: '官方下载链接' };
    return db;
  } catch (e) {
    console.error('[db] 解析失败，使用空库', e.message);
    return { airdrops: [], claimed: [], claimRequests: [], users: [], sessions: [], devices: [], settings: { myPageLink: '', linkLabel: '官方下载链接' } };
  }
}

function writeDb(db) {
  ensureDb();
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
}

// ---------------------------------------------------------------- 工具
function json(res, code, data) {
  const body = JSON.stringify(data);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) { reject(new Error('BODY_TOO_LARGE')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch { resolve({}); }
    });
    req.on('error', reject);
  });
}

function numFromReward(s) {
  const m = String(s || '').match(/\d+(?:\.\d+)?/g);
  if (!m) return 0;
  return Math.max(...m.map(Number));
}

function isExpired(a) {
  if (!a.deadline) return false;
  const t = new Date(a.deadline.replace(' ', 'T'));
  if (isNaN(t.getTime())) return false;
  return t.getTime() < Date.now();
}


/** 合并历史重复设备：指纹相同的只保留最早一条，累加访问次数 */
function dedupeDevices(db) {
  if (!Array.isArray(db.devices) || db.devices.length < 2) return 0;
  const byKey = new Map();
  let removed = 0;

  for (const d of db.devices) {
    // 历史数据没有 fingerprint 时，用 IP + 机型 合并（忽略系统版本差异）
    const key = d.fingerprint || (d.ip + '|' + d.model);
    const hit = byKey.get(key);
    if (!hit) {
      d.fingerprint = key;
      d.visitCount = d.visitCount || 1;
      d.lastSeenAt = d.lastSeenAt || d.firstOpenAt;
      byKey.set(key, d);
    } else {
      // 保留时间最早的那条作为主记录
      const keep = (hit.firstOpenAt || '') <= (d.firstOpenAt || '') ? hit : d;
      const drop = keep === hit ? d : hit;
      keep.visitCount = (hit.visitCount || 1) + (d.visitCount || 1);
      keep.lastSeenAt = [hit.lastSeenAt, d.lastSeenAt, hit.firstOpenAt, d.firstOpenAt]
        .filter(Boolean).sort().pop();
      if (!keep.userId && drop.userId) keep.userId = drop.userId;
      byKey.set(key, keep);
      removed++;
    }
  }

  if (removed > 0) {
    db.devices = Array.from(byKey.values());
  }
  return removed;
}

function decorate(a, claimedIds) {
  const expired = isExpired(a);
  return {
    id: a.id, title: a.title, titleEn: a.titleEn || '',
    icon: a.icon || '', reward: a.reward || '',
    tag: a.tag || '可直接领', deadline: a.deadline || '', intro: a.intro || '', introEn: a.introEn || '',
    cost: a.cost || '', costEn: a.costEn || '', steps: Array.isArray(a.steps) ? a.steps : [],
    link: a.link || '', pinned: !!a.pinned, hidden: !!a.hidden,
    expired, claimed: claimedIds.has(a.id),
    rewardMax: numFromReward(a.reward),
    createdAt: a.createdAt, updatedAt: a.updatedAt,
  };
}

function sortForHome(list) {
  return list.slice().sort((x, y) => {
    if (x.expired !== y.expired) return x.expired ? 1 : -1;
    if (x.pinned !== y.pinned) return x.pinned ? -1 : 1;
    return String(y.createdAt).localeCompare(String(x.createdAt));
  });
}

function ownerOf(db, req) {
  const token = (req && req.headers['x-user-token']) || '';
  const user = auth.findUserByToken(db, token);
  return user ? 'u:' + user.id : 'anon';
}

function userOf(db, req) {
  const token = (req && req.headers['x-user-token']) || '';
  return auth.findUserByToken(db, token);
}

function publicState(req) {
  const db = readDb();
  const owner = ownerOf(db, req);
  const user = userOf(db, req);
  const mine = db.claimed.filter((c) => (c.owner || 'anon') === owner);
  const claimedIds = new Set(mine.map((c) => c.airdropId));
  const visible = db.airdrops.filter((a) => !a.hidden).map((a) => decorate(a, claimedIds));
  const all = sortForHome(visible);
  // 首页只显示还没领过的；已领取的进「已领取」页
  const list = all.filter((a) => !a.claimed);
  const live = all.filter((a) => !a.expired);
  const unclaimedLive = live.filter((a) => !a.claimed);
  const maxReward = live.length ? Math.max(...live.map((a) => a.rewardMax)) : 0;
  // 今日可领条目的预估上限累加，比如 $40 + $40 + $25 = $105
  const totalReward = Math.round(live.reduce((s, a) => s + (a.rewardMax || 0), 0));
  // 已领取的空投完整数据（首页已过滤掉它们，但「已领取」页要用）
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
    claimedItems,
    claimed: mine.slice().sort((a, b) => String(b.claimedAt).localeCompare(String(a.claimedAt))),
    user: user ? auth.maskUser(user) : null,
    settings: {
      myPageLink: db.settings.myPageLink || '',
      linkLabel: db.settings.linkLabel || '官方下载链接',
    },
  };
}

function adminAuth(req) {
  const key = req.headers['x-admin-key'] || '';
  return String(key) === String(ADMIN_KEY);
}

function normalizePayload(body, prev) {
  const pick = (k, d) => (body[k] === undefined ? (prev ? prev[k] : d) : body[k]);
  let steps = body.steps;
  if (typeof steps === 'string') steps = steps.split('\n');
  if (!Array.isArray(steps)) steps = prev && Array.isArray(prev.steps) ? prev.steps : [];
  steps = steps.map((s) => String(s).trim()).filter(Boolean).slice(0, 8);
  let deadline = String(pick('deadline', '') || '').trim().replace(' ', 'T');
  if (deadline && deadline.length === 16) deadline += deadline.includes('T') ? '' : 'T00:00';
  return {
    title: String(pick('title', '') || '').trim(),
    titleEn: String(pick('titleEn', '') || '').trim().slice(0, 40),
    icon: String(pick('icon', '') || ''),
    reward: String(pick('reward', '') || '').trim(),
    tag: String(pick('tag', '可直接领') || '可直接领').trim(),
    deadline,
    intro: String(pick('intro', '') || '').trim(),
    introEn: String(pick('introEn', '') || '').trim().slice(0, 120),
    cost: String(pick('cost', '') || '').trim(),
    costEn: String(pick('costEn', '') || '').trim().slice(0, 60),
    steps,
    link: String(pick('link', '') || '').trim(),
    pinned: !!pick('pinned', false),
    hidden: !!pick('hidden', false),
  };
}

function validate(p) {
  const errs = [];
  if (!p.title) errs.push('标题不能为空');
  if (p.title.length > 20) errs.push('标题请控制在 20 字以内');
  if (!p.reward) errs.push('预估奖励不能为空');
  if (!p.deadline) errs.push('截止时间不能为空');
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(p.deadline)) errs.push('截止时间格式应为 2026-12-10T23:59');
  if (!p.steps.length) errs.push('教程至少填 1 步');
  if (!p.link) errs.push('官方链接不能为空');
  return errs;
}

// ---------------------------------------------------------------- 静态
function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  let baseDir = PUBLIC_DIR;

  // /preview/* —— SwiftUI 原生界面的高保真预览页
  if (rel === '/preview') rel = '/preview/index.html';
  if (rel.startsWith('/preview/')) {
    baseDir = path.join(ROOT, 'preview');
    rel = rel.slice('/preview'.length);
  }

  const pretty = { '/': '/index.html', '/index': '/index.html', '/detail': '/detail.html', '/claimed': '/claimed.html', '/my': '/my.html', '/news': '/news.html', '/admin': '/admin.html' };
  if (pretty[rel]) rel = pretty[rel];
  const file = path.normalize(path.join(baseDir, rel));
  if (!file.startsWith(baseDir)) { res.writeHead(403); return res.end('403'); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('404 Not Found'); }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'Content-Length': buf.length,
    });
    res.end(buf);
  });
}

// ---------------------------------------------------------------- 路由
async function handleApi(req, res, url) {
  const p = url.pathname;
  const m = req.method;

  // 前台：一次性拿全量状态
  if (p === '/api/bootstrap' && m === 'GET') return json(res, 200, publicState(req));

  // 公共设置（我的页面通用链接框，所有人都能看到同一条）
  if (p === '/api/settings' && m === 'GET') {
    const db = readDb();
    return json(res, 200, {
      myPageLink: db.settings.myPageLink || '',
      linkLabel: db.settings.linkLabel || '官方下载链接',
    });
  }

  // ---------------- 加密新闻资讯 ----------------
  if (p === '/api/news' && m === 'GET') {
    const q = new URL(req.url, 'http://x').searchParams;
    const lng = q.get('lang') === 'en' ? 'en' : 'zh';
    if (q.get('refresh') === '1') await news.refresh();
    let cache = news.readCache(lng);
    if (!cache || !cache.items || !cache.items.length) {
      await news.refresh();
      cache = news.readCache(lng);
    }
    return json(res, 200, cache || { lang: lng, items: [], count: 0, updatedAt: null, sources: [] });
  }

  // 当前用户该收到的预告
  if (p === '/api/push/me' && m === 'GET') {
    const db = readDb();
    const user = userOf(db, req);
    return json(res, 200, {
      digest: push.digestFor(db, user),
      nextPushAt: push.nextPushAt(user),
      pushEarly: !!(user && user.pushEarly),
      pushHour: user && user.pushEarly ? 8 : 9,
    });
  }

  // 详情
  let mm = p.match(/^\/api\/airdrops\/([^/]+)$/);
  if (mm && m === 'GET') {
    const db = readDb();
    const a = db.airdrops.find((x) => x.id === mm[1]);
    if (!a || a.hidden) return json(res, 404, { error: 'NOT_FOUND' });
    const owner = ownerOf(db, req);
    const claimedIds = new Set(db.claimed.filter((c) => (c.owner || 'anon') === owner).map((c) => c.airdropId));
    const myRequest = db.claimRequests.find((r) => r.airdropId === a.id && (r.owner || 'anon') === owner) || null;
    return json(res, 200, { ...decorate(a, claimedIds), myRequest });
  }

  // 我已领取（按当前身份归属：登录用户 / 匿名）
  if (p === '/api/claimed' && m === 'POST') {
    const body = await readBody(req);
    const id = String(body.id || '');
    const db = readDb();
    if (!db.airdrops.some((a) => a.id === id)) return json(res, 404, { error: 'NOT_FOUND' });
    const owner = ownerOf(db, req);
    if (!db.claimed.some((c) => c.airdropId === id && (c.owner || 'anon') === owner)) {
      db.claimed.push({ airdropId: id, claimedAt: nowISO(), owner });
      writeDb(db);
    }
    const mine = db.claimed.filter((c) => (c.owner || 'anon') === owner);
    return json(res, 200, { ok: true, claimed: mine });
  }
  if (p.startsWith('/api/claimed/') && m === 'DELETE') {
    const id = p.split('/').pop();
    const db = readDb();
    const owner = ownerOf(db, req);
    db.claimed = db.claimed.filter((c) => !(c.airdropId === id && (c.owner || 'anon') === owner));
    writeDb(db);
    const mine = db.claimed.filter((c) => (c.owner || 'anon') === owner);
    return json(res, 200, { ok: true, claimed: mine });
  }

  // 登录后把匿名期间的领取记录并入账户
  if (p === '/api/claimed/merge' && m === 'POST') {
    const db = readDb();
    const user = userOf(db, req);
    if (!user) return json(res, 401, { error: 'UNAUTHORIZED', message: '请先登录' });
    const mineOwner = 'u:' + user.id;
    let moved = 0;
    for (const c of db.claimed) {
      if ((c.owner || 'anon') !== 'anon') continue;
      if (db.claimed.some((x) => x.airdropId === c.airdropId && (x.owner || 'anon') === mineOwner)) continue;
      c.owner = mineOwner;
      moved++;
    }
    writeDb(db);
    const mine = db.claimed.filter((c) => (c.owner || 'anon') === mineOwner);
    return json(res, 200, { ok: true, moved, claimed: mine });
  }

  // ---------------- 领取申请（填地址，24 小时到账）----------------
  if (p === '/api/chains' && m === 'GET') {
    return json(res, 200, {
      chains: Object.entries(CHAINS).map(([k, v]) => ({ key: k, label: v.label, hint: v.hint })),
    });
  }

  if (p === '/api/claim-request' && m === 'GET') {
    const db = readDb();
    const owner = ownerOf(db, req);
    const mine = db.claimRequests.filter((r) => (r.owner || 'anon') === owner);
    return json(res, 200, { requests: mine });
  }

  if (p === '/api/claim-request' && m === 'POST') {
    const body = await readBody(req);
    const db = readDb();
    const airdropId = String(body.airdropId || '');
    const chainRaw = String(body.chain || '').trim();
    const address = String(body.address || '').trim();

    const air = db.airdrops.find((a) => a.id === airdropId);
    if (!air || air.hidden) return json(res, 404, { error: 'NOT_FOUND', message: '这条空投不存在' });
    if (isExpired(air)) return json(res, 400, { error: 'EXPIRED', message: '这条空投已经截止了' });

    // 网络名大小写都认：Arbitrum / arbitrum 都行
    const chain = [chainRaw, chainRaw.toUpperCase(), chainRaw.toLowerCase()].find((k) => CHAINS[k]) || chainRaw;
    const net = CHAINS[chain];
    if (!net) return json(res, 400, { error: 'VALIDATION', message: '请选择收币网络' });
    if (!address) return json(res, 400, { error: 'VALIDATION', message: '请填写钱包地址' });
    if (!net.re.test(address)) {
      return json(res, 400, { error: 'VALIDATION', message: '地址格式不对，' + net.hint });
    }

    const owner = ownerOf(db, req);
    const user = userOf(db, req);

    // 同一身份 + 同一条空投只保留一条申请
    const exist = db.claimRequests.find((r) => r.airdropId === airdropId && (r.owner || 'anon') === owner);
    if (exist) {
      if (exist.status === 'pending') {
        // 幂等：重复提交时也确保「已领取」列表里有这条
        if (!db.claimed.some((c) => c.airdropId === airdropId && (c.owner || 'anon') === owner)) {
          db.claimed.push({ airdropId, claimedAt: nowISO(), owner });
          writeDb(db);
        }
        return json(res, 200, { ok: true, duplicate: true, request: exist });
      }
      exist.chain = chain;
      exist.address = address;
      exist.status = 'pending';
      exist.updatedAt = nowISO();
      writeDb(db);
      return json(res, 200, { ok: true, request: exist });
    }

    const rec = {
      id: uid('req'),
      airdropId,
      airdropTitle: air.title,
      reward: air.reward,
      chain,
      chainLabel: net.label,
      address,
      owner,
      userId: user ? user.id : null,
      username: user ? user.username : null,
      status: 'pending',           // pending | paid | rejected
      createdAt: nowISO(),
      note: '',
    };
    db.claimRequests.push(rec);

    // 同时写进已领取列表，前台「已领取」页能立刻看到
    if (!db.claimed.some((c) => c.airdropId === airdropId && (c.owner || 'anon') === owner)) {
      db.claimed.push({ airdropId, claimedAt: nowISO(), owner });
    }
    writeDb(db);
    console.log('[claim]', air.title, chain, address.slice(0, 8) + '…', user ? user.username : 'anon');
    return json(res, 200, { ok: true, request: rec });
  }

  // 撤销自己的领取申请
  if (p.startsWith('/api/claim-request/') && m === 'DELETE') {
    const airdropId = p.split('/').pop();
    const db = readDb();
    const owner = ownerOf(db, req);
    db.claimRequests = db.claimRequests.filter((r) => !(r.airdropId === airdropId && (r.owner || 'anon') === owner));
    db.claimed = db.claimed.filter((c) => !(c.airdropId === airdropId && (c.owner || 'anon') === owner));
    writeDb(db);
    return json(res, 200, { ok: true });
  }

  // ---------------- 注册 / 登录 ----------------
  if (p === '/api/auth/register' && m === 'POST') {
    const body = await readBody(req);
    const username = String(body.username || '').trim();
    const password = String(body.password || '');

    const uErr = auth.validateUsername(username);
    if (uErr) return json(res, 400, { error: 'VALIDATION', message: uErr });
    const pErr = auth.validatePassword(password);
    if (pErr) return json(res, 400, { error: 'VALIDATION', message: pErr });

    const db = readDb();
    if (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      return json(res, 409, { error: 'USERNAME_TAKEN', message: '这个用户名已经被注册了' });
    }

    const passwordHash = await auth.hashPassword(password);
    const user = {
      id: uid('usr'),
      username,
      passwordHash,
      createdAt: nowISO(),
      lastLoginAt: nowISO(),
      shared: false,
      sharedAt: null,
      pushEarly: false,
      shareCode: auth.newShareCode(),
      resetCount: 0,
    };
    db.users.push(user);

    const token = auth.newToken();
    db.sessions = db.sessions.filter((s) => new Date(s.expiresAt).getTime() > Date.now());
    db.sessions.push({
      token,
      userId: user.id,
      createdAt: nowISO(),
      expiresAt: new Date(Date.now() + auth.SESSION_TTL_MS).toISOString(),
    });
    writeDb(db);
    return json(res, 200, { ok: true, token, expiresIn: 7 * 24 * 3600, user: auth.maskUser(user) });
  }

  if (p === '/api/auth/login' && m === 'POST') {
    const body = await readBody(req);
    const username = String(body.username || '').trim();
    const password = String(body.password || '');

    const db = readDb();
    const user = db.users.find((u) => u.username.toLowerCase() === username.toLowerCase());
    if (!user) return json(res, 401, { error: 'BAD_CREDENTIALS', message: '用户名或密码不对' });

    const ok = await auth.verifyPassword(password, user.passwordHash);
    if (!ok) return json(res, 401, { error: 'BAD_CREDENTIALS', message: '用户名或密码不对' });

    const token = auth.newToken();
    db.sessions = db.sessions.filter((s) => new Date(s.expiresAt).getTime() > Date.now());
    db.sessions.push({
      token,
      userId: user.id,
      createdAt: nowISO(),
      expiresAt: new Date(Date.now() + auth.SESSION_TTL_MS).toISOString(),
    });
    user.lastLoginAt = nowISO();
    writeDb(db);
    return json(res, 200, { ok: true, token, expiresIn: 7 * 24 * 3600, user: auth.maskUser(user) });
  }

  if (p === '/api/auth/logout' && m === 'POST') {
    const db = readDb();
    const token = req.headers['x-user-token'] || '';
    const before = db.sessions.length;
    db.sessions = db.sessions.filter((s) => s.token !== token);
    writeDb(db);
    return json(res, 200, { ok: true, removed: before - db.sessions.length });
  }

  if (p === '/api/auth/me' && m === 'GET') {
    const db = readDb();
    const user = userOf(db, req);
    if (!user) return json(res, 401, { error: 'UNAUTHORIZED', message: '未登录' });
    return json(res, 200, { user: auth.maskUser(user) });
  }

  // 开通「提前 1 小时推送」：用户点一次分享就算用过分享
  if (p === '/api/auth/share' && m === 'POST') {
    const db = readDb();
    const user = userOf(db, req);
    if (!user) return json(res, 401, { error: 'UNAUTHORIZED', message: '请先登录' });
    if (!user.shareCode) user.shareCode = auth.newShareCode();
    user.shared = true;
    user.sharedAt = user.sharedAt || nowISO();
    user.pushEarly = true;
    writeDb(db);
    return json(res, 200, { ok: true, user: auth.maskUser(user) });
  }

  // ---------------- 首次安装上报 ----------------
  if (p === '/api/visit' && m === 'POST') {
    const body = await readBody(req);
    const db = readDb();
    const user = userOf(db, req);
    const ip = geo.clientIp(req);

    const model = String(body.model || '').slice(0, 64) || geo.guessModelFromUA(req.headers['user-agent']);
    const os = String(body.os || '').slice(0, 64) || geo.guessOSFromUA(req.headers['user-agent']);
    const platform = String(body.platform || 'web').slice(0, 16);

    let g;
    try { g = await geo.resolveGeo(ip); } catch { g = { region: '未知' }; }

    // 设备指纹：优先用客户端给的稳定 ID，没有就用 IP + 机型 + 系统 组合
    const clientId = String(body.deviceId || '').slice(0, 64);
    const fingerprint = clientId || (ip + '|' + model + '|' + os);

    // 同一设备只保留一条：已存在就更新最后活跃时间，不再新增
    const existing = db.devices.find((d) => d.fingerprint === fingerprint)
      || (clientId ? null : db.devices.find((d) => !d.fingerprint && d.ip === ip && d.model === model && d.os === os));

    if (existing) {
      existing.lastSeenAt = nowISO();
      existing.visitCount = (existing.visitCount || 1) + 1;
      existing.fingerprint = fingerprint;
      // 补全可能缺失的字段
      if (!existing.ip && ip) existing.ip = ip;
      // 带了登录态就始终关联到当前用户（覆盖旧的匿名记录）
      if (user) existing.userId = user.id;
      writeDb(db);
      console.log('[visit] 已存在，跳过', model, ip, '(第 ' + existing.visitCount + ' 次)');
      return json(res, 200, { ok: true, id: existing.id, deduped: true });
    }

    const rec = {
      id: uid('dev'),
      fingerprint,
      deviceId: clientId || null,
      model,
      os,
      platform,
      ip,
      region: g.region || '未知',
      firstOpenAt: nowISO(),
      lastSeenAt: nowISO(),
      visitCount: 1,
      userId: user ? user.id : null,
    };
    db.devices.push(rec);
    writeDb(db);
    console.log('[visit] 新增设备', model, os, ip, g.region);
    return json(res, 200, { ok: true, id: rec.id });
  }

  // ---- 后台 ----
  if (p === '/api/admin/login' && m === 'POST') {
    const body = await readBody(req);
    return json(res, 200, { ok: String(body.key || '') === ADMIN_KEY });
  }

  if (p.startsWith('/api/admin/')) {
    if (!adminAuth(req)) return json(res, 401, { error: 'UNAUTHORIZED', message: '后台口令不对' });

    // ---------------- 领取申请 ----------------
    if (p === '/api/admin/claim-requests' && m === 'GET') {
      const db = readDb();
      const list = db.claimRequests
        .slice()
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      const pending = list.filter((r) => r.status === 'pending').length;
      return json(res, 200, { requests: list, total: list.length, pending });
    }

    if (p.startsWith('/api/admin/claim-requests/') && (m === 'PATCH' || m === 'PUT')) {
      const id = p.split('/').pop();
      const body = await readBody(req);
      const db = readDb();
      const rec = db.claimRequests.find((r) => r.id === id);
      if (!rec) return json(res, 404, { error: 'NOT_FOUND' });
      const st = String(body.status || '');
      if (!['pending', 'paid', 'rejected'].includes(st)) {
        return json(res, 400, { error: 'VALIDATION', message: '状态只能是 pending / paid / rejected' });
      }
      rec.status = st;
      if (body.note !== undefined) rec.note = String(body.note).slice(0, 200);
      rec.updatedAt = nowISO();
      writeDb(db);
      return json(res, 200, { ok: true, request: rec });
    }

    if (p.startsWith('/api/admin/claim-requests/') && m === 'DELETE') {
      const id = p.split('/').pop();
      const db = readDb();
      db.claimRequests = db.claimRequests.filter((r) => r.id !== id);
      writeDb(db);
      return json(res, 200, { ok: true });
    }

    // ---------------- 用户列表 ----------------
    if (p === '/api/admin/users' && m === 'GET') {
      const db = readDb();
      const users = db.users.map((u) => ({
        ...auth.maskUser(u),
        claimedCount: db.claimed.filter((c) => c.owner === 'u:' + u.id).length,
        shareLink: '/s/' + u.shareCode,
      })).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      return json(res, 200, { users, total: users.length });
    }

    let um = p.match(/^\/api\/admin\/users\/([^/]+)\/reset-password$/);
    if (um && m === 'POST') {
      const body = await readBody(req);
      const db = readDb();
      const user = db.users.find((u) => u.id === um[1]);
      if (!user) return json(res, 404, { error: 'NOT_FOUND', message: '用户不存在' });

      const newPwd = String(body.password || '').trim() || ('Yg' + Math.random().toString(36).slice(2, 10) + '88');
      const perr = auth.validatePassword(newPwd);
      if (perr) return json(res, 400, { error: 'VALIDATION', message: perr });

      user.passwordHash = await auth.hashPassword(newPwd);
      user.resetCount = (user.resetCount || 0) + 1;
      user.updatedAt = nowISO();
      // 重置后踢掉所有旧会话
      db.sessions = db.sessions.filter((s) => s.userId !== user.id);
      writeDb(db);
      return json(res, 200, { ok: true, username: user.username, newPassword: newPwd });
    }

    um = p.match(/^\/api\/admin\/users\/([^/]+)$/);
    if (um && m === 'DELETE') {
      const db = readDb();
      const idx = db.users.findIndex((u) => u.id === um[1]);
      if (idx < 0) return json(res, 404, { error: 'NOT_FOUND' });
      const uid = db.users[idx].id;
      db.users.splice(idx, 1);
      db.sessions = db.sessions.filter((s) => s.userId !== uid);
      db.claimed = db.claimed.filter((c) => c.owner !== 'u:' + uid);
      writeDb(db);
      return json(res, 200, { ok: true });
    }

    // ---------------- 设备（访问记录）----------------
    if (p === '/api/admin/devices' && m === 'GET') {
      const db = readDb();
      const userMap = new Map(db.users.map((u) => [u.id, u.username]));
      const devices = db.devices.map((d) => {
        const stillExists = !!d.userId && userMap.has(d.userId);
        return {
          ...d,
          registered: stillExists,
          username: stillExists ? userMap.get(d.userId) : null,
        };
      }).sort((a, b) => String(b.firstOpenAt).localeCompare(String(a.firstOpenAt)));
      return json(res, 200, { devices, total: devices.length });
    }

    if (p.startsWith('/api/admin/devices/') && m === 'DELETE') {
      const id = p.split('/').pop();
      const db = readDb();
      db.devices = db.devices.filter((d) => d.id !== id);
      writeDb(db);
      return json(res, 200, { ok: true });
    }

    // ---------------- 全局设置（我的页面链接框）----------------
    if (p === '/api/admin/settings' && m === 'GET') {
      const db = readDb();
      return json(res, 200, db.settings);
    }
    if (p === '/api/admin/settings' && m === 'PUT') {
      const body = await readBody(req);
      const db = readDb();
      const link = String(body.myPageLink || '').trim().slice(0, 500);
      const label = String(body.linkLabel || '').trim().slice(0, 40) || '官方下载链接';
      if (link && !/^https?:\/\//i.test(link)) {
        return json(res, 400, { error: 'VALIDATION', message: '链接要以 http:// 或 https:// 开头' });
      }
      db.settings.myPageLink = link;
      db.settings.linkLabel = label;
      db.settings.updatedAt = nowISO();
      writeDb(db);
      return json(res, 200, { ok: true, settings: db.settings });
    }

    if (p === '/api/admin/airdrops' && m === 'GET') {
      const db = readDb();
      const claimedIds = new Set(db.claimed.map((c) => c.airdropId));
      const list = db.airdrops
        .map((a) => decorate(a, claimedIds))
        .sort((x, y) => (x.pinned === y.pinned ? String(y.createdAt).localeCompare(String(x.createdAt)) : x.pinned ? -1 : 1));
      return json(res, 200, { airdrops: list, total: list.length });
    }

    if (p === '/api/admin/airdrops' && m === 'POST') {
      const body = await readBody(req);
      const payload = normalizePayload(body, null);
      const errs = validate(payload);
      if (errs.length) return json(res, 400, { error: 'VALIDATION', messages: errs });
      const db = readDb();
      const item = { id: uid('air'), ...payload, createdAt: nowISO(), updatedAt: nowISO() };
      db.airdrops.push(item);
      writeDb(db);
      return json(res, 200, { ok: true, item });
    }

    mm = p.match(/^\/api\/admin\/airdrops\/([^/]+)$/);
    if (mm) {
      const id = mm[1];
      const db = readDb();
      const idx = db.airdrops.findIndex((a) => a.id === id);
      if (idx < 0) return json(res, 404, { error: 'NOT_FOUND' });

      if (m === 'PUT' || m === 'PATCH') {
        const body = await readBody(req);
        const payload = normalizePayload(body, db.airdrops[idx]);
        if (m === 'PUT') {
          const errs = validate(payload);
          if (errs.length) return json(res, 400, { error: 'VALIDATION', messages: errs });
        }
        db.airdrops[idx] = { ...db.airdrops[idx], ...payload, updatedAt: nowISO() };
        writeDb(db);
        return json(res, 200, { ok: true, item: db.airdrops[idx] });
      }
      if (m === 'DELETE') {
        db.airdrops.splice(idx, 1);
        db.claimed = db.claimed.filter((c) => c.airdropId !== id);
        writeDb(db);
        return json(res, 200, { ok: true });
      }
    }
  }

  return json(res, 404, { error: 'NO_ROUTE', path: p, method: m });
}

// ---------------------------------------------------------------- UDID 收集（超级签用）
const DEVICES_FILE = path.join(DATA_DIR, 'devices.json');

function readDevices() {
  try { return JSON.parse(fs.readFileSync(DEVICES_FILE, 'utf8')); } catch { return []; }
}
function writeDevices(list) {
  ensureDb();
  fs.writeFileSync(DEVICES_FILE, JSON.stringify(list, null, 2), 'utf8');
}

function readRawBody(req, limit = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(new Error('BODY_TOO_LARGE')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function serveMobileconfig(req, res) {
  const host = req.headers.host || `127.0.0.1:${PORT}`;
  const proto = (req.headers['x-forwarded-proto'] || 'http').split(',')[0];
  const callback = `${proto}://${host}/udid`;
  const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>PayloadContent</key>
    <dict>
        <key>URL</key>
        <string>${callback}</string>
        <key>DeviceAttributes</key>
        <array>
            <string>UDID</string>
            <string>IMEI</string>
            <string>SERIAL</string>
            <string>PRODUCT</string>
            <string>VERSION</string>
        </array>
    </dict>
    <key>PayloadOrganization</key>
    <string>空投</string>
    <key>PayloadDisplayName</key>
    <string>获取设备 UDID（安装完可删除）</string>
    <key>PayloadDescription</key>
    <string>用于把本机加入测试安装名单，只读取设备标识，不上传其它数据。</string>
    <key>PayloadVersion</key>
    <integer>1</integer>
    <key>PayloadUUID</key>
    <string>6D2C1B4A-8F3E-4A55-9C21-AIRDROP0UDID</string>
    <key>PayloadIdentifier</key>
    <string>com.yg.airdrop.udid</string>
    <key>PayloadType</key>
    <string>Profile Service</string>
</dict>
</plist>
`;
  res.writeHead(200, {
    'Content-Type': 'application/x-apple-aspen-config; charset=utf-8',
    'Content-Disposition': 'attachment; filename="udid.mobileconfig"',
    'Cache-Control': 'no-store',
  });
  res.end(plist);
}

async function handleUdidPost(req, res) {
  let raw = '';
  try { raw = await readRawBody(req); } catch { /* 忽略 */ }
  const params = new URLSearchParams(raw);
  const udid = (params.get('UDID') || '').trim();
  const rec = {
    udid,
    imei: params.get('IMEI') || '',
    serial: params.get('SERIAL') || '',
    product: params.get('PRODUCT') || '',
    version: params.get('VERSION') || '',
    at: nowISO(),
  };

  if (udid) {
    const list = readDevices();
    const idx = list.findIndex((d) => d.udid === udid);
    if (idx >= 0) list[idx] = rec; else list.push(rec);
    writeDevices(list);
    console.log('[udid] 收到设备', udid, rec.product);
  }

  const html = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>已获取设备信息</title>
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#eef1f7;
font-family:-apple-system,"PingFang SC",sans-serif;color:#12172b;padding:24px}
.box{max-width:380px;background:#fff;border-radius:20px;padding:26px 22px;
box-shadow:0 20px 50px rgba(20,27,56,.12)}
h1{font-size:19px;margin:0 0 6px}p{color:#8a90a6;font-size:13.5px;line-height:1.7}
code{display:block;word-break:break-all;background:#f3f5fa;border-radius:10px;
padding:12px;font-size:13px;margin:14px 0;color:#2f5bea;font-weight:600}
.tip{background:#fffbf0;border:1px solid #ffe6b8;border-radius:10px;padding:10px 12px;
color:#8a6b18;font-size:12.5px;line-height:1.7}
</style></head>
<body><div class="box">
<h1>${udid ? '已获取 UDID' : '没拿到 UDID'}</h1>
<p>${rec.product || '设备'} · iOS ${rec.version || '-'}</p>
${udid ? `<code>${udid}</code>` : '<p>请重试，或在电脑上连接 Finder / iTunes 查看设备标识。</p>'}
<div class="tip">把上面这串 UDID 发给管理员，加进安装名单后再打开安装页就能装了。
装完这个描述文件可以删掉：设置 › 通用 › VPN 与设备管理。</div>
</div></body></html>`;

  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(html);
}

// ---------------------------------------------------------------- 分享落地页 /s/:code
function serveShare(req, res, url) {
  const code = url.pathname.slice(3).replace(/\/$/, '');
  const db = readDb();
  const user = db.users.find((u) => u.shareCode === code);

  if (!user) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end('<meta charset="utf-8"><body style="font-family:-apple-system;padding:40px;text-align:center">'
      + '<h2>链接已失效</h2><p style="color:#8a90a6">请向分享者要一条新的链接</p></body>');
  }

  user.shareClicks = (user.shareClicks || 0) + 1;
  user.lastShareClickAt = nowISO();
  writeDb(db);

  // 统计今天可领的数据用于展示
  const stateNow = publicState(null);
  const stats = stateNow.stats;
  const top = stateNow.airdrops.filter((a) => !a.expired).slice(0, 3);

  const rows = top.map((a) => `
    <div class="item">
      <div class="ic">${(a.title.match(/[A-Za-z]{2,}/) || [a.title.slice(0, 2)])[0].slice(0, 2).toUpperCase()}</div>
      <div class="bd"><div class="t">${a.title}</div>
        <div class="m"><span class="pill">${a.tag}</span> <b>${a.reward}</b></div></div>
    </div>`).join('');

  const html = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${user.username} 分享的空投</title>
<style>
body{margin:0;min-height:100vh;background:#eef1f7;display:grid;place-items:center;padding:24px;
font-family:-apple-system,"PingFang SC",sans-serif;color:#12172b}
.box{max-width:380px;width:100%;background:#fff;border-radius:22px;padding:26px 22px;
box-shadow:0 20px 50px rgba(20,27,56,.12);text-align:center}
.ava{width:64px;height:64px;border-radius:20px;margin:0 auto 12px;display:grid;place-items:center;
background:linear-gradient(135deg,#5b7cff,#2f5bea);color:#fff;font-weight:800;font-size:22px}
h1{font-size:19px;margin:0 0 4px}p.sub{color:#8a90a6;font-size:13px;margin:0 0 18px}
.stat{display:flex;gap:8px;margin-bottom:16px}
.stat div{flex:1;background:#f7f8fc;border-radius:12px;padding:10px}
.stat b{display:block;font-size:18px;color:#2f5bea}
.stat span{font-size:11.5px;color:#8a90a6}
.item{display:flex;gap:10px;align-items:center;text-align:left;padding:10px 0;border-top:1px solid #eef0f6}
.ic{width:36px;height:36px;border-radius:10px;background:linear-gradient(135deg,#7b5bff,#5b2fea);
color:#fff;display:grid;place-items:center;font-weight:800;font-size:13px;flex:0 0 36px}
.t{font-size:14px;font-weight:700}.m{font-size:11.5px;color:#8a90a6;margin-top:2px}
.pill{background:#e6f7ee;color:#12a150;padding:1px 6px;border-radius:99px;font-weight:700}
.m b{color:#12a150}
a.btn{display:block;margin-top:18px;padding:14px;border-radius:13px;text-decoration:none;
background:linear-gradient(135deg,#3f6dff,#2049d8);color:#fff;font-weight:700;font-size:15px}
</style></head><body><div class="box">
<div class="ava">${user.username.slice(0, 2).toUpperCase()}</div>
<h1>${user.username} 分享给你</h1>
<p class="sub">一起领空投，每天都有新的</p>
<div class="stat">
  <div><b>${stats.claimable}</b><span>今日可领</span></div>
  <div><b>$${stats.maxReward}</b><span>最高预估</span></div>
</div>
${rows}
<a class="btn" href="/">打开今日空投</a>
</div></body></html>`;

  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(html);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (url.pathname.startsWith('/s/') && req.method === 'GET') return serveShare(req, res, url);
    if (url.pathname === '/udid.mobileconfig' && req.method === 'GET') return serveMobileconfig(req, res);
    if (url.pathname === '/udid' && req.method === 'POST') return await handleUdidPost(req, res);
    if (url.pathname === '/devices' && req.method === 'GET') {
      const key = req.headers['x-admin-key'] || url.searchParams.get('key');
      if (String(key) !== String(ADMIN_KEY)) return json(res, 401, { error: 'UNAUTHORIZED' });
      return json(res, 200, { devices: readDevices() });
    }
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    return serveStatic(req, res, url.pathname);
  } catch (e) {
    console.error('[err]', e);
    if (!res.headersSent) json(res, 500, { error: 'SERVER_ERROR', message: String(e.message || e) });
    else res.end();
  }
});

ensureDb();
push.startScheduler(readDb, writeDb);
news.start();
server.listen(PORT, HOST, () => {
  const os = require('os');
  const ips = [];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const n of nets[name] || []) {
      if (n.family === 'IPv4' && !n.internal) ips.push(n.address);
    }
  }

  console.log('');
  console.log('  空投 APP 已启动');
  console.log('  ├ 用户端     http://127.0.0.1:' + PORT + '/');
  console.log('  ├ 详情页     http://127.0.0.1:' + PORT + '/detail');
  console.log('  ├ 已领取     http://127.0.0.1:' + PORT + '/claimed');
  console.log('  ├ iOS 预览   http://127.0.0.1:' + PORT + '/preview   ← 手机看效果用这个');
  console.log('  ├ 后台管理   http://127.0.0.1:' + PORT + '/admin     口令：' + ADMIN_KEY);
  console.log('  ├ 设备清单   http://127.0.0.1:' + PORT + '/devices.html');
  if (ips.length) {
    console.log('  ├ 手机访问   http://' + ips[0] + ':' + PORT + '/preview   （同一个 WiFi）');
  }
  console.log('  └ 数据文件   ' + DB_FILE);
  console.log('');
});
