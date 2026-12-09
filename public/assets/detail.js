/* 详情页 */
(function () {
  const { api, iconHTML, escapeHtml, deadlineText, deadlineShort, toast, ICONS, copyText, t, lang } = window.App;

  const id = new URLSearchParams(location.search).get('id');
  const wrapEl = document.getElementById('detail');

  const mask = document.getElementById('claim-mask');
  const chainGrid = document.getElementById('chain-grid');
  const addrInput = document.getElementById('addr-input');
  const addrHint = document.getElementById('addr-hint');
  const errBox = document.getElementById('sheet-err');
  const submitBtn = document.getElementById('sheet-submit');

  let item = null;
  let chains = [];
  let pickedChain = null;

  document.getElementById('back-btn').addEventListener('click', (e) => {
    if (history.length > 1) { e.preventDefault(); history.back(); }
  });

  document.getElementById('share-btn').addEventListener('click', async () => {
    try {
      if (navigator.share) await navigator.share({ title: document.title, url: location.href });
      else { await copyText(location.href); toast(t('common.linkCopied')); }
    } catch (e) { /* 取消 */ }
  });

  // ---------------------------------------------------------------- 领取弹层
  function openSheet() {
    errBox.classList.remove('show');
    mask.classList.add('open');
    if (!chains.length) loadChains();
  }
  function closeSheet() { mask.classList.remove('open'); }

  document.getElementById('sheet-close').addEventListener('click', closeSheet);
  mask.addEventListener('click', (e) => { if (e.target === mask) closeSheet(); });

  document.getElementById('addr-paste').addEventListener('click', async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t) { addrInput.value = t.trim(); validate(); }
      else toast(t('common.clipEmpty'));
    } catch (e) { toast(t('common.clipFail')); }
  });

  async function loadChains() {
    try {
      const r = await api('/api/chains');
      chains = r.chains;
      renderChains();
    } catch (e) {
      chainGrid.innerHTML = '<div class="sheet-err show">' + t('common.netFail') + '</div>';
    }
  }

  function renderChains() {
    chainGrid.innerHTML = chains.map((c) => `
      <button class="chain-item ${pickedChain === c.key ? 'on' : ''}" data-chain="${c.key}">
        <span class="cn">${escapeHtml(c.label)}</span>
      </button>`).join('');

    chainGrid.querySelectorAll('[data-chain]').forEach((b) => {
      b.addEventListener('click', () => {
        pickedChain = b.dataset.chain;
        renderChains();
        validate();
        addrInput.focus();
      });
    });
  }

  function currentHint() {
    const c = chains.find((x) => x.key === pickedChain);
    return c ? c.hint : t('sheet.pickFirst');
  }

  // 前端先做一遍格式校验，规则和服务端一致
  const RES = {
    TRC20: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
    ERC20: /^0x[a-fA-F0-9]{40}$/,
    BEP20: /^0x[a-fA-F0-9]{40}$/,
    SPL: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/,
    Arbitrum: /^0x[a-fA-F0-9]{40}$/,
    TON: /^((EQ|UQ|kQ|0Q)[A-Za-z0-9_-]{46}|-?\d+:[0-9a-fA-F]{64})$/,
    BTC: /^(bc1[a-z0-9]{20,60}|[13][1-9A-HJ-NP-Za-km-z]{24,34})$/,
  };

  function validate() {
    const v = addrInput.value.trim();
    if (!pickedChain) {
      addrHint.textContent = t('sheet.pickFirst');
      addrHint.className = 'sheet-hint';
      return false;
    }
    if (!v) {
      addrHint.textContent = currentHint();
      addrHint.className = 'sheet-hint';
      return false;
    }
    if (!RES[pickedChain] || !RES[pickedChain].test(v)) {
      addrHint.textContent = t('sheet.bad', { hint: currentHint() });
      addrHint.className = 'sheet-hint bad';
      return false;
    }
    addrHint.textContent = t('sheet.ok');
    addrHint.className = 'sheet-hint ok';
    return true;
  }

  addrInput.addEventListener('input', validate);

  submitBtn.addEventListener('click', async () => {
    errBox.classList.remove('show');
    if (!pickedChain) { errBox.textContent = t('sheet.needNet'); errBox.classList.add('show'); return; }
    const address = addrInput.value.trim();
    if (!address) { errBox.textContent = t('sheet.needAddr'); errBox.classList.add('show'); return; }
    if (!validate()) { errBox.textContent = '地址格式不对，' + currentHint(); errBox.classList.add('show'); return; }

    submitBtn.disabled = true;
    submitBtn.textContent = t('sheet.submitting');
    try {
      const r = await api('/api/claim-request', {
        method: 'POST',
        body: JSON.stringify({ airdropId: item.id, chain: pickedChain, address }),
      });
      closeSheet();
      toast(r.duplicate ? t('sheet.duplicated') : t('sheet.submitted'));
      item.myRequest = r.request;
      item.claimed = true;
      render(item);
    } catch (e) {
      errBox.textContent = e.message;
      errBox.classList.add('show');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = t('sheet.confirm');
    }
  });

  // ---------------------------------------------------------------- 渲染
  function requestCard(req) {
    const map = {
      pending: { text: t('detail.pending'), cls: 'pending' },
      paid: { text: t('detail.paid'), cls: 'paid' },
      rejected: { text: t('detail.rejected'), cls: 'rejected' },
    };
    const s = map[req.status] || map.pending;
    return `
      <div class="req-card ${s.cls}">
        <div class="req-head">
          <span class="req-icon">${req.status === 'paid' ? ICONS.check : req.status === 'rejected' ? ICONS.alert : ICONS.hourglass}</span>
          <span class="req-title">${escapeHtml(s.text)}</span>
        </div>
        <div class="req-row"><span>${t('detail.net')}</span><b>${escapeHtml(req.chainLabel || req.chain)}</b></div>
        <div class="req-row"><span>${t('detail.addr')}</span><b class="mono">${escapeHtml(req.address)}</b></div>
        <div class="req-row"><span>${t('detail.time')}</span><b>${escapeHtml((req.createdAt || '').slice(0, 16).replace('T', ' '))}</b></div>
        ${req.note ? `<div class="req-note">${escapeHtml(req.note)}</div>` : ''}
      </div>`;
  }

  function introText(it) {
    return (lang() === 'en' && it.introEn) ? it.introEn : it.intro;
  }

  function render(it) {
    document.title = it.title;

    const hasReq = !!it.myRequest;
    const ddlTxt = deadlineText(it.deadline);
    const ddlCls = it.expired ? 'red' : (ddlTxt.indexOf('今晚') >= 0 ? 'red' : '');

    wrapEl.innerHTML = `
      <div class="project-card">
        ${iconHTML(it)}
        <div style="min-width:0;flex:1">
          <h2>${escapeHtml(lang() === 'en' && it.titleEn ? it.titleEn : it.title)}</h2>
          <div class="reward-line"><small>${t('tag.est')}</small> ${escapeHtml(it.reward)}</div>
        </div>
      </div>

      ${introText(it) ? `<p class="intro">${escapeHtml(introText(it))}</p>` : ''}

      <div class="facts">
        <div class="fact">
          <div class="k">${t('detail.reward')}</div>
          <div class="v green">${escapeHtml(it.reward)}</div>
        </div>
        <div class="fact">
          <div class="k">${t('detail.deadline')}</div>
          <div class="v ${ddlCls}">${escapeHtml(deadlineShort(it.deadline))}</div>
        </div>
        <div class="fact">
          <div class="k">${t('detail.networkFee')}</div>
          <div class="v">${escapeHtml(lang() === 'en' && it.costEn ? it.costEn : (it.cost || '0 Gas'))}</div>
        </div>
      </div>

      ${hasReq ? requestCard(it.myRequest) : `
      <div class="howto">
        <div class="howto-title">${t('detail.howto')}</div>
        <div class="howto-row"><i>1</i><span>${t('detail.howto1')}</span></div>
        <div class="howto-row"><i>2</i><span>${t('detail.howto2')}</span></div>
        <div class="howto-row"><i>3</i><span>${t('detail.howto3')}</span></div>
      </div>`}

      <div class="actions">
        ${it.expired
          ? `<button class="btn btn-expired" disabled>${t('detail.expired')}</button>`
          : hasReq
            ? `<button class="btn btn-done" id="claim-btn">${ICONS.check}<span>${t('detail.submitted')}</span></button>`
            : `<button class="btn btn-primary" id="claim-btn"><span>${t('detail.claim')}</span>${ICONS.arrow}</button>`}
      </div>
    `;

    const btn = document.getElementById('claim-btn');
    if (btn && !it.expired) {
      btn.addEventListener('click', () => {
        if (hasReq) { toast(t('sheet.pendingToast')); return; }
        openSheet();
      });
    }
  }

  if (!id) {
    wrapEl.innerHTML = '<div class="empty"><span class="emoji">${ICONS.inbox}</span>缺少空投 ID</div>';
  } else {
    api('/api/airdrops/' + encodeURIComponent(id))
      .then((it) => {
        item = it;
        render(it);
        // ?open=1 直接打开领取弹层（调试 / 截图用）
        if (new URLSearchParams(location.search).get('open') === '1' && !it.myRequest && !it.expired) {
          setTimeout(openSheet, 350);
        }
      })
      .catch((e) => {
        wrapEl.innerHTML = `<div class="empty"><span class="emoji">${ICONS.alert}</span>${escapeHtml(e.message === '请求失败 404' ? '这条空投不存在或已下架' : e.message)}</div>`;
      });
  }
})();
