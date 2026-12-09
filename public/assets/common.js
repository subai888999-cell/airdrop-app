/* 公共工具：请求 / 格式化 / 图标 / 登录态 / 首次上报 / 底部导航 */
(function (global) {
  const GRADS = [
    ['#5b7cff', '#2f5bea'], ['#7b5bff', '#5b2fea'],
    ['#12c4a0', '#0a9c7d'], ['#ff9a3d', '#f0431e'],
    ['#ff6b9d', '#e6346f'], ['#4bb8ff', '#1f7bd6'],
    ['#a35bff', '#7a2fea'], ['#ffb62e', '#e08a00'],
  ];

// ---------------------------------------------------------------- 图标（线性风格，currentColor）
  const SVG = (d, extra) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
    + 'stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '>' + d + '</svg>';

  const ICONS = {
    gift: SVG('<path d="M20 12v9H4v-9"/><rect x="2" y="7" width="20" height="5" rx="1.2"/>'
      + '<path d="M12 22V7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/>'
      + '<path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>'),
    check: SVG('<path d="M22 11.1V12a10 10 0 1 1-5.9-9.1"/><path d="M22 4L12 14l-3-3"/>'),
    user: SVG('<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'),
    clock: SVG('<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 1.8"/>'),
    right: SVG('<path d="M9 6l6 6-6 6"/>'),
    left: SVG('<path d="M15 6l-6 6 6 6"/>'),
    arrow: SVG('<path d="M5 12h13M13 6l6 6-6 6"/>'),
    share: SVG('<path d="M4 12.5V20a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.5"/>'
      + '<path d="M16 6.5L12 2.5l-4 4"/><path d="M12 2.5v13"/>'),
    close: SVG('<path d="M18 6L6 18M6 6l12 12"/>'),
    alert: SVG('<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>'
      + '<path d="M12 9v4M12 17h.01"/>'),
    inbox: SVG('<path d="M22 12h-6l-2 3h-4l-2-3H2"/>'
      + '<path d="M5.4 5.1L2 12v5a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5l-3.4-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.8 1.1z"/>'),
    settings: SVG('<circle cx="12" cy="12" r="3"/>'
      + '<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33'
      + ' 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06'
      + 'a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09'
      + 'A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6'
      + 'a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06'
      + 'a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09'
      + 'a1.65 1.65 0 0 0-1.51 1z"/>'),
    news: SVG('<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/>'),
    sun: SVG('<circle cx="12" cy="12" r="4"/>'
      + '<path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    moon: SVG('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
    hourglass: SVG('<path d="M6 2h12M6 22h12"/><path d="M6 2c0 5 6 6 6 10 0-4 6-5 6-10"/>'
      + '<path d="M6 22c0-5 6-6 6-10 0 4 6 5 6 10"/>'),
    copy: SVG('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
    logout: SVG('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>'),
  };

  // ---------------------------------------------------------------- 主题
  const THEME_KEY = 'airdrop_theme';

  function systemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function currentTheme() {
    return document.documentElement.dataset.theme || systemTheme();
  }

  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#0b0f14' : '#f2f5fb');
    updateThemeButton();
  }

  /** 首次进入：有存过就用存的，没有就跟随系统 */
  function initTheme() {
    // ?theme=light|dark 可直接指定（调试 / 分享用）
    const q = new URLSearchParams(location.search).get('theme');
    if (q === 'light' || q === 'dark') { applyTheme(q); return; }
    const saved = localStorage.getItem(THEME_KEY);
    applyTheme(saved === 'light' || saved === 'dark' ? saved : systemTheme());
  }

  function toggleTheme() {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
    return next;
  }

  function updateThemeButton() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    const t = currentTheme();
    // 深色时显示太阳（点了变浅色），浅色时显示月亮
    btn.innerHTML = t === 'dark' ? ICONS.sun : ICONS.moon;
    btn.setAttribute('aria-label', t === 'dark' ? '切换到浅色模式' : '切换到深色模式');
  }

  // 系统主题变化时，只有用户没手动选过才跟随
  if (window.matchMedia) {
    try {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (!localStorage.getItem(THEME_KEY)) applyTheme(e.matches ? 'dark' : 'light');
      });
    } catch (err) { /* 老浏览器忽略 */ }
  }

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

  // 统一给底部 tab 填图标（各页面不用手写 SVG）
  function initTabIcons() {
    const map = { '/': ICONS.gift, '/news': ICONS.news, '/claimed': ICONS.check, '/my': ICONS.user };
    document.querySelectorAll('.tabbar .tab').forEach((a) => {
      const ico = a.querySelector('.ico');
      const href = a.getAttribute('href');
      if (ico && map[href] && !ico.innerHTML.trim()) ico.innerHTML = map[href];
    });
  }

  // ---------------------------------------------------------------- 底部 Tab
  function tabbarHTML(active) {
    const tabs = [
      { key: 'home', href: '/', icon: ICONS.gift, label: '首页' },
      { key: 'claimed', href: '/claimed', icon: ICONS.check, label: '已领取' },
      { key: 'my', href: '/my', icon: ICONS.user, label: '我的' },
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
    token, currentUser, setAuth, logout, ICONS, toggleTheme, initTheme, currentTheme, applyTheme, updateThemeButton,
    reportVisitOnce, detectDevice, tabbarHTML, mountTabbar, initTabIcons,
  };

  // 每个页面加载时自动上报一次（只在第一次）
  initTheme();
  initTabIcons();
  document.addEventListener('click', (e) => {
    if (e.target.closest('#theme-toggle')) { e.preventDefault(); toggleTheme(); }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', reportVisitOnce);
  } else {
    reportVisitOnce();
  }
})(window);
