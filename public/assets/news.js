/* 资讯页 */
(function () {
  const { api, escapeHtml, toast, ICONS, t, lang } = window.App;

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
    const d0 = new Date(iso);
    if (isNaN(d0.getTime())) return '';
    const diff = Date.now() - d0.getTime();
    const min = Math.floor(diff / 60000);
    if (min < 1) return t('news.justNow');
    if (min < 60) return t('news.minsAgo', { n: min });
    const h = Math.floor(min / 60);
    if (h < 24) return t('news.hoursAgo', { n: h });
    const dd = Math.floor(h / 24);
    if (dd === 1) return t('news.yesterday');
    if (dd < 7) return t('news.daysAgo', { n: dd });
    return (d0.getMonth() + 1) + '-' + String(d0.getDate()).padStart(2, '0');
  }

  /** 中文模式优先用译文，没有就用英文原文 */
  function titleOf(it) {
    return it.title;
  }

  function cardHTML(it) {
    const thumb = it.image
      ? `<div class="news-thumb"><img src="${escapeHtml(it.image)}" alt="" loading="lazy" onerror="this.parentNode.style.display='none'"></div>`
      : '';
    return `
      <a class="news-card" href="${escapeHtml(it.link)}" target="_blank" rel="noopener noreferrer" data-id="${escapeHtml(it.id)}">
        <div class="news-top">
          <span class="news-src" style="background:${escapeHtml(it.color || `#2f6bf5`)}">${escapeHtml(it.source)}</span>
          <span class="news-time">${escapeHtml(relTime(it.time))}</span>
        </div>
        <div class="news-body">
          <div class="txt">
            <div class="news-title">${escapeHtml(titleOf(it))}</div>
            ${it.summary ? `<div class="news-summary">${escapeHtml(it.summary)}</div>` : ''}
          </div>
          ${thumb}
        </div>
        <div class="news-foot">${ICONS.share}<span>${t('news.read')}</span></div>
      </a>`;
  }

  function render(data) {
    items = data.items || [];

    if (!items.length) {
      if (bannerEl) bannerEl.textContent = t('news.empty');
      listEl.innerHTML = `<div class="empty"><span class="emoji">${ICONS.inbox}</span>
        ${t('news.empty')}<br><small style="color:var(--ink-3)">${t('news.pullHint')}</small></div>`;
      return;
    }

    const srcNames = [...new Set(items.map((i) => i.source))];
    if (bannerEl) bannerEl.innerHTML = t('news.banner', { n: '<b>' + items.length + '</b>', s: srcNames.length });

    const updated = data.updatedAt ? new Date(data.updatedAt) : null;
    updatedEl.textContent = (updated && !isNaN(updated.getTime()))
      ? t('news.updated', { t: relTime(data.updatedAt) })
      : '';

    listEl.innerHTML = items.map(cardHTML).join('');
  }

  function load(force) {
    listEl.innerHTML = `<div class="empty"><span class="emoji">${ICONS.hourglass}</span>${t('news.loading')}</div>`;
    api('/api/news?lang=' + lang() + (force ? '&refresh=1' : ''))
      .then(render)
      .catch((e) => {
        listEl.innerHTML = `<div class="empty"><span class="emoji">${ICONS.alert}</span>
          ${t('news.fail')}: ${escapeHtml(e.message)}<br>
          <small style="color:var(--ink-3)">${t('news.pullHint')}</small></div>`;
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
    if (dy > 70) { toast(t('common.refresh')); load(true); }
  }, { passive: true });

  load(false);
  // 从别的 tab 切回来时，如果超过 5 分钟就静默刷新
  let lastLoad = Date.now();
  window.addEventListener('focus', () => {
    if (Date.now() - lastLoad > 5 * 60 * 1000) { lastLoad = Date.now(); load(false); }
  });
})();
