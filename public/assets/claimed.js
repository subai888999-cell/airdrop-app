/* 已领取页 */
(function () {
  const { api, iconHTML, escapeHtml, deadlineText, toast } = window.App;

  const listEl = document.getElementById('list');
  const countEl = document.getElementById('month-count');
  const hintEl = document.getElementById('month-hint');

  function fmtTime(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())} 领取`;
  }

  function render(data) {
    const items = (data.airdrops || []).filter((a) => a.claimed);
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
      ? '这个月还没有记录，去今日空投看看吧'
      : `本月共记录 ${monthCount} 条，累计 ${(data.claimed || []).length} 条`;

    if (!items.length) {
      listEl.innerHTML = `<div class="empty"><span class="emoji">🗂</span>还没有领取记录<br><a href="/" style="color:var(--blue);font-weight:700">去今日空投 →</a></div>`;
      return;
    }

    // 按领取时间倒序
    items.sort((a, b) => String(claimedMap.get(b.id) || '').localeCompare(String(claimedMap.get(a.id) || '')));

    listEl.innerHTML = items.map((item) => `
      <article class="card claimed-item" data-id="${item.id}">
        <div class="card-head">
          ${iconHTML(item)}
          <div class="card-body">
            <h3 class="card-title">${escapeHtml(item.title)} <span class="claimed-pill">✓ 已领</span></h3>
            <div class="meta-row">
              <span class="reward"><small>预估</small> ${escapeHtml(item.reward)}</span>
              <span class="deadline">${item.expired ? '已结束' : escapeHtml(deadlineText(item.deadline))}</span>
            </div>
          </div>
        </div>
        <div class="claimed-time">${escapeHtml(fmtTime(claimedMap.get(item.id) || item.updatedAt))}
          <button class="mini-btn" data-undo="${item.id}" style="float:right;padding:3px 9px;font-size:11.5px">撤销</button>
        </div>
      </article>`).join('');

    listEl.querySelectorAll('.card').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        location.href = '/detail?id=' + encodeURIComponent(el.dataset.id);
      });
    });

    listEl.querySelectorAll('[data-undo]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = btn.dataset.undo;
        btn.disabled = true;
        try {
          await api('/api/claimed/' + encodeURIComponent(id), { method: 'DELETE' });
          toast('已撤销');
          load();
        } catch (err) {
          btn.disabled = false;
          toast('撤销失败：' + err.message);
        }
      });
    });
  }

  function load() {
    api('/api/bootstrap')
      .then(render)
      .catch((e) => {
        listEl.innerHTML = `<div class="empty"><span class="emoji">⚠️</span>加载失败：${escapeHtml(e.message)}</div>`;
      });
  }

  load();
  window.addEventListener('focus', load);
})();
