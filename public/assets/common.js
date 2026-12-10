/* 公共工具：请求 / 格式化 / 图标 / 登录态 / 首次上报 / 底部导航 */
(function (global) {
  const GRADS = [
    ['#5b7cff', '#2f5bea'], ['#7b5bff', '#5b2fea'],
    ['#12c4a0', '#0a9c7d'], ['#ff9a3d', '#f0431e'],
    ['#ff6b9d', '#e6346f'], ['#4bb8ff', '#1f7bd6'],
    ['#a35bff', '#7a2fea'], ['#ffb62e', '#e08a00'],
  ];

// ---------------------------------------------------------------- 图标（线性风格，currentColor）
  const SVG = (d, extra) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
    + 'stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '>' + d + '</svg>';

  const ICONS = {
    gift: SVG('<path d="M20 12v9H4v-9"/><rect x="2" y="7" width="20" height="5" rx="1.2"/>'
      + '<path d="M12 22V7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/>'
      + '<path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>'),
    check: SVG('<path d="M22 11.1V12a10 10 0 1 1-5.9-9.1"/><path d="M22 4L12 14l-3-3"/>'),
    user: SVG('<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'),
    clock: SVG('<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 1.8"/>'),
    right: SVG('<path d="M9 6l6 6-6 6"/>'),
    left: SVG('<path d="M15 6l-6 6 6 6"/>'),
    arrow: SVG('<path d="M5 12h13M13 6l6 6-6 6"/>'),
    share: SVG('<path d="M4 12.5V20a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.5"/>'
      + '<path d="M16 6.5L12 2.5l-4 4"/><path d="M12 2.5v13"/>'),
    close: SVG('<path d="M18 6L6 18M6 6l12 12"/>'),
    alert: SVG('<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>'
      + '<path d="M12 9v4M12 17h.01"/>'),
    inbox: SVG('<path d="M22 12h-6l-2 3h-4l-2-3H2"/>'
      + '<path d="M5.4 5.1L2 12v5a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5l-3.4-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.8 1.1z"/>'),
    settings: SVG('<circle cx="12" cy="12" r="3"/>'
      + '<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33'
      + ' 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06'
      + 'a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09'
      + 'A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6'
      + 'a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06'
      + 'a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09'
      + 'a1.65 1.65 0 0 0-1.51 1z"/>'),
    news: SVG('<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/>'),
    sun: SVG('<circle cx="12" cy="12" r="4"/>'
      + '<path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    moon: SVG('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
    hourglass: SVG('<path d="M6 2h12M6 22h12"/><path d="M6 2c0 5 6 6 6 10 0-4 6-5 6-10"/>'
      + '<path d="M6 22c0-5 6-6 6-10 0 4 6 5 6 10"/>'),
    copy: SVG('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
    logout: SVG('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>'),
  };

// ---------------------------------------------------------------- 多语言
  const LANG_KEY = 'airdrop_lang';

  const DICT = {
    zh: {
      'nav.home': '首页',
      'nav.news': '资讯',
      'nav.claimed': '已领取',
      'nav.my': '我的',

      'home.title': '今日空投',
      'home.banner': '今日 {n} 个可领，合计 ${v}',
      'home.bannerShort': '今日 {n} 个可领',
      'home.empty': '今天还没有可领的空投',
      'home.emptySub': '晚点再来看看，每天都有更新',
      'home.noData': '今日暂无空投',
      'card.view': '查看教程',
      'card.detail': '查看详情',
      'tag.expired': '已过期',
      'tag.claimed': '已领取',
      'tag.pin': '置顶',
      'tag.instant': '可直接领',
      'tag.task': '3分钟任务',
      'tag.est': '预估',
      'deadline.done': '已结束',
      'deadline.tonight': '截止今晚 {t}',
      'deadline.days': '剩余 {n} 天',
      'deadline.date': '{m}月{d}日截止',
      'deadline.long': '长期有效',

      'news.title': '资讯',
      'news.banner': '已更新 {n} 条 · {s} 个来源',
      'news.updated': '更新于 {t}',
      'news.read': '阅读原文',
      'news.loading': '加载中…',
      'news.empty': '暂时没有抓到资讯',
      'news.pullHint': '下拉刷新试试',
      'news.fail': '加载失败',
      'news.justNow': '刚刚',
      'news.minsAgo': '{n} 分钟前',
      'news.hoursAgo': '{n} 小时前',
      'news.yesterday': '昨天',
      'news.daysAgo': '{n} 天前',

      'claimed.title': '已领取',
      'claimed.sub': '你点过「立即领取」的空投都在这儿',
      'claimed.month': '本月已领',
      'claimed.unit': '个',
      'claimed.none': '这个月还没有记录，去今日空投看看吧',
      'claimed.some': '本月共记录 {n} 条，累计 {total} 条',
      'claimed.empty': '还没有领取记录',
      'claimed.go': '去今日空投',
      'claimed.time': '{t} 领取',

      'my.title': '我的',
      'my.noAccount': '还没有账号',
      'my.hint': '注册后可以分享链接，提前收到空投信息',
      'my.register': '注册',
      'my.login': '登录',
      'my.logout': '退出登录',
      'my.claimed': '我的已领取',
      'my.claimedUnit': '条',
      'my.shareTitle': '我的专属分享链接',
      'my.shareOn': '已分享 · 8:00 推送',
      'my.shareOff': '分享后 8:00 推送',
      'my.copy': '一键复制',
      'my.copied': '已复制',
      'my.shareDo': '分享并开通提前推送',
      'my.shareHintOn': '你已开通提前 1 小时推送，每天 08:00 收到明日空投预告。',
      'my.shareHintOff': '把这条链接分享出去，就能开通「提前 1 小时」权限，每天 08:00 收到明日预告。',
      'my.pushOn': '提前推送已开通',
      'my.pushOff': '未开通提前推送',
      'my.regAt': '注册于 {t}',
      'my.pushSetting': '当前推送设置',
      'my.pushDaily': '每天 {t}',
      'my.pushTomorrow': '明日预告',
      'my.pushToday': '今日空投',
      'my.nextPush': '下次推送 {t}',
      'my.lang': '语言 / Language',

      'sheet.title': '领取空投',
      'sheet.network': '选择收款网络',
      'sheet.address': '填写收款地址',
      'sheet.placeholder': '粘贴或输入你的钱包地址',
      'sheet.paste': '粘贴',
      'sheet.confirm': '确认领取',
      'sheet.submitting': '提交中…',
      'sheet.note': '提交后预计 24 小时内到账，可在「已领取」查看进度',
      'sheet.pickFirst': '先选一个网络',
      'sheet.ok': '地址格式正确',
      'sheet.bad': '格式不对，{hint}',
      'sheet.needNet': '请先选择收款网络',
      'sheet.needAddr': '请填写钱包地址',

      'detail.title': '空投详情',
      'detail.howto': '领取说明',
      'detail.howto1': '选择收款网络，填写对应的钱包地址',
      'detail.howto2': '提交后由项目方统一发放，预计 24 小时内到账',
      'detail.howto3': '网络和地址必须匹配，填错无法退回',
      'detail.claim': '立即领取',
      'detail.submitted': '已提交领取',
      'detail.expired': '已过截止时间',
      'detail.pending': '处理中 · 预计 24 小时内到账',
      'detail.paid': '已到账',
      'detail.rejected': '已驳回 · 联系客服',
      'detail.networkFee': '成本',
      'detail.deadline': '截止时间',
      'detail.reward': '预估奖励',
      'detail.net': '收款网络',
      'detail.addr': '收款地址',
      'detail.time': '提交时间',

      'common.alert': '安全提示',
      'common.safety': '空投由项目方发放，本 App 仅提供信息，不保管资产，切勿透露助记词。',
      'common.retry': '重试',
      'common.loading': '加载中…',
      'common.fail': '加载失败',
      'common.refresh': '刷新中…',
      'common.linkCopied': '链接已复制',
      'common.copyFailed': '复制失败',
      'common.clipEmpty': '剪贴板是空的',
      'common.clipFail': '无法读取剪贴板，请手动粘贴',
      'common.netFail': '网络列表加载失败',
      'auth.registerOk': '注册成功',
      'auth.loginOk': '登录成功',
      'auth.busy': '请稍候…',
      'auth.usernameHint': '用户名 4-20 位，字母 + 数字；密码至少 8 位',
      'auth.loginHint': '用你的用户名和密码登录',
      'auth.username': '用户名',
      'auth.password': '密码',
      'auth.usernamePh': '字母 + 数字，4-20 位',
      'auth.passwordPh': '至少 8 位，字母 + 数字',
      'auth.needLogin': '请先登录',
      'my.tapToCopy': '一键复制',
      'my.countUnit': '条',
      'my.noLink': '链接暂未设置',
      'my.download': '官方下载链接',
      'my.loggedOut': '已退出',
      'my.shareOnToast': '已开通提前 1 小时推送',
      'sheet.duplicated': '这条已经提交过了',
      'sheet.submitted': '提交成功，24 小时内到账',
      'sheet.pendingToast': '已提交，等待到账',
      'my.pushNote': '关于推送',
      'my.pushNoteBody': '注册并分享一次后，每天 08:00 收到「明日空投预告」；没分享的注册用户，每天 09:00 收到「今日空投」。',
      'claimed.hint': '继续加油，别忘了每天来看看',
      'detail.safetyHtml': '<b>安全提示</b>：空投由项目方发放，本 App 仅提供信息，不保管资产，切勿透露助记词。',
      'sheet.noteHtml': '提交后预计 <b>24 小时内</b> 到账，可在「已领取」查看进度',
    },
    en: {
      'nav.home': 'Home',
      'nav.news': 'News',
      'nav.claimed': 'Claimed',
      'nav.my': 'Me',

      'home.title': 'Today\'s Airdrops',
      'home.banner': '{n} available today, up to ${v}',
      'home.bannerShort': '{n} available today',
      'home.empty': 'No airdrops available today',
      'home.emptySub': 'Check back later, we update daily',
      'home.noData': 'No airdrops today',
      'card.view': 'View guide',
      'card.detail': 'View details',
      'tag.expired': 'Expired',
      'tag.claimed': 'Claimed',
      'tag.pin': 'Pinned',
      'tag.instant': 'Instant',
      'tag.task': '3-min task',
      'tag.est': 'Est.',
      'deadline.done': 'Ended',
      'deadline.tonight': 'Ends tonight {t}',
      'deadline.days': '{n} days left',
      'deadline.date': 'Ends {m}/{d}',
      'deadline.long': 'No deadline',

      'news.title': 'News',
      'news.banner': '{n} stories · {s} sources',
      'news.updated': 'Updated {t}',
      'news.read': 'Read original',
      'news.loading': 'Loading…',
      'news.empty': 'No news yet',
      'news.pullHint': 'Pull down to refresh',
      'news.fail': 'Failed to load',
      'news.justNow': 'just now',
      'news.minsAgo': '{n}m ago',
      'news.hoursAgo': '{n}h ago',
      'news.yesterday': 'yesterday',
      'news.daysAgo': '{n}d ago',

      'claimed.title': 'Claimed',
      'claimed.sub': 'Everything you claimed is here',
      'claimed.month': 'Claimed this month',
      'claimed.unit': '',
      'claimed.none': 'Nothing this month yet, go grab some',
      'claimed.some': '{n} this month, {total} total',
      'claimed.empty': 'No claims yet',
      'claimed.go': 'Browse airdrops',
      'claimed.time': '{t}',

      'my.title': 'Me',
      'my.noAccount': 'Not signed in',
      'my.hint': 'Sign up to share your link and get airdrops earlier',
      'my.register': 'Sign up',
      'my.login': 'Sign in',
      'my.logout': 'Sign out',
      'my.claimed': 'My claims',
      'my.claimedUnit': '',
      'my.shareTitle': 'My share link',
      'my.shareOn': 'Shared · 8:00 push',
      'my.shareOff': 'Share to get 8:00 push',
      'my.copy': 'Copy',
      'my.copied': 'Copied',
      'my.shareDo': 'Share & unlock early push',
      'my.shareHintOn': 'You get tomorrow\'s airdrops at 08:00 every day.',
      'my.shareHintOff': 'Share this link to unlock 1-hour-early push at 08:00.',
      'my.pushOn': 'Early push on',
      'my.pushOff': 'Early push off',
      'my.regAt': 'Joined {t}',
      'my.pushSetting': 'Push schedule',
      'my.pushDaily': 'Daily at {t}',
      'my.pushTomorrow': 'Tomorrow preview',
      'my.pushToday': 'Today\'s airdrops',
      'my.nextPush': 'Next push {t}',
      'my.lang': 'Language / 语言',

      'sheet.title': 'Claim airdrop',
      'sheet.network': 'Select network',
      'sheet.address': 'Wallet address',
      'sheet.placeholder': 'Paste or enter your wallet address',
      'sheet.paste': 'Paste',
      'sheet.confirm': 'Confirm',
      'sheet.submitting': 'Submitting…',
      'sheet.note': 'Arrives within 24 hours. Track it in "Claimed".',
      'sheet.pickFirst': 'Pick a network first',
      'sheet.ok': 'Address looks good',
      'sheet.bad': 'Invalid format, {hint}',
      'sheet.needNet': 'Please select a network',
      'sheet.needAddr': 'Please enter your wallet address',

      'detail.title': 'Airdrop details',
      'detail.howto': 'How to claim',
      'detail.howto1': 'Pick a network and enter the matching wallet address',
      'detail.howto2': 'Submitted, distributed by the project within 24 hours',
      'detail.howto3': 'Network and address must match, wrong address cannot be refunded',
      'detail.claim': 'Claim now',
      'detail.submitted': 'Claim submitted',
      'detail.expired': 'Deadline passed',
      'detail.pending': 'Processing · within 24 hours',
      'detail.paid': 'Received',
      'detail.rejected': 'Rejected · contact support',
      'detail.networkFee': 'Cost',
      'detail.deadline': 'Deadline',
      'detail.reward': 'Est. reward',
      'detail.net': 'Network',
      'detail.addr': 'Address',
      'detail.time': 'Submitted',

      'common.alert': 'Safety',
      'common.safety': 'Airdrops are distributed by the projects. This app only provides information, never holds assets, and never asks for your seed phrase.',
      'common.retry': 'Retry',
      'common.loading': 'Loading…',
      'common.fail': 'Failed',
      'common.refresh': 'Refreshing…',
      'common.linkCopied': 'Link copied',
      'common.copyFailed': 'Copy failed',
      'common.clipEmpty': 'Clipboard is empty',
      'common.clipFail': 'Cannot read clipboard, please paste manually',
      'common.netFail': 'Failed to load networks',
      'auth.registerOk': 'Signed up',
      'auth.loginOk': 'Signed in',
      'auth.busy': 'Please wait…',
      'auth.usernameHint': 'Username 4-20 chars (letters + numbers); password 8+ chars',
      'auth.loginHint': 'Sign in with your username and password',
      'auth.username': 'Username',
      'auth.password': 'Password',
      'auth.usernamePh': 'Letters + numbers, 4-20',
      'auth.passwordPh': 'At least 8 chars, letters + numbers',
      'auth.needLogin': 'Please sign in first',
      'my.tapToCopy': 'Copy',
      'my.countUnit': '',
      'my.noLink': 'No link yet',
      'my.download': 'Download',
      'my.loggedOut': 'Signed out',
      'my.shareOnToast': 'Early push unlocked',
      'sheet.duplicated': 'Already submitted',
      'sheet.submitted': 'Submitted, arrives within 24h',
      'sheet.pendingToast': 'Submitted, awaiting transfer',
      'my.pushNote': 'About push',
      'my.pushNoteBody': 'Share once to get tomorrow\'s airdrops at 08:00. Without sharing, you get today\'s list at 09:00.',
      'claimed.hint': 'Keep going, check back every day',
      'detail.safetyHtml': '<b>Safety</b>: Airdrops are distributed by the projects. This app only provides information, never holds assets, and never asks for your seed phrase.',
      'sheet.noteHtml': 'Arrives within <b>24 hours</b>, track it in "Claimed"',
    },
  };

  function lang() {
    // ?lang=zh|en 可直接指定（分享 / 调试用）
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q === 'zh' || q === 'en') return q;
    } catch (e) { /* ignore */ }
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'zh' || saved === 'en') return saved;
    return (navigator.language || 'zh').toLowerCase().startsWith('zh') ? 'zh' : 'en';
  }

  function setLang(l) {
    localStorage.setItem(LANG_KEY, l);
    applyI18n();
  }

  /** t('key', {n: 3}) */
  function t(key, vars) {
    const table = DICT[lang()] || DICT.zh;
    let str = table[key] || DICT.zh[key] || key;
    if (vars) {
      for (const k of Object.keys(vars)) {
        str = str.split('{' + k + '}').join(String(vars[k]));
      }
    }
    return str;
  }

  /** 把页面上所有 data-i18n 的元素替换成对应语言 */
  function applyI18n() {
    document.documentElement.lang = lang() === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const val = t(key);
      if (el.hasAttribute('data-i18n-attr')) {
        el.setAttribute(el.getAttribute('data-i18n-attr'), val);
      } else {
        el.textContent = val;
      }
    });
    // 含 HTML 标签的文案
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      el.innerHTML = t(el.getAttribute('data-i18n-html'));
    });
    // 语言按钮上的文字
    document.querySelectorAll('[data-lang-label]').forEach((el) => {
      el.textContent = lang() === 'zh' ? 'EN' : '中文';
    });
  }

  // ---------------------------------------------------------------- 主题
  const THEME_KEY = 'airdrop_theme';

  function systemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function currentTheme() {
    return document.documentElement.dataset.theme || systemTheme();
  }

  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#0b0f14' : '#f2f5fb');
    updateThemeButton();
  }

  /** 首次进入：有存过就用存的，没有就跟随系统 */
  function initTheme() {
    // ?theme=light|dark 可直接指定（调试 / 分享用）
    const q = new URLSearchParams(location.search).get('theme');
    if (q === 'light' || q === 'dark') { applyTheme(q); return; }
    const saved = localStorage.getItem(THEME_KEY);
    applyTheme(saved === 'light' || saved === 'dark' ? saved : systemTheme());
  }

  function toggleTheme() {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
    return next;
  }

  function updateThemeButton() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    const t = currentTheme();
    // 深色时显示太阳（点了变浅色），浅色时显示月亮
    btn.innerHTML = t === 'dark' ? ICONS.sun : ICONS.moon;
    btn.setAttribute('aria-label', t === 'dark' ? '切换到浅色模式' : '切换到深色模式');
  }

  // 系统主题变化时，只有用户没手动选过才跟随
  if (window.matchMedia) {
    try {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (!localStorage.getItem(THEME_KEY)) applyTheme(e.matches ? 'dark' : 'light');
      });
    } catch (err) { /* 老浏览器忽略 */ }
  }

  const TOKEN_KEY = 'airdrop_token';
  const USER_KEY = 'airdrop_user';
  const VISIT_KEY = 'airdrop_visited';

  // ---------------------------------------------------------------- 工具
  function hash(s) {
    let h = 0;
    for (let i = 0; i < String(s).length; i++) h = (h * 31 + String(s).charCodeAt(i)) >>> 0;
    return h;
  }

  function initials(title) {
    const t = String(title || '?').trim();
    const m = t.match(/[A-Za-z]{2,}/);
    if (m) return m[0].slice(0, 2).toUpperCase();
    return t.slice(0, 2);
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function iconHTML(item, cls) {
    const grad = GRADS[hash(item.title || item.id || '') % GRADS.length];
    const style = `background:linear-gradient(135deg,${grad[0]},${grad[1]})`;
    if (item.icon && String(item.icon).trim()) {
      return `<div class="${cls || 'icon'}"><img src="${escapeHtml(item.icon)}" alt=""></div>`;
    }
    return `<div class="${cls || 'icon'}" style="${style}">${escapeHtml(initials(item.title))}</div>`;
  }

  // ---------------------------------------------------------------- 登录态
  function token() { return localStorage.getItem(TOKEN_KEY) || ''; }
  function currentUser() {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; }
  }
  function setAuth(t, user) {
    if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user)); else localStorage.removeItem(USER_KEY);
  }
  function logout() { setAuth('', null); }

  // ---------------------------------------------------------------- 请求
  async function api(path, opts) {
    opts = opts || {};
    const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    const t = token();
    if (t) headers['x-user-token'] = t;
    const res = await fetch(path, Object.assign({}, opts, { headers }));
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok) {
      const err = new Error((data && (data.message || (data.messages || []).join('；'))) || ('请求失败 ' + res.status));
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  // ---------------------------------------------------------------- 首次打开上报（只报一次）
  function detectDevice() {
    const ua = navigator.userAgent;
    let model = '未知设备';
    let os = '未知系统';

    const ios = ua.match(/iPhone OS (\d+[_.]\d+)/);
    if (/iPhone/.test(ua)) { model = 'iPhone'; os = ios ? 'iOS ' + ios[1].replace('_', '.') : 'iOS'; }
    else if (/iPad/.test(ua)) { model = 'iPad'; os = ios ? 'iPadOS ' + ios[1].replace('_', '.') : 'iPadOS'; }
    else if (/Android/.test(ua)) {
      const m = ua.match(/Android[^;]*;\s*([^)]+?)(?:\s+Build|\))/);
      model = m ? m[1].trim() : 'Android';
      const v = ua.match(/Android (\d+(?:\.\d+)?)/);
      os = v ? 'Android ' + v[1] : 'Android';
    } else if (/Macintosh/.test(ua)) { model = 'Mac'; os = 'macOS'; }
    else if (/Windows/.test(ua)) { model = 'Windows PC'; os = 'Windows'; }

    return { model, os, platform: 'web' };
  }

  /** 稳定的设备标识：同一浏览器只生成一次，清了缓存才变 */
  function deviceId() {
    const KEY = 'airdrop_device_id';
    let id = null;
    try { id = localStorage.getItem(KEY); } catch (e) { /* ignore */ }
    if (!id) {
      id = 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      try { localStorage.setItem(KEY, id); } catch (e) { /* ignore */ }
    }
    return id;
  }

  async function reportVisitOnce() {
    if (localStorage.getItem(VISIT_KEY)) return;
    // 管理页面是管理员在用，不算用户设备，不上报
    if (/^\/(admin|devices\.html)/.test(location.pathname)) return;
    try {
      const info = detectDevice();
      const t = token();
      await fetch('/api/visit', {
        method: 'POST',
        headers: Object.assign({ 'Content-Type': 'application/json' }, t ? { 'x-user-token': t } : {}),
        body: JSON.stringify(Object.assign({ deviceId: deviceId() }, info)),
      });
      localStorage.setItem(VISIT_KEY, new Date().toISOString());
    } catch (e) { /* 下次再试 */ }
  }

  // ---------------------------------------------------------------- 格式化
  function pad(n) { return String(n).padStart(2, '0'); }

  function dateLabel(d) {
    const w = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 · ${w[d.getDay()]}`;
  }

  function parseDeadline(s) {
    if (!s) return null;
    const t = new Date(String(s).replace(' ', 'T'));
    return isNaN(t.getTime()) ? null : t;
  }

  function deadlineText(deadline) {
    const d = parseDeadline(deadline);
    if (!d) return t('deadline.long');
    const now = Date.now();
    const diff = d.getTime() - now;
    if (diff <= 0) return t('tag.expired');
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);
    const todayEnd = dayStart.getTime() + 86400000;
    if (d.getTime() <= todayEnd) return t('deadline.tonight', { t: pad(d.getHours()) + ':' + pad(d.getMinutes()) });
    const days = Math.ceil(diff / 86400000);
    if (days <= 7) return t('deadline.days', { n: days });
    return t('deadline.date', { m: d.getMonth() + 1, d: d.getDate() });
  }

  function deadlineFull(deadline) {
    const t = parseDeadline(deadline);
    if (!t) return '长期有效';
    return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())} ${pad(t.getHours())}:${pad(t.getMinutes())}`;
  }

  function deadlineShort(deadline) {
    const t = parseDeadline(deadline);
    if (!t) return '长期有效';
    return `${pad(t.getMonth() + 1)}-${pad(t.getDate())} ${pad(t.getHours())}:${pad(t.getMinutes())}`;
  }

  function tagClass(tag) {
    return String(tag).includes('直接') ? '' : 'tag-orange';
  }

  function toast(msg) {
    let el = document.querySelector('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 1900);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }
  }

  // 统一给底部 tab 填图标（各页面不用手写 SVG）
  function initTabIcons() {
    const map = { '/': ICONS.gift, '/news': ICONS.news, '/claimed': ICONS.check, '/my': ICONS.user };
    document.querySelectorAll('.tabbar .tab').forEach((a) => {
      const ico = a.querySelector('.ico');
      const href = a.getAttribute('href');
      if (ico && map[href] && !ico.innerHTML.trim()) ico.innerHTML = map[href];
    });
  }

  // ---------------------------------------------------------------- 语言切换按钮
  const LANG_META = {
    zh: { flag: '\u{1F1E8}\u{1F1F3}', name: '\u4E2D\u6587' },
    en: { flag: '\u{1F1FA}\u{1F1F8}', name: 'English' },
  };

  function updateLangToggle() {
    const btn = document.getElementById('lang-toggle');
    if (!btn) return;
    const cur = lang();
    btn.textContent = cur === 'zh' ? '中' : 'EN';
    btn.title = (LANG_META[cur] || LANG_META.zh).name;
    // 弹层里的勾选状态
    document.querySelectorAll('[data-check]').forEach((el) => {
      el.textContent = el.getAttribute('data-check') === lang() ? '\u2713' : '';
    });
  }

  function initLangToggle() {
    const btn = document.getElementById('lang-toggle');
    const mask = document.getElementById('lang-mask');
    updateLangToggle();
    if (btn && mask) {
      btn.addEventListener('click', () => { updateLangToggle(); mask.classList.add('open'); });
      mask.addEventListener('click', (e) => { if (e.target === mask) mask.classList.remove('open'); });
      mask.querySelectorAll('[data-lang]').forEach((opt) => {
        opt.addEventListener('click', () => {
          const l = opt.getAttribute('data-lang');
          if (l === lang()) { mask.classList.remove('open'); return; }
          setLang(l);
          location.reload();
        });
      });
    }
  }

  // ---------------------------------------------------------------- 底部 Tab
  function tabbarHTML(active) {
    const tabs = [
      { key: 'home', href: '/', icon: ICONS.gift, label: '首页' },
      { key: 'claimed', href: '/claimed', icon: ICONS.check, label: '已领取' },
      { key: 'my', href: '/my', icon: ICONS.user, label: '我的' },
    ];
    return `<nav class="tabbar">${tabs.map((t) => `
      <a class="tab ${active === t.key ? 'active' : ''}" href="${t.href}">
        <span class="ico">${t.icon}</span><span>${t.label}</span>
      </a>`).join('')}</nav>`;
  }

  function mountTabbar(active) {
    const el = document.querySelector('.tabbar');
    if (el) el.outerHTML = tabbarHTML(active);
    else document.querySelector('.shell').insertAdjacentHTML('beforeend', tabbarHTML(active));
  }

  global.App = {
    api, iconHTML, escapeHtml, dateLabel, deadlineText, deadlineFull, deadlineShort,
    tagClass, toast, parseDeadline, copyText,
    token, currentUser, setAuth, logout, ICONS, toggleTheme, initTheme, currentTheme, applyTheme, updateThemeButton,
    reportVisitOnce, detectDevice, tabbarHTML, mountTabbar, initTabIcons,
    lang, setLang, t, applyI18n, DICT, updateLangToggle, deviceId,
  };

  // 每个页面加载时自动上报一次（只在第一次）
  initTheme();
  initTabIcons();
  initLangToggle();
  applyI18n();
  document.addEventListener('click', (e) => {
    if (e.target.closest('#theme-toggle')) { e.preventDefault(); toggleTheme(); }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', reportVisitOnce);
  } else {
    reportVisitOnce();
  }
})(window);
