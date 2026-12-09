'use strict';
/**
 * 加密货币新闻聚合
 * 数据源：公开 RSS（无需 API Key）
 * 抓取后缓存到 data/news.json，默认每 30 分钟刷新一次
 */
const fs = require('fs');
const path = require('path');
const translate = require('./translate');

const DATA_DIR = path.join(__dirname, '..', 'data');
const CACHE_FILE = path.join(DATA_DIR, 'news.json');

// 服务器实测可用的源（2026-12 验证）
const SOURCES = [
  { key: 'cointelegraph', name: 'Cointelegraph', url: 'https://cointelegraph.com/rss', color: '#f7931a' },
  { key: 'coindesk',      name: 'CoinDesk',      url: 'https://www.coindesk.com/arc/outboundfeeds/rss/', color: '#1a6cff' },
  { key: 'decrypt',       name: 'Decrypt',       url: 'https://decrypt.co/feed', color: '#7b5bff' },
  { key: 'theblock',      name: 'The Block',     url: 'https://www.theblock.co/rss.xml', color: '#0f9d58' },
  { key: 'cryptoslate',   name: 'CryptoSlate',   url: 'https://cryptoslate.com/feed/', color: '#e5484d' },
  { key: 'beincrypto',    name: 'BeInCrypto',    url: 'https://beincrypto.com/feed/', color: '#14b8a6' },
];

const MAX_ITEMS = 120;          // 缓存上限
// 每轮新翻译多少条标题（受 MyMemory 每日额度限制，填了邮箱额度涨 10 倍）
const TRANSLATE_PER_ROUND = process.env.TRANSLATE_EMAIL ? 18 : 4;
const FETCH_TIMEOUT = 12000;    // 单源超时
const REFRESH_MS = 60 * 60 * 1000; // 1 小时

// ---------------------------------------------------------------- 工具
function decodeEntities(s) {
  return String(s || '')
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

function stripHtml(s) {
  return decodeEntities(String(s || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim());
}

function pick(block, tag) {
  // 支持 <tag>...</tag> 和 CDATA
  const re = new RegExp('<' + tag + '(?:\\s[^>]*)?>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?<\\/' + tag + '>', 'i');
  const m = block.match(re);
  return m ? m[1].trim() : '';
}

function pickAttr(block, tag, attr) {
  const re = new RegExp('<' + tag + '[^>]*\\s' + attr + '=["\']([^"\']+)["\']', 'i');
  const m = block.match(re);
  return m ? m[1] : '';
}

function toTime(str) {
  if (!str) return 0;
  const t = Date.parse(str);
  return isNaN(t) ? 0 : t;
}

// ---------------------------------------------------------------- RSS 解析
function parseRss(xml, source) {
  const items = [];
  const blocks = String(xml).match(/<item[\s>][\s\S]*?<\/item>/gi) || [];

  for (const raw of blocks) {
    const title = stripHtml(pick(raw, 'title'));
    let link = stripHtml(pick(raw, 'link'));
    if (!link) link = pickAttr(raw, 'link', 'href');       // Atom
    if (!link) link = stripHtml(pick(raw, 'guid'));

    const desc = stripHtml(
      pick(raw, 'description') || pick(raw, 'content:encoded') || pick(raw, 'summary')
    );
    const dateStr = pick(raw, 'pubDate') || pick(raw, 'dc:date') || pick(raw, 'published') || pick(raw, 'updated');
    const ts = toTime(dateStr);
    const img = pickAttr(raw, 'media:content', 'url')
      || pickAttr(raw, 'enclosure', 'url')
      || (desc.match(/https?:\/\/[^\s"']+\.(?:jpg|jpeg|png|webp)/i) || [])[0]
      || '';

    if (!title || !link) continue;

    items.push({
      id: source.key + '_' + (ts || Date.now()) + '_' + Math.random().toString(36).slice(2, 7),
      title,
      link,
      summary: desc.slice(0, 220),
      image: img,
      source: source.name,
      sourceKey: source.key,
      color: source.color,
      ts,
      time: ts ? new Date(ts).toISOString() : '',
    });
  }
  return items;
}

// ---------------------------------------------------------------- 抓取
async function fetchSource(source) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT);
  try {
    const res = await fetch(source.url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AirdropNewsBot/1.0)',
        'Accept': 'application/rss+xml, application/xml, text/xml, */*',
      },
    });
    clearTimeout(timer);
    if (!res.ok) return { source, items: [], error: 'HTTP ' + res.status };
    const xml = await res.text();
    const items = parseRss(xml, source);
    return { source, items, error: items.length ? null : '解析为空' };
  } catch (e) {
    clearTimeout(timer);
    return { source, items: [], error: e.name === 'AbortError' ? '超时' : e.message };
  }
}

async function fetchAll() {
  const results = await Promise.all(SOURCES.map(fetchSource));
  const all = [];
  const status = [];

  for (const r of results) {
    all.push(...r.items.slice(0, 30));
    status.push({
      key: r.source.key, name: r.source.name,
      ok: !r.error, count: r.items.length, error: r.error || null,
    });
  }

  // 按时间倒序 + 去重（同标题视为重复）
  all.sort((a, b) => b.ts - a.ts);
  const seen = new Set();
  const list = [];
  for (const it of all) {
    const k = it.title.toLowerCase().slice(0, 60);
    if (seen.has(k)) continue;
    seen.add(k);
    list.push(it);
    if (list.length >= MAX_ITEMS) break;
  }

  // 给英文标题补中文译文（只翻没翻过的，结果永久缓存）
  await attachTranslation(list);

  return {
    updatedAt: new Date().toISOString(),
    count: list.length,
    sources: status,
    translate: translate.stats(),
    items: list,
  };
}

// ---------------------------------------------------------------- 翻译
/** 给列表里的英文标题补中文，只处理还没有译文的 */
async function attachTranslation(list) {
  const need = [];
  for (const it of list) {
    if (it.titleZh) continue;
    if (need.includes(it.title)) continue;
    need.push(it.title);
    if (need.length >= TRANSLATE_PER_ROUND) break;   // 控制每轮额度
  }
  if (!need.length) return;

  let map;
  try {
    map = await translate.translateBatch(need, TRANSLATE_PER_ROUND);
  } catch (e) {
    console.error('[news] 翻译失败', e.message);
    return;
  }
  if (!map || !map.size) return;

  for (const it of list) {
    if (!it.titleZh) {
      const zh = map.get(it.title);
      if (zh) it.titleZh = zh;
    }
  }
}

// ---------------------------------------------------------------- 缓存
function readCache() {
  try { return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')); } catch { return null; }
}
function writeCache(data) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (e) { console.error('[news] 写缓存失败', e.message); }
}

let refreshing = null;

async function refresh(force) {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    try {
      const data = await fetchAll();
      if (data.count > 0) {
        writeCache(data);
        const bad = data.sources.filter((s) => !s.ok).map((s) => s.name);
        console.log(`[news] 已更新 ${data.count} 条` + (bad.length ? `（失败：${bad.join('、')}）` : ''));
      } else {
        console.log('[news] 本次抓取为空，保留旧缓存');
      }
      return data;
    } catch (e) {
      console.error('[news] 刷新失败', e.message);
      return null;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/** 启动时先读缓存；没有缓存就抓一次；之后定时刷新 */
function start() {
  const cached = readCache();
  if (!cached || !cached.items || !cached.items.length) {
    console.log('[news] 首次启动，开始抓取新闻…');
    refresh();
  } else {
    const age = Date.now() - toTime(cached.updatedAt);
    console.log(`[news] 已加载缓存 ${cached.count} 条（${Math.round(age / 60000)} 分钟前）`);
    if (age > REFRESH_MS) refresh();
  }

  const timer = setInterval(() => refresh(), REFRESH_MS);
  if (timer.unref) timer.unref();
  return timer;
}

module.exports = { start, refresh, readCache, fetchAll, SOURCES };
