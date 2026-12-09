/* 首页 —— 今日空投 */
(function () {
  const { api, iconHTML, escapeHtml, dateLabel, deadlineText, tagClass, toast, ICONS, t, lang } = window.App;

  const listEl = document.getElementById('list');
  const bannerEl = document.getElementById('banner-text');

  const bannerIcon = document.getElementById('banner-icon');
  if (bannerIcon) bannerIcon.innerHTML = ICONS.gift;

  /** 英文界面优先用英文标题，没填就用中文标题 */
  function titleOf(it) {
    return (lang() === 'en' && it.titleEn) ? it.titleEn : it.title;
  }

  /** 标签本地化：数据库存中文，英文界面映射成英文 */
  function tagLabel(tag) {
    const s = String(tag || '');
    if (s.indexOf('直接') >= 0) return t('tag.instant');
    return t('tag.task');
  }

  function cardHTML(item) {
    const expiredCls = item.expired ? ' is-expired' : '';
    const tag = expiredCls
      ? `<span class="tag tag-expired">${t('tag.expired')}</span>`
      : `<span class="tag ${tagClass(item.tag)}">${escapeHtml(tagLabel(item.tag))}</span>`;

    const ddl = item.expired
      ? `<span class="deadline">${t('deadline.done')}</span>`
      : `<span class="deadline ${item.deadline && deadlineText(item.deadline).indexOf('今晚') >= 0 ? 'urgent' : ''}">${ICONS.clock}<span>${escapeHtml(deadlineText(item.deadline))}</span></span>`;

    const claimedPill = item.claimed ? `<span class="claimed-pill">${ICONS.check}<span>${t('tag.claimed')}</span></span>` : '';
    const pin = item.pinned ? `<span class="pin-badge">${t('tag.pin')}</span>` : '';

    return `
      <article class="card${expiredCls}" data-id="${item.id}">
        <div class="card-head">
          ${iconHTML(item)}
          <div class="card-body">
            <h3 class="card-title">${pin}${escapeHtml(titleOf(item))} ${claimedPill}</h3>
            <div class="meta-row">
              ${tag}
              <span class="reward"><small>${t('tag.est')}</small> ${escapeHtml(item.reward)}</span>
              ${ddl}
            </div>
          </div>
        </div>
        <div class="card-foot">
          <a class="btn-ghost" href="/detail?id=${encodeURIComponent(item.id)}">
            ${item.expired ? t('card.detail') : t('card.view')}
            <span class="arrow">→</span>
          </a>
        </div>
      </article>`;
  }

  function render(data) {
    const items = data.airdrops || [];
    const s = data.stats || { claimable: 0, maxReward: 0, totalReward: 0 };

    if (!items.length) {
      bannerEl.textContent = t('home.noData');
      listEl.innerHTML = `<div class="empty"><span class="emoji">${ICONS.inbox}</span>${t('home.empty')}<br>${t('home.emptySub')}</div>`;
      return;
    }

    // 合计 = 所有可领条目预估上限相加（$40 + $40 + $25 = $105）
    const total = s.totalReward != null ? s.totalReward : s.maxReward;
    const bannerHtml = total > 0
      ? t('home.banner', { n: '<b>' + s.claimable + '</b>', v: total })
      : t('home.bannerShort', { n: '<b>' + s.claimable + '</b>' });
    bannerEl.innerHTML = bannerHtml;

    listEl.innerHTML = items.map(cardHTML).join('');

    listEl.querySelectorAll('.card').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('a')) return;
        location.href = '/detail?id=' + encodeURIComponent(el.dataset.id);
      });
    });
  }

  api('/api/bootstrap')
    .then(render)
    .catch((e) => {
      listEl.innerHTML = `<div class="empty"><span class="emoji">${ICONS.alert}</span>加载失败：${escapeHtml(e.message)}<br><small>请确认服务已启动</small></div>`;
    });

  // 从详情页返回时刷新状态
  window.addEventListener('focus', () => {
    api('/api/bootstrap').then(render).catch(() => {});
  });
})();
