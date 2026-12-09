/* 资讯页 */
(function () {
  const { api, escapeHtml, toast, ICONS } = window.App;

  const listEl = document.getElementById('list');
  const bannerEl = document.getElementById('banner-text');
  const bannerIcon = document.getElementById('banner-icon');
  const updatedEl = document.getElementById('news-updated');
  const loadingIcon = document.getElementById('loading-icon');

  if (bannerIcon) bannerIcon.innerHTML = ICONS.news;
  if (loadingIcon) loadingIcon.innerHTML = ICONS.hourglass;

  let items = [];

  // 相对时间
  function relTime(iso) {
    if (!iso) return '';
    const t = new Date(iso);
    if (isNaN(t.getTime())) return '';
    const diff = Date.now() - t.getTime();
    const min = Math.floor(diff / 60000);
    if (min < 1) return '刚刚';
    if (min < 60) return min + ' 分钟前';
    const h = Math.floor(min / 60);
    if (h < 24) return h + ' 小时前';
    const d = Math.floor(h / 24);
    if (d === 1) return '昨天';
    if (d < 7) return d + ' 天前';
    return (t.getMonth() + 1) + '-' + String(t.getDate()).padStart(2, '0');
  }

  function cardHTML(it) {
    const thumb = it.image
      ? `<div class="news-thumb"><img src="${escapeHtml(it.image)}" alt="" loading="lazy" onerror="this.parentNode.style.display='none'"></div>`
      : '';
    return `
      <a class="news-card" href="${escapeHtml(it.link)}" target="_blank" rel="noopener noreferrer" data-id="${escapeHtml(it.id)}">
        <div class="news-top">
          <span class="news-src" style="background:${escapeHtml(it.color || '#2f6bf5')}">${escapeHtml(it.source)}</span>
          <span class="news-time">${escapeHtml(relTime(it.time))}</span>
        </div>
        <div class="news-body">
          <div class="txt">
            <div class="news-title">${escapeHtml(it.title)}</div>
            ${it.summary ? `<div class="news-summary">${escapeHtml(it.summary)}</div>` : ''}
          </div>
          ${thumb}
        </div>
        <div class="news-foot">${ICONS.share}<span>阅读原文</span></div>
      </a>`;
  }

  function render(data) {
    items = data.items || [];

    if (!items.length) {
      bannerEl.textContent = '暂无资讯';
      listEl.innerHTML = `<div class="empty"><span class="emoji">${ICONS.inbox}</span>
        暂时没有抓到资讯<br><small style="color:var(--ink-3)">下拉刷新试试</small></div>`;
      return;
    }

    const srcNames = [...new Set(items.map((i) => i.source))];
    bannerEl.innerHTML = `已更新 <b>${items.length}</b> 条 · ${srcNames.length} 个来源`;

    const t = data.updatedAt ? new Date(data.updatedAt) : null;
    updatedEl.textContent = t && !isNaN(t.getTime())
      ? `更新于 ${relTime(data.updatedAt)}`
      : '';

    listEl.innerHTML = items.map(cardHTML).join('');
  }

  function load(force) {
    listEl.innerHTML = `<div class="empty"><span class="emoji">${ICONS.hourglass}</span>加载中…</div>`;
    api('/api/news' + (force ? '?refresh=1' : ''))
      .then(render)
      .catch((e) => {
        listEl.innerHTML = `<div class="empty"><span class="emoji">${ICONS.alert}</span>
          加载失败：${escapeHtml(e.message)}<br>
          <small style="color:var(--ink-3)">下拉刷新重试</small></div>`;
      });
  }

  // 下拉刷新（触摸）
  let startY = 0;
  let pulling = false;
  document.addEventListener('touchstart', (e) => {
    if (window.scrollY <= 0) { startY = e.touches[0].clientY; pulling = true; }
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (!pulling) return;
    const dy = e.changedTouches[0].clientY - startY;
    pulling = false;
    if (dy > 70) { toast('刷新中…'); load(true); }
  }, { passive: true });

  load(false);
  // 从别的 tab 切回来时，如果超过 5 分钟就静默刷新
  let lastLoad = Date.now();
  window.addEventListener('focus', () => {
    if (Date.now() - lastLoad > 5 * 60 * 1000) { lastLoad = Date.now(); load(false); }
  });
})();
