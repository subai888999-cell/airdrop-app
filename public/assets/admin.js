/* 后台管理 · 深色主题 */
(function () {
  const { escapeHtml, deadlineFull, toast } = window.App;

  const KEY_STORE = 'airdrop_admin_key';
  const PAGE_STORE = 'airdrop_admin_page';
  const PAGE_SIZE = 10;

  let adminKey = localStorage.getItem(KEY_STORE) || '';
  const urlKey = new URLSearchParams(location.search).get('key');
  if (urlKey) adminKey = urlKey;

  const $ = (id) => document.getElementById(id);
  const gateEl = $('gate');
  const appEl = $('app');
  const pageEl = $('page');

  const state = {
    page: 'airdrops',
    airdrops: [],
    users: [],
    devices: [],
    claims: [],
    settings: { myPageLink: '', linkLabel: '官方下载链接' },
    pager: { airdrops: 1, users: 1, devices: 1, claims: 1 },
    filters: {
    air: {}, user: {},
    dev: (function () {
      const q = new URLSearchParams(location.search);
      const from = q.get('from') || '';
      const to = q.get('to') || '';
      return (from || to) ? { from: from, to: to } : {};
    })(),
    claim: {},
  },
  };

  let currentIcon = '';
  let editingId = null;
  let pinnedOn = false;
  let hiddenOn = false;

  // ---------------------------------------------------------------- 请求
  async function apiAdmin(path, opts) {
    opts = opts || {};
    const headers = Object.assign({ 'Content-Type': 'application/json', 'x-admin-key': adminKey }, opts.headers || {});
    const res = await fetch(path, Object.assign({}, opts, { headers }));
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (res.status === 401) {
      localStorage.removeItem(KEY_STORE);
      adminKey = '';
      gateEl.classList.remove('hidden');
      appEl.classList.add('hidden');
      throw new Error('登录已失效，请重新输入口令');
    }
    if (!res.ok) throw new Error((data && (data.message || (data.messages || []).join('；'))) || ('请求失败 ' + res.status));
    return data;
  }

  // ---------------------------------------------------------------- 登录
  $('gate-btn').addEventListener('click', tryLogin);
  $('gate-key').addEventListener('keydown', (e) => { if (e.key === 'Enter') tryLogin(); });

  async function tryLogin() {
    const key = $('gate-key').value.trim();
    if (!key) return;
    try {
      const r = await fetch('/api/admin/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key }),
      }).then((x) => x.json());
      if (!r.ok) { $('gate-err').classList.add('show'); return; }
      adminKey = key;
      localStorage.setItem(KEY_STORE, key);
      enter();
    } catch (e) {
      $('gate-err').textContent = '连接失败：' + e.message;
      $('gate-err').classList.add('show');
    }
  }

  $('logout-btn').addEventListener('click', () => {
    localStorage.removeItem(KEY_STORE);
    adminKey = '';
    location.reload();
  });

  async function enter() {
    gateEl.classList.add('hidden');
    appEl.classList.remove('hidden');
    await loadAll();
    const q = new URLSearchParams(location.search);
    go(q.get('page') || localStorage.getItem(PAGE_STORE) || 'airdrops');
    if (q.get('new')) setTimeout(() => openAirModal(null), 200);
  }

  // ---------------------------------------------------------------- 导航
  document.querySelectorAll('#nav .bd-item').forEach((el) => {
    el.addEventListener('click', () => go(el.dataset.page));
  });

  function go(page) {
    state.page = page;
    localStorage.setItem(PAGE_STORE, page);
    document.querySelectorAll('#nav .bd-item').forEach((el) => {
      el.classList.toggle('on', el.dataset.page === page);
    });
  const titles = { airdrops: '空投列表', claims: '领取申请', users: '用户列表', devices: '设备访问', settings: '全站设置' };
    $('top-title').textContent = titles[page] || '空投后台';
    render();
  }

  // ---------------------------------------------------------------- 数据
  async function loadAll() {
    const jobs = [
      apiAdmin('/api/admin/airdrops').then((d) => { state.airdrops = d.airdrops || []; }).catch(() => {}),
      apiAdmin('/api/admin/users').then((d) => { state.users = d.users || []; }).catch(() => {}),
      apiAdmin('/api/admin/devices').then((d) => { state.devices = d.devices || []; }).catch(() => {}),
      apiAdmin('/api/admin/claim-requests').then((d) => {
        state.claims = d.requests || [];
        const pending = d.pending || 0;
        const b = document.getElementById('nav-claims-badge');
        if (b) b.textContent = pending ? pending : '';
        if (b) b.style.cssText = pending
          ? 'margin-left:6px;background:#e5484d;color:#fff;font-size:10px;font-weight:700;padding:1px 5px;border-radius:99px'
          : '';
      }).catch(() => {}),
      apiAdmin('/api/admin/settings').then((d) => { state.settings = d; }).catch(() => {}),
    ];
    await Promise.all(jobs);
    $('top-health').textContent = '服务正常';
  }

  // ---------------------------------------------------------------- 渲染入口
  function render() {
    if (state.page === 'airdrops') return renderAirdrops();
    if (state.page === 'claims') return renderClaims();
    if (state.page === 'users') return renderUsers();
    if (state.page === 'devices') return renderDevices();
    if (state.page === 'settings') return renderSettings();
  }

  function crumb(name, sub) {
    return `<div class="bd-crumb">${name} / <span>${sub}</span></div>`;
  }

  function pager(key, total, cur) {
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const btns = [];
    for (let i = 1; i <= pages && i <= 7; i++) {
      btns.push(`<button class="pg ${i === cur ? 'on' : ''}" data-pg="${key}" data-to="${i}">${i}</button>`);
    }
    const from = total === 0 ? 0 : (cur - 1) * PAGE_SIZE + 1;
    const to = Math.min(cur * PAGE_SIZE, total);
    return `
      <div class="bd-pager">
        <span>共 ${total} 条 · 第 ${from}-${to} 条</span>
        <div class="pages">
          <button class="pg" data-pg="${key}" data-to="${cur - 1}" ${cur <= 1 ? 'disabled' : ''}>上一页</button>
          ${btns.join('')}
          <button class="pg" data-pg="${key}" data-to="${cur + 1}" ${cur >= pages ? 'disabled' : ''}>下一页</button>
        </div>
      </div>`;
  }

  function bindPager() {
    document.querySelectorAll('[data-pg]').forEach((b) => {
      b.addEventListener('click', () => {
        const key = b.dataset.pg;
        const to = +b.dataset.to;
        if (to < 1) return;
        const total = key === 'airdrops' ? state.airdrops.length : key === 'users' ? state.users.length : state.devices.length;
        const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
        if (to > pages) return;
        state.pager[key] = to;
        render();
      });
    });
  }

  function pageOf(key, list) {
    const cur = state.pager[key] || 1;
    const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    const safe = Math.min(cur, pages);
    state.pager[key] = safe;
    return list.slice((safe - 1) * PAGE_SIZE, safe * PAGE_SIZE);
  }

  // ════════════════════════════════ 空投列表
  function filteredAirdrops() {
    const f = state.filters.air;
    return state.airdrops.filter((a) => {
      if (f.kw && !a.title.toLowerCase().includes(f.kw.toLowerCase())) return false;
      if (f.tag && a.tag !== f.tag) return false;
      if (f.status === 'live' && a.expired) return false;
      if (f.status === 'expired' && !a.expired) return false;
      if (f.status === 'hidden' && !a.hidden) return false;
      if (f.status === 'pinned' && !a.pinned) return false;
      return true;
    });
  }

  function renderAirdrops() {
    const list = filteredAirdrops();
    const rows = pageOf('airdrops', list);

    const body = rows.length ? rows.map((a) => {
      const icon = a.icon && String(a.icon).trim()
        ? `<div class="bd-icon"><img src="${escapeHtml(a.icon)}" alt=""></div>`
        : `<div class="bd-icon" style="background:linear-gradient(135deg,#5b7cff,#2f5bea)">${escapeHtml((a.title.match(/[A-Za-z]{2,}/) || [a.title.slice(0, 2)])[0].slice(0, 2).toUpperCase())}</div>`;

      const status = a.hidden
        ? '<span class="bd-pill off">已下架</span>'
        : a.expired
          ? '<span class="bd-pill bad">已过期</span>'
          : '<span class="bd-pill ok">可领取</span>';

      return `
        <tr data-id="${a.id}">
          <td>
            <div class="bd-cell-title">
              ${icon}
              <div style="min-width:0">
                <div class="t">${escapeHtml(a.title)}</div>
                <div class="s">${escapeHtml(a.reward)} · ${escapeHtml(a.tag)}</div>
              </div>
            </div>
          </td>
          <td>${status}</td>
          <td>${a.pinned ? '<span class="bd-pill blue">置顶</span>' : '<span style="color:var(--bd-text-3)">—</span>'}</td>
          <td class="num">${escapeHtml(deadlineFull(a.deadline))}</td>
          <td class="num">${a.claimed ? '<span class="bd-pill warn">有用户领过</span>' : '—'}</td>
          <td>
            <div class="bd-ops">
              <span class="bd-link" data-act="edit">编辑</span>
              <span class="bd-link" data-act="pin">${a.pinned ? '取消置顶' : '置顶'}</span>
              <span class="bd-link" data-act="hide">${a.hidden ? '上架' : '下架'}</span>
              <span class="bd-link danger" data-act="del">删除</span>
            </div>
          </td>
        </tr>`;
    }).join('') : '<tr><td colspan="6" class="empty-row">还没有空投，点右上角「新增空投」</td></tr>';

    pageEl.innerHTML = `
      ${crumb('内容管理', '空投列表')}
      <div class="bd-pagehead">
        <h1>空投列表</h1>
        <button class="bd-btn green" id="new-air">新增空投</button>
      </div>

      <div class="bd-card">
        <div class="bd-filters">
          <div class="bd-field"><label>标题</label>
            <input type="text" id="f-kw" placeholder="模糊匹配" value="${escapeHtml(state.filters.air.kw || '')}"></div>
          <div class="bd-field"><label>状态</label>
            <select id="f-status">
              <option value="">全部</option>
              <option value="live">可领取</option>
              <option value="expired">已过期</option>
              <option value="pinned">已置顶</option>
              <option value="hidden">已下架</option>
            </select></div>
          <div class="bd-field"><label>标签</label>
            <select id="f-tagf">
              <option value="">全部</option>
              <option value="可直接领">可直接领</option>
              <option value="3分钟任务">3分钟任务</option>
            </select></div>
          <div class="bd-filter-actions">
            <button class="bd-btn" id="f-reset">重置</button>
            <button class="bd-btn primary" id="f-search">查询</button>
          </div>
        </div>
      </div>

      <div class="bd-card">
        <div class="head">空投数据 <span style="color:var(--bd-text-2);font-weight:400;font-size:12.5px">共 ${list.length} 条</span></div>
        <div class="bd-table-wrap">
          <table class="bd-table">
            <thead><tr>
              <th>标题</th><th>状态</th><th>置顶</th><th>截止时间</th><th>领取</th><th>操作</th>
            </tr></thead>
            <tbody>${body}</tbody>
          </table>
        </div>
        ${pager('airdrops', list.length, state.pager.airdrops)}
      </div>`;

    // 还原筛选下拉
    if (state.filters.air.status) $('f-status').value = state.filters.air.status;
    if (state.filters.air.tag) $('f-tagf').value = state.filters.air.tag;

    $('new-air').addEventListener('click', () => openAirModal(null));
    $('f-search').addEventListener('click', () => {
      state.filters.air = { kw: $('f-kw').value.trim(), status: $('f-status').value, tag: $('f-tagf').value };
      state.pager.airdrops = 1;
      render();
    });
    $('f-reset').addEventListener('click', () => {
      state.filters.air = {};
      state.pager.airdrops = 1;
      render();
    });
    $('f-kw').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('f-search').click(); });

    bindPager();
    bindAirRows();
  }

  function bindAirRows() {
    pageEl.querySelectorAll('tr[data-id]').forEach((tr) => {
      const id = tr.dataset.id;
      const item = state.airdrops.find((x) => x.id === id);
      if (!item) return;
      tr.querySelector('[data-act="edit"]').addEventListener('click', () => openAirModal(item));
      tr.querySelector('[data-act="pin"]').addEventListener('click', async () => {
        await apiAdmin('/api/admin/airdrops/' + id, { method: 'PATCH', body: JSON.stringify({ pinned: !item.pinned }) });
        toast(item.pinned ? '已取消置顶' : '已置顶');
        await loadAll(); render();
      });
      tr.querySelector('[data-act="hide"]').addEventListener('click', async () => {
        await apiAdmin('/api/admin/airdrops/' + id, { method: 'PATCH', body: JSON.stringify({ hidden: !item.hidden }) });
        toast(item.hidden ? '已上架' : '已下架');
        await loadAll(); render();
      });
      tr.querySelector('[data-act="del"]').addEventListener('click', async () => {
        if (!confirm(`确定删除「${item.title}」？\n删除后 App 上立刻消失，不可恢复。`)) return;
        await apiAdmin('/api/admin/airdrops/' + id, { method: 'DELETE' });
        toast('已删除');
        await loadAll(); render();
      });
    });
  }

  // ════════════════════════════════ 领取申请
  function filteredClaims() {
    const f = state.filters.claim || {};
    return state.claims.filter((r) => {
      if (f.status && r.status !== f.status) return false;
      if (f.kw) {
        const hay = [r.airdropTitle, r.address, r.username, r.chain, r.chainLabel].join(' ').toLowerCase();
        if (!hay.includes(f.kw.toLowerCase())) return false;
      }
      return true;
    });
  }

  function renderClaims() {
    const list = filteredClaims();
    const rows = pageOf('claims', list);
    const pending = state.claims.filter((r) => r.status === 'pending').length;

    const pill = (s) => s === 'paid'
      ? '<span class="bd-pill ok">已发放</span>'
      : s === 'rejected'
        ? '<span class="bd-pill bad">已驳回</span>'
        : '<span class="bd-pill warn">待处理</span>';

    const body = rows.length ? rows.map((r) => `
      <tr data-id="${r.id}">
        <td>
          <b style="color:var(--bd-text)">${escapeHtml(r.airdropTitle || '-')}</b>
          <div style="font-size:11.5px;color:var(--bd-text-3);margin-top:2px">${escapeHtml(r.reward || '')}</div>
        </td>
        <td>${r.username ? escapeHtml(r.username) : '<span style="color:var(--bd-text-3)">未登录用户</span>'}</td>
        <td><span class="bd-pill blue">${escapeHtml(r.chainLabel || r.chain)}</span></td>
        <td class="mono">${escapeHtml(r.address)}</td>
        <td class="num">${escapeHtml((r.createdAt || '').slice(0, 19).replace('T', ' '))}</td>
        <td>${pill(r.status)}</td>
        <td>
          <div class="bd-ops">
            ${r.status !== 'paid' ? '<span class="bd-link" data-act="pay">标记已发放</span>' : ''}
            ${r.status !== 'rejected' ? '<span class="bd-link" data-act="reject">驳回</span>' : ''}
            <span class="bd-link" data-act="copy">复制地址</span>
            <span class="bd-link danger" data-act="del">删除</span>
          </div>
        </td>
      </tr>`).join('') : '<tr><td colspan="7" class="empty-row">还没有收到领取申请</td></tr>';

    pageEl.innerHTML = `
      ${crumb('用户与数据', '领取申请')}
      <div class="bd-pagehead">
        <h1>领取申请</h1>
        <span style="color:var(--bd-text-2);font-size:12.5px">待处理 ${pending} 条 · 用户提交地址后 24 小时内发放</span>
      </div>

      <div class="bd-card">
        <div class="bd-filters">
          <div class="bd-field"><label>空投 / 地址 / 用户</label>
            <input type="text" id="c-kw" placeholder="模糊匹配" value="${escapeHtml((state.filters.claim || {}).kw || '')}"></div>
          <div class="bd-field"><label>状态</label>
            <select id="c-status">
              <option value="">全部</option>
              <option value="pending">待处理</option>
              <option value="paid">已发放</option>
              <option value="rejected">已驳回</option>
            </select></div>
          <div class="bd-filter-actions">
            <button class="bd-btn" id="c-reset">重置</button>
            <button class="bd-btn primary" id="c-search">查询</button>
          </div>
        </div>
      </div>

      <div class="bd-card">
        <div class="head">申请记录 <span style="color:var(--bd-text-2);font-weight:400;font-size:12.5px">共 ${list.length} 条</span></div>
        <div class="bd-table-wrap">
          <table class="bd-table">
            <thead><tr>
              <th>空投</th><th>用户</th><th>网络</th><th>收款地址</th><th>提交时间</th><th>状态</th><th>操作</th>
            </tr></thead>
            <tbody>${body}</tbody>
          </table>
        </div>
        ${pager('claims', list.length, state.pager.claims)}
      </div>`;

    if ((state.filters.claim || {}).status) $('c-status').value = state.filters.claim.status;

    $('c-search').addEventListener('click', () => {
      state.filters.claim = { kw: $('c-kw').value.trim(), status: $('c-status').value };
      state.pager.claims = 1;
      render();
    });
    $('c-reset').addEventListener('click', () => { state.filters.claim = {}; state.pager.claims = 1; render(); });
    $('c-kw').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('c-search').click(); });

    bindPager();

    pageEl.querySelectorAll('tr[data-id]').forEach((tr) => {
      const id = tr.dataset.id;
      const rec = state.claims.find((x) => x.id === id);
      if (!rec) return;

      const setStatus = async (status) => {
        await apiAdmin('/api/admin/claim-requests/' + id, { method: 'PATCH', body: JSON.stringify({ status }) });
        toast(status === 'paid' ? '已标记发放' : status === 'rejected' ? '已驳回' : '已改回待处理');
        await loadAll();
        render();
      };

      tr.querySelector('[data-act="pay"]')?.addEventListener('click', () => setStatus('paid'));
      tr.querySelector('[data-act="reject"]')?.addEventListener('click', () => {
        if (!confirm(`驳回「${rec.username || '该用户'}」的这条申请？`)) return;
        setStatus('rejected');
      });
      tr.querySelector('[data-act="copy"]')?.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(rec.address); toast('地址已复制'); }
        catch (e) { prompt('复制地址：', rec.address); }
      });
      tr.querySelector('[data-act="del"]')?.addEventListener('click', async () => {
        if (!confirm('删除这条申请记录？')) return;
        await apiAdmin('/api/admin/claim-requests/' + id, { method: 'DELETE' });
        toast('已删除');
        await loadAll();
        render();
      });
    });
  }

  // ════════════════════════════════ 用户列表
  function filteredUsers() {
    const f = state.filters.user;
    return state.users.filter((u) => {
      if (f.kw && !u.username.toLowerCase().includes(f.kw.toLowerCase())) return false;
      if (f.shared === 'yes' && !u.shared) return false;
      if (f.shared === 'no' && u.shared) return false;
      if (f.push === 'yes' && !u.pushEarly) return false;
      if (f.push === 'no' && u.pushEarly) return false;
      return true;
    });
  }

  function renderUsers() {
    const list = filteredUsers();
    const rows = pageOf('users', list);

    const body = rows.length ? rows.map((u) => `
      <tr data-id="${u.id}">
        <td><b style="color:var(--bd-text)">${escapeHtml(u.username)}</b></td>
        <td><span class="bd-pill ok">正常</span></td>
        <td class="num">${u.claimedCount}</td>
        <td>${u.shared ? '<span class="bd-pill blue">已分享</span>' : '<span class="bd-pill off">未分享</span>'}</td>
        <td>${u.pushEarly ? '<span class="bd-pill ok">08:00 提前</span>' : '<span class="bd-pill off">09:00</span>'}</td>
        <td class="num">${escapeHtml((u.createdAt || '').slice(0, 19).replace('T', ' '))}</td>
        <td class="num">${u.lastLoginAt ? escapeHtml(u.lastLoginAt.slice(0, 19).replace('T', ' ')) : '—'}</td>
        <td>
          <div class="bd-ops">
            <span class="bd-link" data-act="reset">重置密码</span>
            <span class="bd-link" data-act="copy">复制分享链接</span>
            <span class="bd-link danger" data-act="del">删除</span>
          </div>
        </td>
      </tr>`).join('') : '<tr><td colspan="8" class="empty-row">还没有注册用户</td></tr>';

    pageEl.innerHTML = `
      ${crumb('用户管理', '用户列表')}
      <div class="bd-pagehead">
        <h1>用户列表</h1>
        <span style="color:var(--bd-text-2);font-size:12.5px">密码 bcrypt 加密存储 · 用户忘记密码时在这里重置</span>
      </div>

      <div class="bd-card">
        <div class="bd-filters">
          <div class="bd-field"><label>用户名</label>
            <input type="text" id="u-kw" placeholder="模糊匹配" value="${escapeHtml(state.filters.user.kw || '')}"></div>
          <div class="bd-field"><label>是否分享</label>
            <select id="u-shared">
              <option value="">全部</option>
              <option value="yes">已分享</option>
              <option value="no">未分享</option>
            </select></div>
          <div class="bd-field"><label>推送时间</label>
            <select id="u-push">
              <option value="">全部</option>
              <option value="yes">08:00 提前</option>
              <option value="no">09:00</option>
            </select></div>
          <div class="bd-filter-actions">
            <button class="bd-btn" id="u-reset">重置</button>
            <button class="bd-btn primary" id="u-search">查询</button>
          </div>
        </div>
      </div>

      <div class="bd-card">
        <div class="head">会员数据 <span style="color:var(--bd-text-2);font-weight:400;font-size:12.5px">共 ${list.length} 人</span></div>
        <div class="bd-table-wrap">
          <table class="bd-table">
            <thead><tr>
              <th>用户名</th><th>状态</th><th>已领取</th><th>分享</th><th>推送</th>
              <th>注册时间</th><th>最后登录</th><th>操作</th>
            </tr></thead>
            <tbody>${body}</tbody>
          </table>
        </div>
        ${pager('users', list.length, state.pager.users)}
      </div>`;

    if (state.filters.user.shared) $('u-shared').value = state.filters.user.shared;
    if (state.filters.user.push) $('u-push').value = state.filters.user.push;

    $('u-search').addEventListener('click', () => {
      state.filters.user = { kw: $('u-kw').value.trim(), shared: $('u-shared').value, push: $('u-push').value };
      state.pager.users = 1;
      render();
    });
    $('u-reset').addEventListener('click', () => { state.filters.user = {}; state.pager.users = 1; render(); });
    $('u-kw').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('u-search').click(); });

    bindPager();

    pageEl.querySelectorAll('tr[data-id]').forEach((tr) => {
      const id = tr.dataset.id;
      const u = state.users.find((x) => x.id === id);
      if (!u) return;

      tr.querySelector('[data-act="reset"]').addEventListener('click', async () => {
        if (!confirm(`给「${u.username}」生成新密码？\n旧密码立刻失效，该用户所有设备会被踢下线。`)) return;
        const r = await apiAdmin('/api/admin/users/' + id + '/reset-password', { method: 'POST', body: '{}' });
        alert(`已重置「${r.username}」的密码\n新密码：${r.newPassword}\n\n（只显示这一次，复制发给用户）`);
        await loadAll(); render();
      });

      tr.querySelector('[data-act="copy"]').addEventListener('click', async () => {
        const url = location.origin + u.shareLink;
        try { await navigator.clipboard.writeText(url); toast('已复制分享链接'); }
        catch (e) { prompt('复制下面这条链接：', url); }
      });

      tr.querySelector('[data-act="del"]').addEventListener('click', async () => {
        if (!confirm(`删除用户「${u.username}」？\n他的领取记录和登录态会一并清掉。`)) return;
        await apiAdmin('/api/admin/users/' + id, { method: 'DELETE' });
        toast('已删除');
        await loadAll(); render();
      });
    });
  }

  // ════════════════════════════════ 设备访问
  /** ISO 时间 -> 本地 YYYY-MM-DD */
  function localDay(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    const p = (x) => String(x).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function filteredDevices() {
    const f = state.filters.dev;
    return state.devices.filter((d) => {
      if (f.kw) {
        const hay = [d.model, d.os, d.ip, d.region, d.username].join(' ').toLowerCase();
        if (!hay.includes(f.kw.toLowerCase())) return false;
      }
      if (f.reg === 'yes' && !d.registered) return false;
      if (f.reg === 'no' && d.registered) return false;
      // 时间区间（按首次打开的本地日期，含首尾两天）
      const day = localDay(d.firstOpenAt);
      if (f.from && (!day || day < f.from)) return false;
      if (f.to && (!day || day > f.to)) return false;
      return true;
    });
  }

  function rangeLabel(f) {
    if (!f || (!f.from && !f.to)) return '全部时间 ·';
    if (f.from && f.to && f.from === f.to) return f.from + ' ·';
    return (f.from || '最早') + ' 至 ' + (f.to || '今天') + ' ·';
  }

  function renderDevices() {
    const list = filteredDevices();
    const rows = pageOf('devices', list);

    const body = rows.length ? rows.map((d) => `
      <tr data-id="${d.id}">
        <td><b style="color:var(--bd-text)">${escapeHtml(d.model || '未知')}</b></td>
        <td>${escapeHtml(d.os || '未知')}</td>
        <td class="mono">${escapeHtml(d.ip || '')}</td>
        <td>${escapeHtml(d.region || '未知')}</td>
        <td class="num">${escapeHtml((d.firstOpenAt || '').slice(0, 19).replace('T', ' '))}</td>
        <td class="num">${escapeHtml((d.lastSeenAt || d.firstOpenAt || '').slice(0, 19).replace('T', ' '))}</td>
        <td class="num">${d.visitCount || 1}</td>
        <td>${d.registered
          ? `<span class="bd-pill ok">已注册 · ${escapeHtml(d.username || '')}</span>`
          : '<span class="bd-pill off">未注册</span>'}</td>
        <td><span class="bd-link danger" data-act="del">删除</span></td>
      </tr>`).join('') : '<tr><td colspan="9" class="empty-row">该时间区间内没有设备上报</td></tr>';

    pageEl.innerHTML = `
      ${crumb('数据统计', '设备访问')}
      <div class="bd-pagehead">
        <h1>设备访问</h1>
        <span style="color:var(--bd-text-2);font-size:12.5px">首次安装打开上报一次 · 只采 5 个字段</span>
      </div>

      <div class="bd-card">
        <div class="bd-filters">
          <div class="bd-field"><label>机型 / IP / 地区</label>
            <input type="text" id="d-kw" placeholder="模糊匹配" value="${escapeHtml(state.filters.dev.kw || '')}"></div>
          <div class="bd-field"><label>注册状态</label>
            <select id="d-reg">
              <option value="">全部</option>
              <option value="yes">已注册</option>
              <option value="no">未注册</option>
            </select></div>
          <div class="bd-field"><label>首次打开</label>
            <div style="display:flex;align-items:center;gap:6px">
              <input type="date" id="d-from" value="${escapeHtml(state.filters.dev.from || '')}" style="min-width:135px">
              <span style="color:var(--bd-text-3);font-size:12px">至</span>
              <input type="date" id="d-to" value="${escapeHtml(state.filters.dev.to || '')}" style="min-width:135px">
            </div></div>
          <div class="bd-field"><label>快捷</label>
            <div style="display:flex;gap:6px">
              <button class="bd-btn sm" data-range="today">今天</button>
              <button class="bd-btn sm" data-range="7">近 7 天</button>
              <button class="bd-btn sm" data-range="30">近 30 天</button>
              <button class="bd-btn sm" data-range="all">全部</button>
            </div></div>
          <div class="bd-filter-actions">
            <button class="bd-btn" id="d-reset">重置</button>
            <button class="bd-btn primary" id="d-search">查询</button>
          </div>
        </div>
      </div>

      <div class="bd-card">
        <div class="head">设备数据 <span style="color:var(--bd-text-2);font-weight:400;font-size:12.5px">${rangeLabel(state.filters.dev)} 共 ${list.length} 台</span></div>
        <div class="bd-table-wrap">
          <table class="bd-table">
            <thead><tr>
              <th>机型</th><th>系统</th><th>IP</th><th>地区</th><th>首次打开</th><th>最后活跃</th><th class="num">访问</th><th>注册状态</th><th>操作</th>
            </tr></thead>
            <tbody>${body}</tbody>
          </table>
        </div>
        ${pager('devices', list.length, state.pager.devices)}
      </div>`;

    if (state.filters.dev.reg) $('d-reg').value = state.filters.dev.reg;

    $('d-search').addEventListener('click', () => {
      state.filters.dev = {
        kw: $('d-kw').value.trim(),
        reg: $('d-reg').value,
        from: ($('d-from') || {}).value || '',
        to: ($('d-to') || {}).value || '',
      };
      state.pager.devices = 1;
      render();
    });

    // 快捷时间区间
    pageEl.querySelectorAll('[data-range]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const r = btn.getAttribute('data-range');
        const today = new Date();
        const fmt = (dt) => {
          const p = (x) => String(x).padStart(2, '0');
          return dt.getFullYear() + '-' + p(dt.getMonth() + 1) + '-' + p(dt.getDate());
        };
        let from = '', to = '';
        if (r === 'today') {
          from = to = fmt(today);
        } else if (r === '7' || r === '30') {
          const d0 = new Date(today);
          d0.setDate(d0.getDate() - (Number(r) - 1));
          from = fmt(d0);
          to = fmt(today);
        }
        state.filters.dev = {
          ...state.filters.dev,
          from, to,
        };
        state.pager.devices = 1;
        render();
      });
    });

    ['d-from', 'd-to'].forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener('change', () => $('d-search').click());
    });
    $('d-reset').addEventListener('click', () => { state.filters.dev = {}; state.pager.devices = 1; render(); });
    $('d-kw').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('d-search').click(); });

    bindPager();

    pageEl.querySelectorAll('tr[data-id]').forEach((tr) => {
      tr.querySelector('[data-act="del"]').addEventListener('click', async () => {
        if (!confirm('删除这条访问记录？')) return;
        await apiAdmin('/api/admin/devices/' + tr.dataset.id, { method: 'DELETE' });
        toast('已删除');
        await loadAll(); render();
      });
    });
  }

  // ════════════════════════════════ 设置
  function renderSettings() {
    pageEl.innerHTML = `
      ${crumb('系统', '全站设置')}
      <div class="bd-pagehead">
        <h1>全站设置</h1>
      </div>

      <div class="bd-card">
        <div class="head">「我的」页面 · 通用链接框</div>
        <div style="padding:16px" class="bd-settings">
          <div style="color:var(--bd-text-2);font-size:12.5px;line-height:1.8;margin-bottom:16px">
            这条链接显示在 App「我的」页面，<b style="color:var(--bd-text)">所有用户看到的都是同一条</b>，
            和用户的专属分享链接是两回事。改完点保存，App 上立刻同步，不用重新发版。
          </div>

          <div class="bd-form-row">
            <label for="s-label"><span>标题</span></label>
            <input type="text" id="s-label" maxlength="40" value="${escapeHtml(state.settings.linkLabel || '')}" placeholder="App Store 下载">
            <div class="help">显示在链接框上方，不填默认「官方下载链接」</div>
          </div>

          <div class="bd-form-row">
            <label for="s-link"><span>链接</span></label>
            <input type="url" id="s-link" value="${escapeHtml(state.settings.myPageLink || '')}" placeholder="https://apps.apple.com/app/idxxxxxxxx">
            <div class="help">留空则 App 上显示「链接暂未设置」</div>
          </div>

          <div class="bd-preview-box" id="s-preview"></div>

          <div style="margin-top:16px;display:flex;gap:8px">
            <button class="bd-btn primary" id="s-save">保存</button>
          </div>
          <div class="bd-msg" id="s-msg"></div>
        </div>
      </div>`;

    const drawPreview = () => {
      const label = $('s-label').value.trim() || '官方下载链接';
      const link = $('s-link').value.trim();
      $('s-preview').innerHTML = link
        ? `<div style="color:var(--bd-text-2);margin-bottom:6px">${escapeHtml(label)}</div>`
          + `<div style="display:flex;align-items:center;gap:10px">
               <span style="flex:1;color:var(--bd-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(link)}</span>
               <span style="background:rgba(47,124,246,.15);color:#58a6ff;padding:4px 10px;border-radius:5px;font-size:12px;font-weight:600">一键复制</span>
             </div>`
        : '<span style="color:var(--bd-text-3)">留空时，App 上显示「链接暂未设置」</span>';
    };
    drawPreview();
    $('s-label').addEventListener('input', drawPreview);
    $('s-link').addEventListener('input', drawPreview);

    $('s-save').addEventListener('click', async () => {
      const btn = $('s-save');
      const msg = $('s-msg');
      btn.disabled = true;
      btn.textContent = '保存中…';
      try {
        const r = await apiAdmin('/api/admin/settings', {
          method: 'PUT',
          body: JSON.stringify({ myPageLink: $('s-link').value.trim(), linkLabel: $('s-label').value.trim() }),
        });
        state.settings = r.settings;
        msg.textContent = '已保存，App「我的」页面立刻同步';
        msg.className = 'bd-msg show ok';
        setTimeout(() => { msg.className = 'bd-msg'; }, 3000);
      } catch (e) {
        msg.textContent = '保存失败：' + e.message;
        msg.className = 'bd-msg show err';
      } finally {
        btn.disabled = false;
        btn.textContent = '保存';
      }
    });
  }

  // ════════════════════════════════ 空投弹窗
  function openAirModal(item) {
    editingId = item ? item.id : null;
    currentIcon = item ? (item.icon || '') : '';
    pinnedOn = item ? !!item.pinned : false;
    hiddenOn = item ? !!item.hidden : false;

    $('modal-air-title').textContent = item ? '编辑空投' : '新增空投';
    $('save-btn').textContent = item ? '保存' : '发布';
    $('modal-msg').className = 'bd-msg';

    $('f-id').value = item ? item.id : '';
    $('f-title').value = item ? item.title : '';
    if ($('f-title-en')) $('f-title-en').value = item ? (item.titleEn || '') : '';
    $('f-reward').value = item ? item.reward : '';
    $('f-tag').value = item ? item.tag : '可直接领';
    $('f-deadline').value = item ? (item.deadline || '').slice(0, 16) : defaultDeadline();
    $('f-cost').value = item ? item.cost : '约 0.0005 ETH Gas · 3 分钟';
    if ($('f-intro-en')) $('f-intro-en').value = item ? (item.introEn || '') : '';
    if ($('f-cost-en')) $('f-cost-en').value = item ? (item.costEn || '') : '';
    $('f-intro').value = item ? item.intro : '';
    $('f-steps').value = item ? (item.steps || []).join('\n') : '';
    $('f-link').value = item ? item.link : '';
    $('f-icon-url').value = currentIcon && /^https?:/.test(currentIcon) ? currentIcon : '';
    $('f-pinned').classList.toggle('on', pinnedOn);
    $('f-hidden').classList.toggle('on', hiddenOn);
    $('title-count').textContent = (item ? item.title.length : 0) + '/20';

    renderPreview();
    $('modal-air').classList.add('open');
  }

  function defaultDeadline() {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    d.setHours(23, 59, 0, 0);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function renderPreview() {
    const el = $('icon-preview');
    const title = $('f-title').value.trim();
    if (currentIcon) {
      el.innerHTML = `<img src="${escapeHtml(currentIcon)}" alt="">`;
    } else {
      el.innerHTML = '';
      el.textContent = title ? (title.match(/[A-Za-z]{2,}/) || [title.slice(0, 2)])[0].slice(0, 2).toUpperCase() : '图';
    }
  }

  document.querySelectorAll('[data-close]').forEach((b) => {
    b.addEventListener('click', () => $(b.dataset.close).classList.remove('open'));
  });
  $('modal-air').addEventListener('click', (e) => {
    if (e.target === $('modal-air')) $('modal-air').classList.remove('open');
  });

  $('f-title').addEventListener('input', (e) => {
    $('title-count').textContent = e.target.value.length + '/20';
    renderPreview();
  });

  [['f-pinned', () => pinnedOn, (v) => { pinnedOn = v; }],
   ['f-hidden', () => hiddenOn, (v) => { hiddenOn = v; }]].forEach(([id, , set]) => {
    $(id).addEventListener('click', () => {
      const on = !$(id).classList.contains('on');
      $(id).classList.toggle('on', on);
      set(on);
    });
  });

  $('upload-btn').addEventListener('click', () => $('file-input').click());
  $('clear-icon-btn').addEventListener('click', () => { currentIcon = ''; $('f-icon-url').value = ''; renderPreview(); });
  $('f-icon-url').addEventListener('input', (e) => {
    const v = e.target.value.trim();
    if (v) { currentIcon = v; renderPreview(); }
  });

  $('file-input').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      currentIcon = await compressImage(file, 256);
      renderPreview();
      toast('图标已就绪');
    } catch (err) { toast('图片处理失败'); }
    e.target.value = '';
  });

  function compressImage(file, max) {
    return new Promise((resolve, reject) => {
      if (!/^image\//.test(file.type)) return reject(new Error('不是图片'));
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const side = Math.min(img.width, img.height);
          const canvas = document.createElement('canvas');
          canvas.width = max; canvas.height = max;
          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, max, max);
          let out = canvas.toDataURL('image/webp', 0.9);
          if (!out || out.indexOf('data:image') !== 0) out = canvas.toDataURL('image/png');
          resolve(out);
        };
        img.onerror = () => reject(new Error('无法解析图片'));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error('读取失败'));
      reader.readAsDataURL(file);
    });
  }

  $('save-btn').addEventListener('click', async () => {
    const payload = {
      title: $('f-title').value.trim(),
      titleEn: ($('f-title-en') || {}).value ? $('f-title-en').value.trim() : '',
      icon: currentIcon,
      reward: $('f-reward').value.trim(),
      tag: $('f-tag').value,
      deadline: $('f-deadline').value,
      intro: $('f-intro').value.trim(),
      introEn: ($('f-intro-en') || {}).value ? $('f-intro-en').value.trim() : '',
      cost: $('f-cost').value.trim(),
      costEn: ($('f-cost-en') || {}).value ? $('f-cost-en').value.trim() : '',
      steps: $('f-steps').value,
      link: $('f-link').value.trim(),
      pinned: pinnedOn,
      hidden: hiddenOn,
    };

    const btn = $('save-btn');
    const msg = $('modal-msg');
    btn.disabled = true;
    const old = btn.textContent;
    btn.textContent = '保存中…';

    try {
      if (editingId) {
        await apiAdmin('/api/admin/airdrops/' + editingId, { method: 'PUT', body: JSON.stringify(payload) });
        toast('已保存，App 上立刻更新');
      } else {
        await apiAdmin('/api/admin/airdrops', { method: 'POST', body: JSON.stringify(payload) });
        toast('已发布，App 首页立刻可见');
      }
      $('modal-air').classList.remove('open');
      await loadAll();
      render();
    } catch (e) {
      msg.textContent = '保存失败：' + e.message;
      msg.className = 'bd-msg show err';
    } finally {
      btn.disabled = false;
      btn.textContent = old;
    }
  });

  // ---------------------------------------------------------------- 启动
  if (adminKey) {
    apiAdmin('/api/admin/airdrops')
      .then(() => enter())
      .catch(() => { gateEl.classList.remove('hidden'); appEl.classList.add('hidden'); });
  } else {
    $('gate-key').focus();
  }
})();
