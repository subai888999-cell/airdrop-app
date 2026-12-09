'use strict';
/**
 * IP 归属地解析（不定位、不采集设备标识，只根据请求来源 IP 反查地区）
 * 用 ip-api.com 免费接口，结果本地缓存，失败不阻塞主流程。
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const CACHE_FILE = path.join(DATA_DIR, 'geo-cache.json');
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const TIMEOUT_MS = 2500;

function readCache() {
  try { return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')); } catch { return {}; }
}
function writeCache(c) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify(c, null, 2), 'utf8');
  } catch { /* 忽略 */ }
}

/** 从各种代理头里拿真实 IP */
function clientIp(req) {
  const xf = req.headers['x-forwarded-for'];
  if (xf) {
    const first = String(xf).split(',')[0].trim();
    if (first) return first.replace(/^::ffff:/, '');
  }
  const real = req.headers['x-real-ip'];
  if (real) return String(real).trim();
  const ip = (req.socket && req.socket.remoteAddress) || '';
  return ip.replace(/^::ffff:/, '').replace(/^::1$/, '127.0.0.1');
}

function isPrivate(ip) {
  if (!ip) return true;
  if (ip === '127.0.0.1' || ip === 'localhost' || ip === '::1') return true;
  if (/^10\./.test(ip)) return true;
  if (/^192\.168\./.test(ip)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return true;
  if (/^169\.254\./.test(ip)) return true;
  if (/^fc|^fd|^fe80/i.test(ip)) return true;
  return false;
}

/**
 * @returns {Promise<{ip:string, region:string, country:string, source:string}>}
 */
async function resolveGeo(ip) {
  if (isPrivate(ip)) {
    return { ip, region: '本地网络', country: '', source: 'local' };
  }

  const cache = readCache();
  const hit = cache[ip];
  if (hit && Date.now() - new Date(hit.at).getTime() < CACHE_TTL_MS) {
    return { ip, region: hit.region, country: hit.country, source: 'cache' };
  }

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    const url = `http://ip-api.com/json/${encodeURIComponent(ip)}?lang=zh-CN&fields=status,country,regionName,city`;
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    const j = await res.json();

    if (j && j.status === 'success') {
      const parts = [j.country, j.regionName].filter(Boolean);
      const region = parts.join('·') || j.city || '未知';
      const rec = { region, country: j.country || '', at: new Date().toISOString() };
      cache[ip] = rec;
      writeCache(cache);
      return { ip, region, country: rec.country, source: 'api' };
    }
  } catch (e) {
    /* 网络不通 / 超时，降级 */
  }

  return { ip, region: '未知', country: '', source: 'unknown' };
}

/** 从 UA 里粗略猜机型（网页端兜底；iOS 原生会直接上报机型） */
function guessModelFromUA(ua) {
  const s = String(ua || '');
  const m = s.match(/iPhone\d+,\d+/);
  if (m) return m[0];
  if (/iPad/.test(s)) return 'iPad';
  if (/iPhone/.test(s)) return 'iPhone';
  if (/Android/.test(s)) {
    const a = s.match(/Android[^;]*;\s*([^)]+)\)/);
    return a ? a[1].trim() : 'Android';
  }
  if (/Macintosh/.test(s)) return 'Mac';
  if (/Windows/.test(s)) return 'Windows PC';
  return '未知设备';
}

function guessOSFromUA(ua) {
  const s = String(ua || '');
  let m = s.match(/OS (\d+[_.]\d+(?:[_.]\d+)?) like Mac OS X/);
  if (m) return 'iOS ' + m[1].replace(/_/g, '.');
  m = s.match(/Android (\d+(?:\.\d+)?)/);
  if (m) return 'Android ' + m[1];
  if (/Mac OS X/.test(s)) return 'macOS';
  if (/Windows NT/.test(s)) return 'Windows';
  return '未知系统';
}

module.exports = { clientIp, resolveGeo, isPrivate, guessModelFromUA, guessOSFromUA, readCache };
