/* 公共工具：请求 / 格式化 / 图标 / 登录态 / 首次上报 / 底部导航 */
(function (global) {
  const GRADS = [
    ['#5b7cff', '#2f5bea'], ['#7b5bff', '#5b2fea'],
    ['#12c4a0', '#0a9c7d'], ['#ff9a3d', '#f0431e'],
    ['#ff6b9d', '#e6346f'], ['#4bb8ff', '#1f7bd6'],
    ['#a35bff', '#7a2fea'], ['#ffb62e', '#e08a00'],
  ];

  const TOKEN_KEY = 'airdrop_token';
  const USER_KEY = 'airdrop_user';
  const VISIT_KEY = 'airdrop_visited';

  // ---------------------------------------------------------------- 工具
  function hash(s) {
    let h = 0;
    for (let i = 0; i < String(s).length; i++) h = (h * 31 + String(s).charCodeAt(i)) >>> 0;
    return h;
  }

  function initials(title) {
    const t = String(title || '?').trim();
    const m = t.match(/[A-Za-z]{2,}/);
    if (m) return m[0].slice(0, 2).toUpperCase();
    return t.slice(0, 2);
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function iconHTML(item, cls) {
    const grad = GRADS[hash(item.title || item.id || '') % GRADS.length];
    const style = `background:linear-gradient(135deg,${grad[0]},${grad[1]})`;
    if (item.icon && String(item.icon).trim()) {
      return `<div class="${cls || 'icon'}"><img src="${escapeHtml(item.icon)}" alt=""></div>`;
    }
    return `<div class="${cls || 'icon'}" style="${style}">${escapeHtml(initials(item.title))}</div>`;
  }

  // ---------------------------------------------------------------- 登录态
  function token() { return localStorage.getItem(TOKEN_KEY) || ''; }
  function currentUser() {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; }
  }
  function setAuth(t, user) {
    if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user)); else localStorage.removeItem(USER_KEY);
  }
  function logout() { setAuth('', null); }

  // ---------------------------------------------------------------- 请求
  async function api(path, opts) {
    opts = opts || {};
    const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    const t = token();
    if (t) headers['x-user-token'] = t;
    const res = await fetch(path, Object.assign({}, opts, { headers }));
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok) {
      const err = new Error((data && (data.message || (data.messages || []).join('；'))) || ('请求失败 ' + res.status));
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  // ---------------------------------------------------------------- 首次打开上报（只报一次）
  function detectDevice() {
    const ua = navigator.userAgent;
    let model = '未知设备';
    let os = '未知系统';

    const ios = ua.match(/iPhone OS (\d+[_.]\d+)/);
    if (/iPhone/.test(ua)) { model = 'iPhone'; os = ios ? 'iOS ' + ios[1].replace('_', '.') : 'iOS'; }
    else if (/iPad/.test(ua)) { model = 'iPad'; os = ios ? 'iPadOS ' + ios[1].replace('_', '.') : 'iPadOS'; }
    else if (/Android/.test(ua)) {
      const m = ua.match(/Android[^;]*;\s*([^)]+?)(?:\s+Build|\))/);
      model = m ? m[1].trim() : 'Android';
      const v = ua.match(/Android (\d+(?:\.\d+)?)/);
      os = v ? 'Android ' + v[1] : 'Android';
    } else if (/Macintosh/.test(ua)) { model = 'Mac'; os = 'macOS'; }
    else if (/Windows/.test(ua)) { model = 'Windows PC'; os = 'Windows'; }

    return { model, os, platform: 'web' };
  }

  async function reportVisitOnce() {
    if (localStorage.getItem(VISIT_KEY)) return;
    // 管理页面是管理员在用，不算用户设备，不上报
    if (/^\/(admin|devices\.html)/.test(location.pathname)) return;
    try {
      const info = detectDevice();
      const t = token();
      await fetch('/api/visit', {
        method: 'POST',
        headers: Object.assign({ 'Content-Type': 'application/json' }, t ? { 'x-user-token': t } : {}),
        body: JSON.stringify(info),
      });
      localStorage.setItem(VISIT_KEY, new Date().toISOString());
    } catch (e) { /* 下次再试 */ }
  }

  // ---------------------------------------------------------------- 格式化
  function pad(n) { return String(n).padStart(2, '0'); }

  function dateLabel(d) {
    const w = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 · ${w[d.getDay()]}`;
  }

  function parseDeadline(s) {
    if (!s) return null;
    const t = new Date(String(s).replace(' ', 'T'));
    return isNaN(t.getTime()) ? null : t;
  }

  function deadlineText(deadline) {
    const t = parseDeadline(deadline);
    if (!t) return '长期有效';
    const now = Date.now();
    const diff = t.getTime() - now;
    if (diff <= 0) return '已过期';
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);
    const todayEnd = dayStart.getTime() + 86400000;
    if (t.getTime() <= todayEnd) return '截止今晚 ' + pad(t.getHours()) + ':' + pad(t.getMinutes());
    const days = Math.ceil(diff / 86400000);
    if (days <= 7) return `剩余 ${days} 天`;
    return `${t.getMonth() + 1}月${t.getDate()}日截止`;
  }

  function deadlineFull(deadline) {
    const t = parseDeadline(deadline);
    if (!t) return '长期有效';
    return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())} ${pad(t.getHours())}:${pad(t.getMinutes())}`;
  }

  function deadlineShort(deadline) {
    const t = parseDeadline(deadline);
    if (!t) return '长期有效';
    return `${pad(t.getMonth() + 1)}-${pad(t.getDate())} ${pad(t.getHours())}:${pad(t.getMinutes())}`;
  }

  function tagClass(tag) {
    return String(tag).includes('直接') ? '' : 'tag-orange';
  }

  function toast(msg) {
    let el = document.querySelector('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 1900);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }
  }

  // ---------------------------------------------------------------- 底部三个 Tab
  function tabbarHTML(active) {
    const tabs = [
      { key: 'home', href: '/', icon: '🎁', label: '首页' },
      { key: 'claimed', href: '/claimed', icon: '☑︎', label: '已领取' },
      { key: 'my', href: '/my', icon: '👤', label: '我的' },
    ];
    return `<nav class="tabbar">${tabs.map((t) => `
      <a class="tab ${active === t.key ? 'active' : ''}" href="${t.href}">
        <span class="ico">${t.icon}</span><span>${t.label}</span>
      </a>`).join('')}</nav>`;
  }

  function mountTabbar(active) {
    const el = document.querySelector('.tabbar');
    if (el) el.outerHTML = tabbarHTML(active);
    else document.querySelector('.shell').insertAdjacentHTML('beforeend', tabbarHTML(active));
  }

  global.App = {
    api, iconHTML, escapeHtml, dateLabel, deadlineText, deadlineFull, deadlineShort,
    tagClass, toast, parseDeadline, copyText,
    token, currentUser, setAuth, logout,
    reportVisitOnce, detectDevice, tabbarHTML, mountTabbar,
  };

  // 每个页面加载时自动上报一次（只在第一次）
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', reportVisitOnce);
  } else {
    reportVisitOnce();
  }
})(window);
