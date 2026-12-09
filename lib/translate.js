'use strict';
/**
 * 免费翻译（MyMemory API，无需 key）
 *  - 免费额度：匿名 1000 词/天；带邮箱 10000 词/天
 *  - 结果永久缓存到 data/i18n-cache.json，同一条只翻一次
 *  - 串行 + 间隔，避免触发限流
 *
 * 想提升额度：在环境变量里设 TRANSLATE_EMAIL=你的邮箱
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const CACHE_FILE = path.join(DATA_DIR, 'i18n-cache.json');

const EMAIL = process.env.TRANSLATE_EMAIL || '';
const DAILY_LIMIT = EMAIL ? 9000 : 900;   // 留点余量
const MIN_GAP = 260;                      // 每次请求间隔（毫秒）
const MAX_LEN = 480;                      // 单次请求最大字符

let cache = null;      // { [hash]: 译文 }
let dayKey = '';       // 当天日期
let dayWords = 0;      // 当天已用词数
let lastCall = 0;
let busy = false;

// ---------------------------------------------------------------- 缓存
function loadCache() {
  if (cache) return cache;
  try {
    const raw = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
    cache = raw.entries || {};
    dayKey = raw.dayKey || '';
    dayWords = raw.dayWords || 0;
  } catch {
    cache = {};
    dayKey = '';
    dayWords = 0;
  }
  return cache;
}

function saveCache() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify({
      dayKey, dayWords, entries: cache,
    }), 'utf8');
  } catch (e) { /* 忽略 */ }
}

function hash(s) {
  return crypto.createHash('md5').update(String(s)).digest('hex').slice(0, 16);
}

function rollDay() {
  const d = new Date().toISOString().slice(0, 10);
  if (dayKey !== d) { dayKey = d; dayWords = 0; }
}

function countWords(s) {
  // 英文按空格数，中文按字数
  const en = (String(s).match(/[A-Za-z0-9']+/g) || []).length;
  const zh = (String(s).match(/[\u4e00-\u9fa5]/g) || []).length;
  return en + Math.ceil(zh / 1.6);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- 单条翻译
async function translateOne(text) {
  const q = String(text || '').trim();
  if (!q) return '';
  if (q.length > MAX_LEN) return '';

  const c = loadCache();
  const k = hash(q);
  if (c[k]) return c[k];

  rollDay();
  if (dayWords >= DAILY_LIMIT) return '';

  // 节流
  const gap = Date.now() - lastCall;
  if (gap < MIN_GAP) await sleep(MIN_GAP - gap);
  lastCall = Date.now();

  const url = 'https://api.mymemory.translated.net/get'
    + '?q=' + encodeURIComponent(q)
    + '&langpair=en|zh-CN'
    + (EMAIL ? '&de=' + encodeURIComponent(EMAIL) : '');

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'Mozilla/5.0' } });
    clearTimeout(timer);
    if (!res.ok) return '';
    const j = await res.json();

    if (j.quotaFinished) {
      console.warn('[translate] 今日额度已用完');
      dayWords = DAILY_LIMIT;
      return '';
    }
    const out = (j.responseData && j.responseData.translatedText) || '';
    // MyMemory 偶尔返回告警文案
    if (!out || /MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(out)) return '';

    c[k] = out;
    dayWords += countWords(q);
    saveCache();
    return out;
  } catch (e) {
    clearTimeout(timer);
    return '';
  }
}

// ---------------------------------------------------------------- 批量翻译
/**
 * 串行翻译一批文本，已缓存的直接跳过
 * @param {string[]} texts
 * @param {number} maxNew 本轮最多新翻多少条（控制额度）
 * @returns {Promise<Map<string,string>>}
 */
async function translateBatch(texts, maxNew = 20) {
  loadCache();
  rollDay();

  const result = new Map();
  let translated = 0;

  for (const t of texts) {
    const q = String(t || '').trim();
    if (!q) continue;
    const k = hash(q);
    if (cache[k]) { result.set(q, cache[k]); continue; }

    if (translated >= maxNew || dayWords >= DAILY_LIMIT) continue;

    const zh = await translateOne(q);
    if (zh) { result.set(q, zh); translated++; }
  }

  if (translated) {
    console.log(`[translate] 本轮新翻译 ${translated} 条（今日累计 ${dayWords}/${DAILY_LIMIT} 词）`);
  }
  return result;
}

function stats() {
  loadCache();
  rollDay();
  return {
    email: !!EMAIL,
    dailyLimit: DAILY_LIMIT,
    used: dayWords,
    cacheSize: Object.keys(cache || {}).length,
  };
}

module.exports = { translateOne, translateBatch, stats, hash };
