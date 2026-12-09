/* 已领取页 */
(function () {
  const { api, iconHTML, escapeHtml, deadlineText, toast, ICONS, t, lang } = window.App;

  const listEl = document.getElementById('list');
  const countEl = document.getElementById('month-count');
  const hintEl = document.getElementById('month-hint');

  function fmtTime(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const p = (n) => String(n).padStart(2, '0');
    const base = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
    return t('claimed.time', { t: base });
  }

  function render(data) {
    // 首页已过滤掉已领取的条目，这里用后端单独给的 claimedItems
    const items = data.claimedItems || (data.airdrops || []).filter((a) => a.claimed);
    const claimedMap = new Map((data.claimed || []).map((c) => [c.airdropId, c.claimedAt]));

    // 本月统计
    const now = new Date();
    let monthCount = 0;
    (data.claimed || []).forEach((c) => {
      const d = new Date(c.claimedAt);
      if (!isNaN(d.getTime()) && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) monthCount++;
    });
    countEl.textContent = monthCount;
    hintEl.textContent = monthCount === 0
      ? t('claimed.none')
      : t('claimed.some', { n: monthCount, total: items.length });

    if (!items.length) {
      listEl.innerHTML = `<div class="empty"><span class="emoji">${ICONS.inbox}</span>${t('claimed.empty')}<br><a href="/" style="color:var(--blue);font-weight:700">${t('claimed.go')}</a></div>`;
      return;
    }

    // 按领取时间倒序
    items.sort((a, b) => String(claimedMap.get(b.id) || '').localeCompare(String(claimedMap.get(a.id) || '')));

    listEl.innerHTML = items.map((item) => `
      <article class="card claimed-item" data-id="${item.id}">
        <div class="card-head">
          ${iconHTML(item)}
          <div class="card-body">
            <h3 class="card-title">${escapeHtml(lang() === 'en' && item.titleEn ? item.titleEn : item.title)} <span class="claimed-pill">${ICONS.check}<span>已领</span></span></h3>
            <div class="meta-row">
              <span class="reward"><small>${t('tag.est')}</small> ${escapeHtml(item.reward)}</span>
              <span class="deadline">${item.expired ? t('deadline.done') : escapeHtml(deadlineText(item.deadline))}</span>
            </div>
          </div>
        </div>
        <div class="claimed-time">${escapeHtml(fmtTime(claimedMap.get(item.id) || item.updatedAt))}
        </div>
      </article>`).join('');

    listEl.querySelectorAll('.card').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        location.href = '/detail?id=' + encodeURIComponent(el.dataset.id);
      });
    });

  }

  function load() {
    api('/api/bootstrap')
      .then(render)
      .catch((e) => {
        listEl.innerHTML = `<div class="empty"><span class="emoji">${ICONS.alert}</span>${t('common.fail')}: ${escapeHtml(e.message)}</div>`;
      });
  }

  load();
  window.addEventListener('focus', load);
})();
