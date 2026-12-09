/* 首页 —— 今日空投 */
(function () {
  const { api, iconHTML, escapeHtml, dateLabel, deadlineText, tagClass, toast, ICONS } = window.App;

  const listEl = document.getElementById('list');
  const bannerEl = document.getElementById('banner-text');

  const bannerIcon = document.getElementById('banner-icon');
  if (bannerIcon) bannerIcon.innerHTML = ICONS.gift;

  function cardHTML(item) {
    const expiredCls = item.expired ? ' is-expired' : '';
    const tag = expiredCls
      ? '<span class="tag tag-expired">已过期</span>'
      : `<span class="tag ${tagClass(item.tag)}">${escapeHtml(item.tag)}</span>`;

    const ddl = item.expired
      ? '<span class="deadline">已结束</span>'
      : `<span class="deadline ${item.deadline && deadlineText(item.deadline).indexOf('今晚') >= 0 ? 'urgent' : ''}">${ICONS.clock}<span>${escapeHtml(deadlineText(item.deadline))}</span></span>`;

    const claimedPill = item.claimed ? '<span class="claimed-pill">${ICONS.check}<span>已领取</span></span>' : '';
    const pin = item.pinned ? '<span class="pin-badge">置顶</span>' : '';

    return `
      <article class="card${expiredCls}" data-id="${item.id}">
        <div class="card-head">
          ${iconHTML(item)}
          <div class="card-body">
            <h3 class="card-title">${pin}${escapeHtml(item.title)} ${claimedPill}</h3>
            <div class="meta-row">
              ${tag}
              <span class="reward"><small>预估</small> ${escapeHtml(item.reward)}</span>
              ${ddl}
            </div>
          </div>
        </div>
        <div class="card-foot">
          <a class="btn-ghost" href="/detail?id=${encodeURIComponent(item.id)}">
            ${item.expired ? '查看详情' : '查看教程'}
            <span class="arrow">→</span>
          </a>
        </div>
      </article>`;
  }

  function render(data) {
    const items = data.airdrops || [];
    const s = data.stats || { claimable: 0, maxReward: 0, totalReward: 0 };

    if (!items.length) {
      bannerEl.textContent = '今日暂无空投';
      listEl.innerHTML = `<div class="empty"><span class="emoji">${ICONS.inbox}</span>今天还没有可领的空投<br>晚点再来看看，每天都有更新</div>`;
      return;
    }

    // 合计 = 所有可领条目预估上限相加（$40 + $40 + $25 = $105）
    const total = s.totalReward != null ? s.totalReward : s.maxReward;
    const totalTxt = total > 0 ? `，合计 <b>$${total}</b>` : '';
    bannerEl.innerHTML = `今日 <b>${s.claimable}</b> 个可领${totalTxt}`;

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
