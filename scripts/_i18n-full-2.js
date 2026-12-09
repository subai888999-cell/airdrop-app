const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

function patch(file, pairs, needT = true) {
  let s = fs.readFileSync(file, 'utf8');
  let n = 0;
  for (const [a, b] of pairs) {
    if (s.includes(a)) { s = s.split(a).join(b); n++; }
    else console.log('    未匹配: ' + a.slice(0, 55).replace(/\n/g, ' '));
  }
  // 确保解构里有 t
  if (needT && !s.includes(', t }') && !s.includes(' t,') && s.includes('= window.App;')) {
    s = s.replace(/(const \{[^}]*?)(\s*\}= window\.App;)/, '$1, t$2');
  }
  fs.writeFileSync(file, s, 'utf8');
  log(n > 0, file + ' -> ' + n + '/' + pairs.length);
}

// ═══════════════ my.js
patch('public/assets/my.js', [
  // 弹层标题 / 副标题 / 按钮
  ["modalTitle.textContent = m === 'register' ? '注册' : '登录';",
   "modalTitle.textContent = m === 'register' ? t('my.register') : t('my.login');"],
  ["? '用户名 4-20 位，字母 + 数字；密码至少 8 位'\n      : '用你的用户名和密码登录';",
   "? t('auth.usernameHint')\n      : t('auth.loginHint');"],
  ["modalSubmit.textContent = m === 'register' ? '注册' : '登录';",
   "modalSubmit.textContent = m === 'register' ? t('my.register') : t('my.login');"],
  ["modalSubmit.textContent = '请稍候…';", "modalSubmit.textContent = t('auth.busy');"],
  ["toast(mode === 'register' ? '注册成功' : '登录成功');",
   "toast(mode === 'register' ? t('auth.registerOk') : t('auth.loginOk'));"],
  ["modalSubmit.textContent = mode === 'register' ? '注册' : '登录';",
   "modalSubmit.textContent = mode === 'register' ? t('my.register') : t('my.login');"],

  // 未登录卡片
  ['<h2>还没有账号</h2>', '<h2>${t(\'my.noAccount\')}</h2>'],
  ['<p>注册后可以分享链接，提前收到空投信息</p>', '<p>${t(\'my.hint\')}</p>'],
  ['id="go-register">注册</button>', 'id="go-register">${t(\'my.register\')}</button>'],
  ['id="go-login">登录</button>', 'id="go-login">${t(\'my.login\')}</button>'],

  // 推送说明
  ['<b>关于推送</b><br>', ''],
  ['注册并分享一次后，每天 <b>08:00</b> 收到「明日空投预告」；<br>没分享的注册用户，每天 <b>09:00</b> 收到「今日空投」。', ''],

  // 已登录
  ['注册于 ${escapeHtml((u.createdAt || \'\').slice(0, 10))}', '${t(\'my.regAt\', { t: escapeHtml((u.createdAt || \'\').slice(0, 10)) })}'],
  ['${u.pushEarly ? \'提前推送已开通\' : \'未开通提前推送\'}', '${u.pushEarly ? t(\'my.pushOn\') : t(\'my.pushOff\')}'],
  ['<span class="my-row-text">我的已领取</span>', '<span class="my-row-text">${t(\'my.claimed\')}</span>'],
  ['<span class="my-row-value" id="claimed-count">${state.claimedCount} 条</span>',
   '<span class="my-row-value" id="claimed-count">${state.claimedCount}${t(\'my.countUnit\')}</span>'],
  ['<span>我的专属分享链接</span>', '<span>${t(\'my.shareTitle\')}</span>'],
  ['${u.shared ? \'<span class="share-tag">已分享 · 8:00 推送</span>\' : \'<span class="share-tag off">分享后 8:00 推送</span>\'}',
   '${u.shared ? `<span class="share-tag">${t(\'my.shareOn\')}</span>` : `<span class="share-tag off">${t(\'my.shareOff\')}</span>`}'],
  ['id="copy-share">一键复制</button>', 'id="copy-share">${t(\'my.copy\')}</button>'],
  ["            ? `你已开通提前 1 小时推送，每天 08:00 收到明日空投预告。`\n            : `把这条链接分享出去，就能开通「提前 1 小时」权限，每天 08:00 收到明日预告。`}",
   "            ? t('my.shareHintOn')\n            : t('my.shareHintOff')}"],
  ['id="do-share" style="margin-top:10px">分享并开通提前推送</button>',
   'id="do-share" style="margin-top:10px">${t(\'my.shareDo\')}</button>'],
  ['<b>当前推送设置</b><br>', '<b>${t(\'my.pushSetting\')}</b><br>'],
  ["        每天 <b>${u.pushEarly ? '08:00（明日预告）' : '09:00（今日空投）'}</b>",
   "        ${t('my.pushDaily', { t: u.pushEarly ? '08:00 (' + t('my.pushTomorrow') + ')' : '09:00 (' + t('my.pushToday') + ')' })}</b>"],
  ["        · 下次推送 ${escapeHtml(fmtNext(state.push && state.push.nextPushAt))}",
   "        · ${t('my.nextPush', { t: escapeHtml(fmtNext(state.push && state.push.nextPushAt)) })}"],
  ['id="do-logout">退出登录</button>', 'id="do-logout">${t(\'my.logout\')}</button>'],
  ['id="copy-link">一键复制</button>', 'id="copy-link">${t(\'my.copy\')}</button>'],
  ['<span class="link-text">链接暂未设置</span>', '<span class="link-text">${t(\'my.noLink\')}</span>'],
  ["toast(ok ? '链接已复制' : '复制失败，请手动选中');", "toast(ok ? t('common.linkCopied') : t('common.copyFailed'));"],
  ["toast(ok ? '分享链接已复制' : '复制失败');", "toast(ok ? t('common.linkCopied') : t('common.copyFailed'));"],
  ["toast('已退出');", "toast(t('my.loggedOut'));"],
  ["toast('已开通提前 1 小时推送');", "toast(t('my.shareOnToast'));"],
  ["toast('复制失败，请手动选中')", "toast(t('common.copyFailed'))"],
]);

// ═══════════════ detail.js
patch('public/assets/detail.js', [
  ["else { await copyText(location.href); toast('链接已复制'); }", "else { await copyText(location.href); toast(t('common.linkCopied')); }"],
  ["else toast('剪贴板是空的');", "else toast(t('common.clipEmpty'));"],
  ["catch (e) { toast('无法读取剪贴板，请手动粘贴'); }", "catch (e) { toast(t('common.clipFail')); }"],
  ["chainGrid.innerHTML = '<div class=\"sheet-err show\">网络列表加载失败</div>';",
   "chainGrid.innerHTML = '<div class=\"sheet-err show\">' + t('common.netFail') + '</div>';"],
  ["return c ? c.hint : '先选一个网络';", "return c ? c.hint : t('sheet.pickFirst');"],
  ["addrHint.textContent = '先选一个网络';", "addrHint.textContent = t('sheet.pickFirst');"],
  ["addrHint.textContent = '格式不对，' + currentHint();", "addrHint.textContent = t('sheet.bad', { hint: currentHint() });"],
  ["addrHint.textContent = '地址格式正确';", "addrHint.textContent = t('sheet.ok');"],
  ["if (!pickedChain) { errBox.textContent = '请先选择收款网络'; errBox.classList.add('show'); return; }",
   "if (!pickedChain) { errBox.textContent = t('sheet.needNet'); errBox.classList.add('show'); return; }"],
  ["if (!address) { errBox.textContent = '请填写钱包地址'; errBox.classList.add('show'); return; }",
   "if (!address) { errBox.textContent = t('sheet.needAddr'); errBox.classList.add('show'); return; }"],
  ["submitBtn.textContent = '提交中…';", "submitBtn.textContent = t('sheet.submitting');"],
  ["submitBtn.textContent = '确认领取';", "submitBtn.textContent = t('sheet.confirm');"],
  ["toast(r.duplicate ? '这条已经提交过了' : '提交成功，24 小时内到账');",
   "toast(r.duplicate ? t('sheet.duplicated') : t('sheet.submitted'));"],
  ["if (hasReq) { toast('已提交，等待到账'); return; }", "if (hasReq) { toast(t('sheet.pendingToast')); return; }"],
  // 状态卡
  ["      pending: { text: '处理中 · 预计 24 小时内到账', cls: 'pending' },\n      paid: { text: '已到账', cls: 'paid' },\n      rejected: { text: '已驳回 · 联系客服', cls: 'rejected' },",
   "      pending: { text: t('detail.pending'), cls: 'pending' },\n      paid: { text: t('detail.paid'), cls: 'paid' },\n      rejected: { text: t('detail.rejected'), cls: 'rejected' },"],
  ['<div class="req-row"><span>收款网络</span>', '<div class="req-row"><span>${t(\'detail.net\')}</span>'],
  ['<div class="req-row"><span>收款地址</span>', '<div class="req-row"><span>${t(\'detail.addr\')}</span>'],
  ['<div class="req-row"><span>提交时间</span>', '<div class="req-row"><span>${t(\'detail.time\')}</span>'],
  // 说明卡
  ['<div class="howto-title">领取说明</div>', '<div class="howto-title">${t(\'detail.howto\')}</div>'],
  ['<span>选择收款网络，填写对应的钱包地址</span>', '<span>${t(\'detail.howto1\')}</span>'],
  ['<span>提交后由项目方统一发放，预计 <b>24 小时内到账</b></span>', '<span>${t(\'detail.howto2\')}</span>'],
  ['<span>网络和地址必须匹配，填错无法退回</span>', '<span>${t(\'detail.howto3\')}</span>'],
  // 三宫格
  ['<div class="k">预估奖励</div>', '<div class="k">${t(\'detail.reward\')}</div>'],
  ['<div class="k">截止时间</div>', '<div class="k">${t(\'detail.deadline\')}</div>'],
  ['<div class="k">成本</div>', '<div class="k">${t(\'detail.networkFee\')}</div>'],
  // 按钮
  ['<span>立即领取</span>', '<span>${t(\'detail.claim\')}</span>'],
  ['<span>已提交领取</span>', '<span>${t(\'detail.submitted\')}</span>'],
  ['`<button class="btn btn-expired" disabled>已过截止时间</button>`', '`<button class="btn btn-expired" disabled>${t(\'detail.expired\')}</button>`'],
  // 项目卡
  ['<small>预估奖励</small>', '<small>${t(\'tag.est\')}</small>'],
]);

console.log('done');
