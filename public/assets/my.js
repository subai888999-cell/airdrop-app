/* 我的 */
(function () {
  const { api, escapeHtml, toast, copyText, token, currentUser, setAuth, logout, ICONS, lang, setLang, t } = window.App;

  const contentEl = document.getElementById('content');
  const modal = document.getElementById('modal');
  const modalTitle = document.getElementById('modal-title');
  const modalSub = document.getElementById('modal-sub');
  const modalSubmit = document.getElementById('modal-submit');
  const modalErr = document.getElementById('modal-err');
  const inUser = document.getElementById('in-username');
  const inPwd = document.getElementById('in-password');

  let mode = 'register';
  let state = { user: null, settings: { myPageLink: '', linkLabel: '官方下载链接' }, claimedCount: 0, push: null };

  // 调试用：/my?token=xxx 直接带上登录态看效果
  (function () {
    const q = new URLSearchParams(location.search);
    const t = q.get('token');
    if (t) {
      localStorage.setItem('airdrop_token', t);
      history.replaceState(null, '', location.pathname);
    }
  })();

  // ---------------------------------------------------------------- 弹层
  function openModal(m) {
    mode = m;
    document.querySelectorAll('.modal-tab').forEach((b) => b.classList.toggle('active', b.dataset.mode === m));
    modalTitle.textContent = m === 'register' ? '注册' : '登录';
    modalSub.textContent = m === 'register'
      ? '用户名 4-20 位，字母 + 数字；密码至少 8 位'
      : '用你的用户名和密码登录';
    modalSubmit.textContent = m === 'register' ? '注册' : '登录';
    modalErr.classList.remove('show');
    inPwd.value = '';
    modal.classList.add('open');
    setTimeout(() => inUser.focus(), 120);
  }

  function closeModal() { modal.classList.remove('open'); }

  document.getElementById('modal-close').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.querySelectorAll('.modal-tab').forEach((b) => {
    b.addEventListener('click', () => openModal(b.dataset.mode));
  });

  modalSubmit.addEventListener('click', submit);
  [inUser, inPwd].forEach((el) => el.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); }));

  async function submit() {
    const username = inUser.value.trim();
    const password = inPwd.value;
    modalErr.classList.remove('show');
    modalSubmit.disabled = true;
    modalSubmit.textContent = '请稍候…';

    try {
      const path = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const r = await api(path, { method: 'POST', body: JSON.stringify({ username, password }) });
      setAuth(r.token, r.user);
      // 把匿名期间的领取记录并到账户
      try { await api('/api/claimed/merge', { method: 'POST', body: '{}' }); } catch (e) { /* 忽略 */ }
      closeModal();
      toast(mode === 'register' ? '注册成功' : '登录成功');
      await load();
    } catch (e) {
      modalErr.textContent = e.message;
      modalErr.classList.add('show');
    } finally {
      modalSubmit.disabled = false;
      modalSubmit.textContent = mode === 'register' ? '注册' : '登录';
    }
  }

  // ---------------------------------------------------------------- 渲染
  function guestView() {
    return `
      <div class="auth-hero">
        <div class="auth-avatar">${ICONS.user}</div>
        <h2>还没有账号</h2>
        <p>注册后可以分享链接，提前收到空投信息</p>
        <div class="auth-actions">
          <button class="btn btn-primary" id="go-register">注册</button>
          <button class="btn btn-secondary" id="go-login">登录</button>
        </div>
      </div>
      ${linkBoxHTML()}
      ${visitNoteHTML()}
    `;
  }

  function linkBoxHTML() {
    const link = state.settings.myPageLink || '';
    const label = state.settings.linkLabel || '官方下载链接';
    if (!link) {
      return `
        <div class="link-box-block">
          <div class="link-box-label">${escapeHtml(label)}</div>
          <div class="link-box empty-link">
            <span class="link-text">链接暂未设置</span>
          </div>
        </div>`;
    }
    return `
      <div class="link-box-block">
        <div class="link-box-label">${escapeHtml(label)}</div>
        <div class="link-box">
          <span class="link-text" id="link-text">${escapeHtml(link)}</span>
          <button class="copy-btn" id="copy-link">一键复制</button>
        </div>
      </div>`;
  }

  function visitNoteHTML() {
    return `
      <div class="my-note">
        <b>关于推送</b><br>
        注册并分享一次后，每天 <b>08:00</b> 收到「明日空投预告」；<br>
        没分享的注册用户，每天 <b>09:00</b> 收到「今日空投」。
      </div>`;
  }

  function userView() {
    const u = state.user;
    const link = state.settings.myPageLink || '';
    const shareLink = location.origin + '/s/' + u.shareCode;

    return `
      <div class="user-card">
        <div class="user-avatar">${escapeHtml((u.username || '?').slice(0, 2).toUpperCase())}</div>
        <div class="user-info">
          <div class="user-name">${escapeHtml(u.username)}</div>
          <div class="user-meta">注册于 ${escapeHtml((u.createdAt || '').slice(0, 10))}</div>
        </div>
        <div class="user-badge ${u.pushEarly ? 'on' : ''}">
          ${u.pushEarly ? '提前推送已开通' : '未开通提前推送'}
        </div>
      </div>

      <a class="my-row" href="/claimed">
        <span class="my-row-icon">${ICONS.check}</span>
        <span class="my-row-text">我的已领取</span>
        <span class="my-row-value" id="claimed-count">${state.claimedCount} 条</span>
        <span class="my-row-arrow">${ICONS.right}</span>
      </a>

      <div class="share-block">
        <div class="share-title">
          <span>我的专属分享链接</span>
          ${u.shared ? '<span class="share-tag">已分享 · 8:00 推送</span>' : '<span class="share-tag off">分享后 8:00 推送</span>'}
        </div>
        <div class="link-box">
          <span class="link-text" id="share-text">${escapeHtml(shareLink)}</span>
          <button class="copy-btn" id="copy-share">一键复制</button>
        </div>
        <div class="share-hint">
          ${u.shared
            ? `你已开通提前 1 小时推送，每天 08:00 收到明日空投预告。`
            : `把这条链接分享出去，就能开通「提前 1 小时」权限，每天 08:00 收到明日预告。`}
        </div>
        ${u.shared ? '' : '<button class="btn btn-primary" id="do-share" style="margin-top:10px">分享并开通提前推送</button>'}
      </div>

      ${linkBoxHTML()}

      <div class="my-note">
        <b>当前推送设置</b><br>
        每天 <b>${u.pushEarly ? '08:00（明日预告）' : '09:00（今日空投）'}</b>
        · 下次推送 ${escapeHtml(fmtNext(state.push && state.push.nextPushAt))}
      </div>

      <button class="my-logout" id="do-logout">退出登录</button>
    `;
  }

  function fmtNext(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getMonth() + 1}月${d.getDate()}日 ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function render() {
    contentEl.innerHTML = state.user ? userView() : guestView();

    const r = document.getElementById('go-register');
    if (r) r.addEventListener('click', () => openModal('register'));
    const l = document.getElementById('go-login');
    if (l) l.addEventListener('click', () => openModal('login'));

    const cl = document.getElementById('copy-link');
    if (cl) cl.addEventListener('click', async () => {
      const ok = await copyText(state.settings.myPageLink);
      toast(ok ? '链接已复制' : '复制失败，请手动选中');
      if (ok) { cl.textContent = '已复制'; setTimeout(() => { cl.textContent = '一键复制'; }, 1500); }
    });

    const cs = document.getElementById('copy-share');
    if (cs) cs.addEventListener('click', async () => {
      const ok = await copyText(location.origin + '/s/' + state.user.shareCode);
      toast(ok ? '分享链接已复制' : '复制失败');
      if (ok) { cs.textContent = '已复制'; setTimeout(() => { cs.textContent = '一键复制'; }, 1500); }
    });

    const ds = document.getElementById('do-share');
    if (ds) ds.addEventListener('click', shareNow);

    const lo = document.getElementById('do-logout');
    if (lo) lo.addEventListener('click', async () => {
      try { await api('/api/auth/logout', { method: 'POST', body: '{}' }); } catch (e) { /* 忽略 */ }
      logout();
      toast('已退出');
      await load();
    });
  }

  async function shareNow() {
    const url = location.origin + '/s/' + state.user.shareCode;
    try {
      if (navigator.share) {
        await navigator.share({ title: '今日空投', text: '一起领空投', url });
      } else {
        await copyText(url);
        toast('链接已复制');
      }
    } catch (e) {
      // 用户取消分享也当作已分享一次（需求：分享后开通）
    }
    try {
      const r = await api('/api/auth/share', { method: 'POST', body: '{}' });
      setAuth(token(), r.user);
      state.user = r.user;
      toast('已开通提前 1 小时推送');
      await load();
    } catch (e) {
      toast('开通失败：' + e.message);
    }
  }

  // ---------------------------------------------------------------- 数据
  async function load() {
    try {
      const boot = await api('/api/bootstrap');
      state.settings = boot.settings || state.settings;
      state.user = boot.user || null;
      state.claimedCount = (boot.claimed || []).length;
      if (state.user) setAuth(token(), state.user);
      else if (currentUser()) logout();

      if (state.user) {
        try {
          const p = await api('/api/push/me');
          state.push = p;
          state.user.pushEarly = p.pushEarly;
        } catch (e) { /* 忽略 */ }
      }
      render();
    } catch (e) {
      contentEl.innerHTML = `<div class="empty"><span class="emoji">${ICONS.alert}</span>加载失败：${escapeHtml(e.message)}</div>`;
    }
  }


  // 语言切换
  (function () {
    const row = document.getElementById('lang-row');
    const icon = document.getElementById('lang-icon');
    if (icon) icon.innerHTML = ICONS.settings;
    if (!row) return;
    row.addEventListener('click', () => {
      setLang(lang() === 'zh' ? 'en' : 'zh');
      location.reload();   // 最简单可靠：整页刷新
    });
  })();

  load();
  window.addEventListener('focus', load);
})();
