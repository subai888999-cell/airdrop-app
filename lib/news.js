'use strict';
/**
 * 加密新闻聚合 —— 中英双数据源，各自独立抓取
 *   中文源：PANews / 吴说 / Google News 中文加密搜索
 *   英文源：Cointelegraph / CoinDesk / Decrypt / The Block / CryptoSlate / BeInCrypto
 * 无需 API Key，每 1 小时自动刷新，结果缓存到 data/news-{lang}.json
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');

// 服务器实测可用（2026-12）
const SOURCES = [
  // ---------------- 中文 ----------------
  {
    key: 'panews', name: 'PANews', lang: 'zh', color: '#2f6bf5',
    url: 'https://www.panewslab.com/rss.xml',
  },
  {
    key: 'wublock', name: '吴说', lang: 'zh', color: '#7b5bff',
    url: 'https://wublockchain.substack.com/feed',
  },
  {
    key: 'gnews-zh', name: '加密资讯', lang: 'zh', color: '#0f9d58',
    url: 'https://news.google.com/rss/search?q=%E5%8A%A0%E5%AF%86%E8%B4%A7%E5%B8%81+OR+%E6%AF%94%E7%89%B9%E5%B8%81&hl=zh-CN&gl=CN&ceid=CN:zh-Hans',
    cleanSuffix: true,
  },
  // ---------------- 英文 ----------------
  {
    key: 'cointelegraph', name: 'Cointelegraph', lang: 'en', color: '#f7931a',
    url: 'https://cointelegraph.com/rss',
  },
  {
    key: 'coindesk', name: 'CoinDesk', lang: 'en', color: '#1a6cff',
    url: 'https://www.coindesk.com/arc/outboundfeeds/rss/',
  },
  {
    key: 'decrypt', name: 'Decrypt', lang: 'en', color: '#7b5bff',
    url: 'https://decrypt.co/feed',
  },
  {
    key: 'theblock', name: 'The Block', lang: 'en', color: '#0f9d58',
    url: 'https://www.theblock.co/rss.xml',
  },
  {
    key: 'cryptoslate', name: 'CryptoSlate', lang: 'en', color: '#e5484d',
    url: 'https://cryptoslate.com/feed/',
  },
  {
    key: 'beincrypto', name: 'BeInCrypto', lang: 'en', color: '#14b8a6',
    url: 'https://beincrypto.com/feed/',
  },
];

const MAX_ITEMS = 120;
const FETCH_TIMEOUT = 15000;
const REFRESH_MS = 60 * 60 * 1000;   // 1 小时

const cacheFile = (lang) => path.join(DATA_DIR, `news-${lang}.json`);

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

// ---------------------------------------------------------------- 解析
function parseRss(xml, source) {
  const items = [];
  const blocks = String(xml).match(/<item[\s>][\s\S]*?<\/item>/gi)
    || String(xml).match(/<entry[\s>][\s\S]*?<\/entry>/gi)
    || [];

  for (const raw of blocks) {
    let title = stripHtml(pick(raw, 'title'));
    let link = stripHtml(pick(raw, 'link'));
    if (!link) link = pickAttr(raw, 'link', 'href');
    if (!link) link = stripHtml(pick(raw, 'guid'));

    // Google News 的标题会带 " - 媒体名" 后缀
    if (source.cleanSuffix) {
      title = title.replace(/\s+-\s+[^-]{2,24}$/, '').trim();
    }

    const desc = stripHtml(pick(raw, 'description') || pick(raw, 'content:encoded') || pick(raw, 'summary'));
    const dateStr = pick(raw, 'pubDate') || pick(raw, 'dc:date') || pick(raw, 'published') || pick(raw, 'updated');
    const ts = toTime(dateStr);

    let img = pickAttr(raw, 'media:content', 'url')
      || pickAttr(raw, 'enclosure', 'url')
      || (desc.match(/https?:\/\/[^\s"']+\.(?:jpg|jpeg|png|webp)/i) || [])[0]
      || '';
    // Google News 缩略图在 description 的 img 标签里
    if (!img) {
      const im = raw.match(/<img[^>]+src=["']([^"']+)["']/i);
      if (im) img = im[1];
    }

    if (!title || !link) continue;

    items.push({
      id: source.key + '_' + (ts || Date.now()) + '_' + Math.random().toString(36).slice(2, 7),
      title,
      link,
      summary: desc.slice(0, 200),
      image: img,
      source: source.name,
      sourceKey: source.key,
      lang: source.lang,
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

/** 抓某一个语言的全部源 */
async function fetchLang(lang) {
  const sources = SOURCES.filter((s) => s.lang === lang);
  const results = await Promise.all(sources.map(fetchSource));

  const all = [];
  const status = [];
  for (const r of results) {
    all.push(...r.items.slice(0, 40));
    status.push({
      key: r.source.key, name: r.source.name, lang,
      ok: !r.error, count: r.items.length, error: r.error || null,
    });
  }

  all.sort((a, b) => b.ts - a.ts);

  // 去重（同标题）
  const seen = new Set();
  const list = [];
  for (const it of all) {
    const k = it.title.toLowerCase().slice(0, 60);
    if (seen.has(k)) continue;
    seen.add(k);
    list.push(it);
    if (list.length >= MAX_ITEMS) break;
  }

  return {
    lang,
    updatedAt: new Date().toISOString(),
    count: list.length,
    sources: status,
    items: list,
  };
}

async function fetchAll() {
  const [zh, en] = await Promise.all([fetchLang('zh'), fetchLang('en')]);
  return { zh, en };
}

// ---------------------------------------------------------------- 缓存
function readCache(lang) {
  try { return JSON.parse(fs.readFileSync(cacheFile(lang), 'utf8')); } catch { return null; }
}

function writeCache(lang, data) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(cacheFile(lang), JSON.stringify(data, null, 2), 'utf8');
  } catch (e) { console.error('[news] 写缓存失败', e.message); }
}

let refreshing = null;

async function refresh() {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    try {
      const { zh, en } = await fetchAll();
      for (const d of [zh, en]) {
        if (d.count > 0) {
          writeCache(d.lang, d);
          const bad = d.sources.filter((s) => !s.ok).map((s) => s.name);
          console.log(`[news] ${d.lang} 已更新 ${d.count} 条` + (bad.length ? `（失败：${bad.join('、')}）` : ''));
        } else {
          console.log(`[news] ${d.lang} 抓取为空，保留旧缓存`);
        }
      }
      return { zh, en };
    } catch (e) {
      console.error('[news] 刷新失败', e.message);
      return null;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/** 启动：优先用缓存，没有就抓；之后每小时刷新 */
function start() {
  const zh = readCache('zh');
  const en = readCache('en');
  const needFetch = (!zh || !zh.items || !zh.items.length) || (!en || !en.items || !en.items.length);

  if (needFetch) {
    console.log('[news] 首次启动，开始抓取中英新闻…');
    refresh();
  } else {
    const age = Date.now() - toTime(zh.updatedAt);
    console.log(`[news] 缓存 zh=${zh.count} 条 / en=${en.count} 条（${Math.round(age / 60000)} 分钟前）`);
    if (age > REFRESH_MS) refresh();
  }

  const timer = setInterval(() => refresh(), REFRESH_MS);
  if (timer.unref) timer.unref();
  return timer;
}

module.exports = { start, refresh, readCache, fetchAll, fetchLang, SOURCES };
