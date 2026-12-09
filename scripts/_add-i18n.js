const fs = require('fs');
process.chdir(__dirname + '/..');
const f = 'public/assets/common.js';
let s = fs.readFileSync(f, 'utf8');

if (s.includes('const DICT = {')) {
  console.log('已存在 i18n，跳过');
  process.exit(0);
}

const I18N = `
  // ---------------------------------------------------------------- 多语言
  const LANG_KEY = 'airdrop_lang';

  const DICT = {
    zh: {
      'nav.home': '首页',
      'nav.news': '资讯',
      'nav.claimed': '已领取',
      'nav.my': '我的',

      'home.title': '今日空投',
      'home.banner': '今日 {n} 个可领，合计 \${v}',
      'home.bannerShort': '今日 {n} 个可领',
      'home.empty': '今天还没有可领的空投',
      'home.emptySub': '晚点再来看看，每天都有更新',
      'home.noData': '今日暂无空投',
      'card.view': '查看教程',
      'card.detail': '查看详情',
      'tag.expired': '已过期',
      'tag.claimed': '已领取',
      'tag.pin': '置顶',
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
    },
    en: {
      'nav.home': 'Home',
      'nav.news': 'News',
      'nav.claimed': 'Claimed',
      'nav.my': 'Me',

      'home.title': 'Today\'s Airdrops',
      'home.banner': '{n} available today, up to \${v}',
      'home.bannerShort': '{n} available today',
      'home.empty': 'No airdrops available today',
      'home.emptySub': 'Check back later, we update daily',
      'home.noData': 'No airdrops today',
      'card.view': 'View guide',
      'card.detail': 'View details',
      'tag.expired': 'Expired',
      'tag.claimed': 'Claimed',
      'tag.pin': 'Pinned',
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
    },
  };

  function lang() {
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
    // 语言按钮上的文字
    document.querySelectorAll('[data-lang-label]').forEach((el) => {
      el.textContent = lang() === 'zh' ? 'EN' : '中文';
    });
  }
`;

// 插到主题模块之前
const anchor = '  // ---------------------------------------------------------------- 主题';
if (!s.includes(anchor)) {
  console.error('找不到插入点');
  process.exit(1);
}
s = s.replace(anchor, I18N.trim() + '\n\n' + anchor);

// 导出
s = s.replace('reportVisitOnce, detectDevice, tabbarHTML, mountTabbar, initTabIcons,',
              'reportVisitOnce, detectDevice, tabbarHTML, mountTabbar, initTabIcons,\n    lang, setLang, t, applyI18n, DICT,');

// 启动时应用
s = s.replace('  initTheme();\n  initTabIcons();',
              '  initTheme();\n  initTabIcons();\n  applyI18n();');

fs.writeFileSync(f, s, 'utf8');
console.log('i18n 模块已写入，字典条目：zh', Object.keys(require('vm').runInNewContext('(' + '{a:1}' + ')') ? {} : {}).length || '', '');
console.log('完成');
