/* 详情页 */
(function () {
  const { api, iconHTML, escapeHtml, deadlineText, deadlineFull, deadlineShort, toast, tagClass } = window.App;

  const id = new URLSearchParams(location.search).get('id');
  const wrapEl = document.getElementById('detail');

  document.getElementById('back-btn').addEventListener('click', (e) => {
    if (history.length > 1) { e.preventDefault(); history.back(); }
  });

  document.getElementById('share-btn').addEventListener('click', async () => {
    const url = location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast('链接已复制');
      }
    } catch (e) { /* 用户取消 */ }
  });

  // 根据步骤文字自动配图，做到「图文」教程
  const STEP_ICONS = [
    [/链接|官网|打开|网址|访问|link|url/i, '🔗'],
    [/钱包|连接|授权|connect|wallet|metamask/i, '👛'],
    [/领取|claim|确认|提交|登记|mint/i, '✅'],
    [/交易|兑换|转账|跨链|swap|bridge/i, '🔄'],
    [/关注|转发|推特|twitter|discord|telegram|tg|社群/i, '📣'],
    [/验证|认证|kyc|verify|资格/i, '🔍'],
    [/下载|安装|注册|download/i, '📥'],
  ];

  function stepIcon(text) {
    for (const [re, ico] of STEP_ICONS) if (re.test(text)) return ico;
    return '👉';
  }

  function stepHTML(text, i) {
    const parts = String(text).split('|');
    const title = (parts[0] || '').trim();
    const desc = (parts[1] || '').trim();
    return `
      <div class="step">
        <div class="num">${i + 1}</div>
        <div class="step-body">
          <div class="step-title">${escapeHtml(title)}</div>
          ${desc ? `<div class="step-desc">${escapeHtml(desc)}</div>` : ''}
        </div>
        <div class="step-ico" aria-hidden="true">${stepIcon(title)}</div>
      </div>`;
  }

  function render(item) {
    document.title = item.title;

    const expiredTag = item.expired ? '<span class="tag tag-expired">已过期</span>' : '';
    const ddlTxt = deadlineText(item.deadline);
    const ddlCls = item.expired ? 'red' : (ddlTxt.indexOf('今晚') >= 0 ? 'red' : '');

    wrapEl.innerHTML = `
      <div class="project-card">
        ${iconHTML(item)}
        <div style="min-width:0;flex:1">
          <h2>${escapeHtml(item.title)}</h2>
          <div class="reward-line"><small>预估奖励</small> ${escapeHtml(item.reward)}</div>
        </div>
      </div>

      ${item.intro ? `<p class="intro">${escapeHtml(item.intro)}</p>` : ''}

      <div class="facts">
        <div class="fact">
          <div class="k">预估奖励</div>
          <div class="v green">${escapeHtml(item.reward)}</div>
        </div>
        <div class="fact">
          <div class="k">截止时间</div>
          <div class="v ${ddlCls}">${escapeHtml(deadlineShort(item.deadline))}</div>
        </div>
        <div class="fact">
          <div class="k">成本</div>
          <div class="v">${escapeHtml(item.cost || '以官方为准')}</div>
        </div>
      </div>

      <div class="section-title">领取步骤 ${expiredTag}</div>
      <div class="steps">
        ${(item.steps && item.steps.length) ? item.steps.map(stepHTML).join('') : '<div class="step"><div class="num">1</div><div class="step-body"><div class="step-title">暂无步骤，请以官方页面说明为准</div></div></div>'}
      </div>

      <div class="actions">
        <a class="btn btn-primary" id="go-btn" href="${escapeHtml(item.link || '#')}" target="_blank" rel="noopener noreferrer">
          去官方页面领取 <span>↗</span>
        </a>
        <button class="btn ${item.claimed ? 'btn-done' : 'btn-secondary'}" id="claim-btn">
          ${item.claimed ? '✓ 我已领取' : '☑︎ 我已领取'}
        </button>
      </div>
    `;

    const goBtn = document.getElementById('go-btn');
    goBtn.addEventListener('click', () => {
      if (item.expired) toast('该空投已结束，仍可查看官方页面');
    });

    const claimBtn = document.getElementById('claim-btn');
    if (item.claimed) {
      claimBtn.addEventListener('click', () => toast('这条已在「已领取」列表'));
    } else {
      claimBtn.addEventListener('click', async () => {
        claimBtn.disabled = true;
        try {
          await api('/api/claimed', { method: 'POST', body: JSON.stringify({ id: item.id }) });
          claimBtn.className = 'btn btn-done';
          claimBtn.textContent = '✓ 我已领取';
          toast('已记录到「已领取」');
          setTimeout(() => { location.href = '/claimed'; }, 700);
        } catch (e) {
          claimBtn.disabled = false;
          toast('保存失败：' + e.message);
        }
      });
    }
  }

  if (!id) {
    wrapEl.innerHTML = '<div class="empty"><span class="emoji">🤔</span>缺少空投 ID</div>';
  } else {
    api('/api/airdrops/' + encodeURIComponent(id))
      .then(render)
      .catch((e) => {
        wrapEl.innerHTML = `<div class="empty"><span class="emoji">⚠️</span>${escapeHtml(e.message === '请求失败 404' ? '这条空投不存在或已下架' : e.message)}</div>`;
      });
  }
})();
