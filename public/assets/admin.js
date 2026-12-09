/* 后台管理 */
(function () {
  const { escapeHtml, deadlineText, deadlineFull, tagClass, toast } = window.App;

  const KEY_STORAGE = 'airdrop_admin_key';
  let adminKey = localStorage.getItem(KEY_STORAGE) || '';
  // 支持 /admin?key=xxx 直接进入（方便自己做书签）
  const urlKey = new URLSearchParams(location.search).get('key');
  if (urlKey) adminKey = urlKey;
  let currentIcon = '';      // dataURL 或 url
  let editingId = null;
  let cache = [];            // 当前列表数据
  let pinnedOn = false;
  let hiddenOn = false;

  const $ = (id) => document.getElementById(id);
  const gateEl = $('gate');
  const appEl = $('app');
  const listEl = $('admin-list');
  const msgEl = $('msg');

  // ------------------------------------------------ 请求
  async function apiAdmin(path, opts) {
    opts = opts || {};
    const headers = Object.assign(
      { 'Content-Type': 'application/json', 'x-admin-key': adminKey },
      opts.headers || {}
    );
    const res = await fetch(path, Object.assign({}, opts, { headers }));
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (res.status === 401) {
      localStorage.removeItem(KEY_STORAGE);
      adminKey = '';
      gateEl.classList.remove('hidden');
      throw new Error('登录已失效，请重新输入口令');
    }
    if (!res.ok) throw new Error((data && (data.message || (data.messages || []).join('；'))) || ('请求失败 ' + res.status));
    return data;
  }

  function showMsg(text, type) {
    msgEl.textContent = text;
    msgEl.className = 'msg show ' + (type || 'ok');
    clearTimeout(msgEl._t);
    msgEl._t = setTimeout(() => { msgEl.className = 'msg'; }, 3200);
  }

  // ------------------------------------------------ 登录门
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
      if (!r.ok) {
        $('gate-err').classList.add('show');
        return;
      }
      adminKey = key;
      localStorage.setItem(KEY_STORAGE, key);
      enter();
    } catch (e) {
      $('gate-err').textContent = '连接失败：' + e.message;
      $('gate-err').classList.add('show');
    }
  }

  $('logout-btn').addEventListener('click', () => {
    localStorage.removeItem(KEY_STORAGE);
    adminKey = '';
    location.reload();
  });

  function enter() {
    gateEl.classList.add('hidden');
    appEl.classList.remove('hidden');
    loadList();
    loadUsers();
    loadDevices();
    loadSettings();
    const savedTab = localStorage.getItem(TAB_KEY);
    if (savedTab && savedTab !== 'air') switchTab(savedTab);
  }

  // ------------------------------------------------ 开关
  function bindSwitch(el, initial, onChange) {
    el.classList.toggle('on', !!initial);
    el.addEventListener('click', () => {
      const on = !el.classList.contains('on');
      el.classList.toggle('on', on);
      onChange(on);
    });
  }
  bindSwitch($('f-pinned'), false, (v) => { pinnedOn = v; });
  bindSwitch($('f-hidden'), false, (v) => { hiddenOn = v; });

  // ------------------------------------------------ 图标
  $('upload-btn').addEventListener('click', () => $('file-input').click());

  $('file-input').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const dataUrl = await compressImage(file, 256);
      currentIcon = dataUrl;
      renderPreview();
      toast('图标已就绪');
    } catch (err) {
      toast('图片处理失败');
    }
    e.target.value = '';
  });

  $('clear-icon-btn').addEventListener('click', () => {
    currentIcon = '';
    $('f-icon-url').value = '';
    renderPreview();
  });

  $('f-icon-url').addEventListener('input', (e) => {
    const v = e.target.value.trim();
    if (v) { currentIcon = v; renderPreview(); }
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

  function renderPreview() {
    const el = $('icon-preview');
    const title = $('f-title').value.trim();
    if (currentIcon) {
      el.innerHTML = `<img src="${escapeHtml(currentIcon)}" alt="">`;
    } else {
      const grad = 'linear-gradient(135deg,#5b7cff,#2f5bea)';
      el.style.background = grad;
      el.innerHTML = '';
      el.textContent = title ? title.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || title.slice(0, 2) : '图';
    }
  }

  // ------------------------------------------------ 表单
  $('f-title').addEventListener('input', (e) => {
    $('title-count').textContent = e.target.value.length + '/20';
    renderPreview();
  });

  function defaultDeadline() {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    d.setHours(23, 59, 0, 0);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function resetForm() {
    editingId = null;
    currentIcon = '';
    pinnedOn = false;
    hiddenOn = false;
    $('f-id').value = '';
    $('f-title').value = '';
    $('f-reward').value = '';
    $('f-tag').value = '可直接领';
    $('f-deadline').value = defaultDeadline();
    $('f-intro').value = '';
    $('f-cost').value = '约 0.0005 ETH Gas · 3 分钟';
    $('f-steps').value = '';
    $('f-link').value = '';
    $('f-icon-url').value = '';
    $('f-pinned').classList.remove('on');
    $('f-hidden').classList.remove('on');
    $('title-count').textContent = '0/20';
    $('form-title').textContent = '新增一条空投';
    $('save-btn').textContent = '发布';
    renderPreview();
  }

  function fillForm(item) {
    editingId = item.id;
    currentIcon = item.icon || '';
    pinnedOn = !!item.pinned;
    hiddenOn = !!item.hidden;
    $('f-id').value = item.id;
    $('f-title').value = item.title || '';
    $('f-reward').value = item.reward || '';
    $('f-tag').value = item.tag || '可直接领';
    $('f-deadline').value = (item.deadline || '').slice(0, 16);
    $('f-intro').value = item.intro || '';
    $('f-cost').value = item.cost || '';
    $('f-steps').value = (item.steps || []).join('\n');
    $('f-link').value = item.link || '';
    $('f-icon-url').value = /^https?:/.test(currentIcon) ? currentIcon : '';
    $('f-pinned').classList.toggle('on', pinnedOn);
    $('f-hidden').classList.toggle('on', hiddenOn);
    $('title-count').textContent = (item.title || '').length + '/20';
    $('form-title').textContent = '编辑：' + item.title;
    $('save-btn').textContent = '保存修改';
    renderPreview();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  $('cancel-btn').addEventListener('click', () => {
    resetForm();
    showMsg('已清空表单', 'ok');
  });

  $('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      title: $('f-title').value.trim(),
      icon: currentIcon,
      reward: $('f-reward').value.trim(),
      tag: $('f-tag').value,
      deadline: $('f-deadline').value,
      intro: $('f-intro').value.trim(),
      cost: $('f-cost').value.trim(),
      steps: $('f-steps').value,
      link: $('f-link').value.trim(),
      pinned: pinnedOn,
      hidden: hiddenOn,
    };

    const btn = $('save-btn');
    btn.disabled = true;
    const oldText = btn.textContent;
    btn.textContent = '保存中…';
    try {
      if (editingId) {
        await apiAdmin('/api/admin/airdrops/' + encodeURIComponent(editingId), {
          method: 'PUT', body: JSON.stringify(payload),
        });
        showMsg('已保存，App 上立刻更新', 'ok');
      } else {
        await apiAdmin('/api/admin/airdrops', { method: 'POST', body: JSON.stringify(payload) });
        showMsg('已发布，App 首页立刻可见', 'ok');
      }
      resetForm();
      await loadList();
    } catch (err) {
      showMsg('保存失败：' + err.message, 'err');
    } finally {
      btn.disabled = false;
      btn.textContent = editingId ? '保存修改' : '发布';
    }
  });

  // ------------------------------------------------ 列表
  async function loadList() {
    try {
      const data = await apiAdmin('/api/admin/airdrops');
      cache = data.airdrops || [];
      renderList();
    } catch (e) {
      listEl.innerHTML = `<div class="empty"><span class="emoji">⚠️</span>${escapeHtml(e.message)}</div>`;
    }
  }

  function renderList() {
    $('total-badge').textContent = cache.length + ' 条';

    // 今日新增 + 今日可领（需求：首页每天 3-5 条）
    const today = new Date().toDateString();
    const todayCount = cache.filter((i) => new Date(i.createdAt || 0).toDateString() === today).length;
    const liveCount = cache.filter((i) => !i.expired && !i.hidden).length;
    $('today-badge').textContent = '今日新增 ' + todayCount;
    const hintEl = $('live-hint');
    if (hintEl) {
      hintEl.textContent = '今日可领 ' + liveCount + ' 条（建议 3-5 条）';
      hintEl.style.color = liveCount >= 3 && liveCount <= 5 ? 'var(--green)' : 'var(--ink-3)';
    }

    if (!cache.length) {
      listEl.innerHTML = `<div class="empty"><span class="emoji">📭</span>还没有空投<br><small>在左边填完点「发布」</small></div>`;
      return;
    }

    listEl.innerHTML = cache.map((item) => {
      const badges = [];
      if (item.pinned) badges.push('<span class="badge">置顶</span>');
      if (item.hidden) badges.push('<span class="badge gray">已下架</span>');
      if (item.expired) badges.push('<span class="badge red">已过期</span>');
      if (item.claimed) badges.push('<span class="badge gray">用户已领</span>');

      const iconBox = item.icon && String(item.icon).trim()
        ? `<div class="icon"><img src="${escapeHtml(item.icon)}" alt="" style="width:100%;height:100%;object-fit:cover"></div>`
        : `<div class="icon">${escapeHtml((item.title || '?').replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || item.title.slice(0, 2))}</div>`;

      return `
        <div class="admin-item ${item.pinned ? 'is-pinned' : ''}" data-id="${item.id}">
          ${iconBox}
          <div class="info">
            <div class="t">${escapeHtml(item.title)} ${badges.join(' ')}</div>
            <div class="m">
              <span class="tag ${tagClass(item.tag)}" style="font-size:11px">${escapeHtml(item.tag)}</span>
              <span style="color:var(--green);font-weight:700">${escapeHtml(item.reward)}</span>
              <span>截止 ${escapeHtml(deadlineFull(item.deadline))}</span>
            </div>
          </div>
          <div class="btns">
            <button class="mini-btn" data-act="edit">编辑</button>
            <button class="mini-btn" data-act="pin">${item.pinned ? '取消置顶' : '置顶'}</button>
            <button class="mini-btn danger" data-act="del">删除</button>
          </div>
        </div>`;
    }).join('');

    listEl.querySelectorAll('.admin-item').forEach((row) => {
      const id = row.dataset.id;
      const item = cache.find((x) => x.id === id);

      row.querySelector('[data-act="edit"]').addEventListener('click', () => fillForm(item));

      row.querySelector('[data-act="pin"]').addEventListener('click', async () => {
        try {
          await apiAdmin('/api/admin/airdrops/' + encodeURIComponent(id), {
            method: 'PATCH', body: JSON.stringify({ pinned: !item.pinned }),
          });
          toast(item.pinned ? '已取消置顶' : '已置顶到首页');
          loadList();
        } catch (e) { toast('操作失败：' + e.message); }
      });

      row.querySelector('[data-act="del"]').addEventListener('click', async () => {
        if (!confirm(`确定删除「${item.title}」？\n删除后 App 上立刻消失，不可恢复。`)) return;
        try {
          await apiAdmin('/api/admin/airdrops/' + encodeURIComponent(id), { method: 'DELETE' });
          toast('已删除');
          if (editingId === id) resetForm();
          loadList();
        } catch (e) { toast('删除失败：' + e.message); }
      });
    });
  }

  // ------------------------------------------------ 顶部 Tab 切换
  const TAB_KEY = 'airdrop_admin_tab';
  function switchTab(name) {
    document.querySelectorAll('#admin-tabs button').forEach((b) => {
      b.classList.toggle('on', b.dataset.tab === name);
    });
    ['air', 'users', 'devices', 'settings'].forEach((t) => {
      const el = document.getElementById('tab-' + t);
      if (el) el.classList.toggle('hidden', t !== name);
    });
    localStorage.setItem(TAB_KEY, name);
    if (name === 'users') loadUsers();
    if (name === 'devices') loadDevices();
    if (name === 'settings') loadSettings();
  }
  document.querySelectorAll('#admin-tabs button').forEach((b) => {
    b.addEventListener('click', () => switchTab(b.dataset.tab));
  });
  // ------------------------------------------------ 用户列表
  function fmtTime(v) {
    if (!v) return '—';
    const d = new Date(v);
    if (isNaN(d.getTime())) return '—';
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  async function loadUsers() {
    const rows = document.getElementById('user-rows');
    if (!rows) return;
    try {
      const data = await apiAdmin('/api/admin/users');
      const list = data.users || [];
      document.getElementById('badge-users').textContent = list.length ? list.length : '';
      document.getElementById('user-count').textContent = list.length + ' 人';

      if (!list.length) {
        rows.innerHTML = '<tr><td colspan="7" class="empty-row">还没有注册用户</td></tr>';
        return;
      }

      rows.innerHTML = list.map((u) => `
        <tr data-id="${u.id}">
          <td><b>${escapeHtml(u.username)}</b></td>
          <td>${fmtTime(u.createdAt)}</td>
          <td>${fmtTime(u.lastLoginAt)}</td>
          <td>${u.claimedCount} 条</td>
          <td>${u.shared ? '<span class="badge">已分享</span>' : '<span class="badge gray">未分享</span>'}</td>
          <td>${u.pushEarly ? '<span class="badge">8:00 提前</span>' : '<span class="badge gray">9:00</span>'}</td>
          <td>
            <button class="mini-btn" data-act="reset">重置密码</button>
            <button class="mini-btn" data-act="sharelink">复制分享链接</button>
            <button class="mini-btn danger" data-act="del">删除</button>
          </td>
        </tr>`).join('');

      rows.querySelectorAll('tr').forEach((tr) => {
        const id = tr.dataset.id;
        const user = list.find((x) => x.id === id);

        tr.querySelector('[data-act="reset"]').addEventListener('click', async () => {
          if (!confirm(`给「${user.username}」生成一个新密码？\n生成后旧密码立刻失效，该用户所有设备会被踢下线。`)) return;
          try {
            const r = await apiAdmin('/api/admin/users/' + id + '/reset-password', {
              method: 'POST', body: JSON.stringify({}),
            });
            const box = document.getElementById('pwd-result');
            box.innerHTML = `已为 <b>${escapeHtml(r.username)}</b> 重置密码，新密码：<code>${escapeHtml(r.newPassword)}</code>（复制发给用户，只显示这一次）`;
            box.classList.add('show');
            loadUsers();
          } catch (e) { alert('重置失败：' + e.message); }
        });

        tr.querySelector('[data-act="sharelink"]').addEventListener('click', async () => {
          const url = location.origin + user.shareLink;
          const ok = await navigator.clipboard.writeText(url).then(() => true).catch(() => false);
          alert(ok ? '已复制：\n' + url : '复制失败，链接是：\n' + url);
        });

        tr.querySelector('[data-act="del"]').addEventListener('click', async () => {
          if (!confirm(`删除用户「${user.username}」？\n他的领取记录和登录态都会一并清掉。`)) return;
          try {
            await apiAdmin('/api/admin/users/' + id, { method: 'DELETE' });
            loadUsers();
          } catch (e) { alert('删除失败：' + e.message); }
        });
      });
    } catch (e) {
      rows.innerHTML = `<tr><td colspan="7" class="empty-row">加载失败：${escapeHtml(e.message)}</td></tr>`;
    }
  }

  // ------------------------------------------------ 设备访问
  async function loadDevices() {
    const rows = document.getElementById('device-rows');
    if (!rows) return;
    try {
      const data = await apiAdmin('/api/admin/devices');
      const list = data.devices || [];
      document.getElementById('badge-devices').textContent = list.length ? list.length : '';
      document.getElementById('device-count').textContent = list.length + ' 台';

      if (!list.length) {
        rows.innerHTML = '<tr><td colspan="7" class="empty-row">还没有设备上报</td></tr>';
        return;
      }

      rows.innerHTML = list.map((d) => `
        <tr data-id="${d.id}">
          <td><b>${escapeHtml(d.model || '未知')}</b></td>
          <td>${escapeHtml(d.os || '未知')}</td>
          <td class="mono">${escapeHtml(d.ip || '')}</td>
          <td>${escapeHtml(d.region || '未知')}</td>
          <td>${fmtTime(d.firstOpenAt)}</td>
          <td>${d.registered
            ? `<span class="badge">已注册 · ${escapeHtml(d.username || '')}</span>`
            : '<span class="badge gray">未注册</span>'}</td>
          <td><button class="mini-btn danger" data-del="${d.id}">删除</button></td>
        </tr>`).join('');

      rows.querySelectorAll('[data-del]').forEach((b) => {
        b.addEventListener('click', async () => {
          if (!confirm('删除这条访问记录？')) return;
          try {
            await apiAdmin('/api/admin/devices/' + b.dataset.del, { method: 'DELETE' });
            loadDevices();
          } catch (e) { alert('删除失败：' + e.message); }
        });
      });
    } catch (e) {
      rows.innerHTML = `<tr><td colspan="7" class="empty-row">加载失败：${escapeHtml(e.message)}</td></tr>`;
    }
  }

  // ------------------------------------------------ 全站设置（我的页面链接框）
  async function loadSettings() {
    try {
      const s = await apiAdmin('/api/admin/settings');
      document.getElementById('s-label').value = s.linkLabel || '';
      document.getElementById('s-link').value = s.myPageLink || '';
      renderSettingsPreview();
    } catch (e) { /* 忽略 */ }
  }

  function renderSettingsPreview() {
    const label = document.getElementById('s-label').value.trim() || '官方下载链接';
    const link = document.getElementById('s-link').value.trim();
    const el = document.getElementById('s-preview');
    if (!el) return;
    el.innerHTML = link
      ? `<div style="font-size:11.5px;color:#8a90a6;margin-bottom:6px">${escapeHtml(label)}</div>`
        + `<div style="display:flex;align-items:center;gap:10px">
             <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(link)}</span>
             <span style="background:#eaf0ff;color:#2f5bea;padding:5px 10px;border-radius:7px;font-size:11.5px;font-weight:700">一键复制</span>
           </div>`
      : '<span style="color:#8a90a6">留空时，App 上显示「后台还没有设置链接」</span>';
  }

  document.getElementById('s-label')?.addEventListener('input', renderSettingsPreview);
  document.getElementById('s-link')?.addEventListener('input', renderSettingsPreview);

  document.getElementById('s-save')?.addEventListener('click', async () => {
    const btn = document.getElementById('s-save');
    const msg = document.getElementById('s-msg');
    btn.disabled = true;
    btn.textContent = '保存中…';
    try {
      await apiAdmin('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          myPageLink: document.getElementById('s-link').value.trim(),
          linkLabel: document.getElementById('s-label').value.trim(),
        }),
      });
      msg.textContent = '已保存，App「我的」页面立刻同步';
      msg.className = 'msg show ok';
      setTimeout(() => { msg.className = 'msg'; }, 3000);
    } catch (e) {
      msg.textContent = '保存失败：' + e.message;
      msg.className = 'msg show err';
    } finally {
      btn.disabled = false;
      btn.textContent = '保存';
    }
  });

  // ------------------------------------------------ 启动
  resetForm();
  if (adminKey) {
    // 先静默验证一次口令
    apiAdmin('/api/admin/airdrops').then(() => enter()).catch(() => {
      gateEl.classList.remove('hidden');
      appEl.classList.add('hidden');
    });
  } else {
    $('gate-key').focus();
  }

  // 支持 /admin?tab=users 直接定位（截图 / 收藏用）
  const qt = new URLSearchParams(location.search).get('tab');
  if (qt) setTimeout(() => switchTab(qt), 400);
})();
