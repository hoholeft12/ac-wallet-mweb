import { reactive } from 'vue'

const STORAGE_KEY = 'astracore_locale'

function detectInitialLocale() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'zh' || saved === 'en') return saved
  } catch (e) {
    // ignore
  }
  return 'zh'
}

export const messages = {
  zh: {
    common: {
      cancel: '取消',
      confirm: '确认',
      retry: '重试',
      reload: '重新加载',
      loading: '加载中...',
      refreshSuccess: '刷新成功',
      noData: '暂无数据',
      copySuccess: '已复制',
      copyFailed: '复制失败',
      loginFirst: '请先登录',
      comingSoon: '功能开发中',
      all: '全部',
      more: '更多',
      back: '返回',
      close: '关闭',
      language: '语言',
      zhLabel: '简体中文',
      enLabel: 'English'
    },
    tab: {
      home: '首页',
      signal: '信号',
      trade: '交易',
      assets: '资产'
    },
    openApp: {
      text: '在 App 中打开'
    },
    home: {
      searchPlaceholder: '搜索代币名称 / 合约地址',
      scanTitle: '扫链',
      scanNew24h: '24h 新币',
      scanMax24h: '24h 最高',
      scanNewTokens: '新代币',
      scanFilling: '即将发行',
      scanMigrated: '已迁移',
      boardToken: '代币',
      boardMcap: '市值',
      boardVol: '交易额',
      boardPrice: '价格',
      boardChange: '涨跌幅',
      favLoginHint: '登录后查看自选代币',
      favEmpty: '暂无自选代币',
      period1m: '1分钟',
      period5m: '5分钟',
      period1h: '1小时',
      period6h: '6小时',
      period24h: '24小时',
      periodTitle: '选择统计周期',
      loadFailed: '加载失败',
      missingToken: '代币信息缺失'
    },
    popup: {
      announcementTitle: '系统公告',
      greeting: '尊敬的用户：',
      publishedAt: '发布时间：{date}',
      viewDetail: '查看详情',
      joinNow: '立即参与',
      later: '稍后看看',
      timeLabel: '活动时间',
      timeUnlimited: '不限时',
      methodLabel: '参与方式',
      rewardLabel: '奖励说明',
      methodFallback: '完成交易任务',
      rewardFallback: '按交易量排名发放奖励',
      viewActivity: '查看活动',
      openLink: '打开链接',
      unsupported: '请在 App 中参与该活动'
    },
    search: {
      placeholder: '搜索代币名称 / 合约地址',
      history: '搜索历史',
      hot: '热搜',
      empty: '未找到相关代币',
      failed: '搜索失败，请稍后重试',
      clearTitle: '清空搜索历史',
      clearMsg: '确定清空所有搜索记录吗？',
      mcap: '市值'
    },
    signal: {
      market: '市场',
      scan: '扫链',
      newTokens: '新代币',
      filling: '即将发行',
      migrated: '已迁移',
      resonance: '信号共振',
      smartMoney: '聪明钱',
      usStocks: '美股',
      tradeBtn: '交易',
      preset: '预设',
      allLaunchpads: '全部平台',
      selectChain: '选择链',
      selectLaunchpad: '选择发射平台',
      listening: '监听中',
      paused: '已暂停',
      empty: '暂无扫链数据'
    },
    trade: {
      price: '价格',
      mcap: '市值',
      vol24h: '24h成交额',
      liquidity: '流动性',
      holders: '持有人',
      tx24h: '24h交易数',
      innerPool: '内盘',
      buy: '买入',
      sell: '卖出',
      tabTrades: '成交',
      tabHolders: '持有人',
      tabPools: '池子',
      loadFailed: '代币详情加载失败',
      favLoginHint: '请先登录后收藏',
      favAdded: '已加入自选',
      favRemoved: '已取消自选',
      shareCopied: '链接已复制',
      switchToken: '切换代币',
      quickTradeTitle: '快捷交易',
      payWith: '支付币种',
      receiveWith: '收款币种',
      amountPlaceholder: '输入数量',
      available: '可用',
      estReceive: '预计得到',
      minReceive: '最少得到',
      slippage: '滑点',
      fee: '费率',
      quoteEstimate: '参考估算 · 登录后实时询价',
      quoteLive: '实时报价',
      quoteFailed: '询价失败',
      enterAmount: '请输入数量',
      insufficientBalance: '余额不足',
      confirmOrderTitle: '确认下单',
      orderSubmitted: '订单已提交',
      orderFailed: '下单失败',
      buyOrder: '买入',
      sellOrder: '卖出',
      totalVol: '总成交额',
      txCount: '笔',
      pickToken: '选择代币',
      tabHot: '热门',
      tabMajor: '主流币',
      searchToken: '搜索代币名称或合约地址',
      interval1m: '1分',
      interval5m: '5分',
      interval15m: '15分',
      interval1h: '1时',
      interval4h: '4时',
      interval1d: '1日'
    },
    assets: {
      notLoggedIn: '未登录',
      defaultWallet: '我的钱包',
      today: '今日',
      guestHint: '登录后查看资产与今日盈亏',
      send: '发送',
      receive: '接收',
      history: '历史',
      guestTitle: '登录或创建钱包',
      guestDesc: '登录后即可查看余额、仓位与盈亏，并在 AstraCore 内买卖代币。',
      guestCta: '登录 / 创建钱包',
      tabTokens: '代币',
      tabPositions: '仓位',
      hideSmall: '隐藏小额',
      searchPlaceholder: '搜索代币',
      allNetworks: '全部网络',
      selectNetwork: '选择网络',
      selectWallet: '选择钱包',
      noTokens: '暂无资产',
      noPositions: '暂无持仓',
      avgCost: '均价',
      pnl: '未实现盈亏',
      highRisk: '高风险',
      logout: '退出登录',
      logoutConfirm: '确定退出当前账号吗？',
      loggedOut: '已退出登录'
    },
    auth: {
      welcomeTitle: '欢迎来到 AstraCore',
      welcomeSubtitle: '安全、极速的链上交易与资产管理体验',
      emailSignIn: '使用邮箱登录 / 注册',
      createWallet: '创建钱包',
      connectWallet: '连接钱包',
      legalPrefix: '继续即表示您同意 ',
      userAgreement: '用户协议',
      legalAnd: ' 与 ',
      privacyPolicy: '隐私政策',
      emailLoginTitle: '邮箱登录',
      emailPlaceholder: '请输入邮箱地址',
      passwordPlaceholder: '请输入登录密码',
      nextStep: '下一步',
      loginBtn: '登录',
      twoFactorTitle: '安全验证',
      twoFactorDescEmail: '已向您的邮箱发送 6 位验证码，请输入以完成登录',
      twoFactorDescTotp: '请输入 Google 验证器中的 6 位动态码',
      otpPlaceholder: '请输入 6 位验证码',
      resendCode: '重新发送',
      verifyAndLogin: '验证并登录',
      loginSuccess: '登录成功',
      walletCreated: '钱包创建成功',
      noWeb3Wallet: '未检测到浏览器钱包，请在钱包 App 内打开或使用邮箱登录',
      walletConnectCancelled: '已取消连接钱包',
      walletLoginFailed: '钱包登录失败',
      invalidEmail: '请输入有效的邮箱地址',
      backToWelcome: '返回选择其他方式'
    }
  },
  en: {
    common: {
      cancel: 'Cancel',
      confirm: 'Confirm',
      retry: 'Retry',
      reload: 'Reload',
      loading: 'Loading...',
      refreshSuccess: 'Refreshed',
      noData: 'No Data',
      copySuccess: 'Copied',
      copyFailed: 'Copy failed',
      loginFirst: 'Please sign in first',
      comingSoon: 'Coming soon',
      all: 'All',
      more: 'More',
      back: 'Back',
      close: 'Close',
      language: 'Language',
      zhLabel: '简体中文',
      enLabel: 'English'
    },
    tab: {
      home: 'Home',
      signal: 'Signals',
      trade: 'Trade',
      assets: 'Assets'
    },
    openApp: {
      text: 'Open in App'
    },
    home: {
      searchPlaceholder: 'Search token / contract',
      scanTitle: 'Scan',
      scanNew24h: '24h New',
      scanMax24h: '24h Top',
      scanNewTokens: 'New Pairs',
      scanFilling: 'Filling',
      scanMigrated: 'Migrated',
      boardToken: 'Token',
      boardMcap: 'MCap',
      boardVol: 'Vol',
      boardPrice: 'Price',
      boardChange: 'Chg%',
      favLoginHint: 'Sign in to view watchlist',
      favEmpty: 'No favorite tokens yet',
      period1m: '1m',
      period5m: '5m',
      period1h: '1h',
      period6h: '6h',
      period24h: '24h',
      periodTitle: 'Select timeframe',
      loadFailed: 'Failed to load',
      missingToken: 'Missing token info'
    },
    popup: {
      announcementTitle: 'Announcement',
      greeting: 'Dear user:',
      publishedAt: 'Published: {date}',
      viewDetail: 'View details',
      joinNow: 'Join now',
      later: 'Maybe later',
      timeLabel: 'Activity period',
      timeUnlimited: 'No time limit',
      methodLabel: 'How to join',
      rewardLabel: 'Rewards',
      methodFallback: 'Complete trading tasks',
      rewardFallback: 'Rewards ranked by trading volume',
      viewActivity: 'View event',
      openLink: 'Open link',
      unsupported: 'Please join this event in the App'
    },
    search: {
      placeholder: 'Search token name / contract',
      history: 'History',
      hot: 'Trending',
      empty: 'No matching tokens',
      failed: 'Search failed, please retry',
      clearTitle: 'Clear History',
      clearMsg: 'Clear all search history?',
      mcap: 'MCap'
    },
    signal: {
      market: 'Market',
      scan: 'Scan',
      newTokens: 'New',
      filling: 'Filling',
      migrated: 'Migrated',
      resonance: 'Resonance',
      smartMoney: 'Smart Money',
      usStocks: 'US Stocks',
      tradeBtn: 'Trade',
      preset: 'Preset',
      allLaunchpads: 'All Platforms',
      selectChain: 'Select Chain',
      selectLaunchpad: 'Select Launchpad',
      listening: 'Live',
      paused: 'Paused',
      empty: 'No scan data'
    },
    trade: {
      price: 'Price',
      mcap: 'MCap',
      vol24h: '24h Vol',
      liquidity: 'Liquidity',
      holders: 'Holders',
      tx24h: '24h Txs',
      innerPool: 'Bonding',
      buy: 'Buy',
      sell: 'Sell',
      tabTrades: 'Trades',
      tabHolders: 'Holders',
      tabPools: 'Pools',
      loadFailed: 'Failed to load token',
      favLoginHint: 'Sign in to favorite',
      favAdded: 'Added to favorites',
      favRemoved: 'Removed from favorites',
      shareCopied: 'Link copied',
      switchToken: 'Switch Token',
      quickTradeTitle: 'Quick Trade',
      payWith: 'Pay with',
      receiveWith: 'Receive',
      amountPlaceholder: 'Enter amount',
      available: 'Avail',
      estReceive: 'Est. Receive',
      minReceive: 'Min. Receive',
      slippage: 'Slippage',
      fee: 'Fee',
      quoteEstimate: 'Estimate · Sign in for live quote',
      quoteLive: 'Live Quote',
      quoteFailed: 'Quote failed',
      enterAmount: 'Enter amount',
      insufficientBalance: 'Insufficient balance',
      confirmOrderTitle: 'Confirm Order',
      orderSubmitted: 'Order submitted',
      orderFailed: 'Order failed',
      buyOrder: 'Buy',
      sellOrder: 'Sell',
      totalVol: 'Volume',
      txCount: 'txs',
      pickToken: 'Select Token',
      tabHot: 'Hot',
      tabMajor: 'Major',
      searchToken: 'Search symbol or address',
      interval1m: '1m',
      interval5m: '5m',
      interval15m: '15m',
      interval1h: '1h',
      interval4h: '4h',
      interval1d: '1d'
    },
    assets: {
      notLoggedIn: 'Not signed in',
      defaultWallet: 'My Wallet',
      today: 'Today',
      guestHint: 'Sign in to view assets & today PnL',
      send: 'Send',
      receive: 'Receive',
      history: 'History',
      guestTitle: 'Sign in or Create Wallet',
      guestDesc: 'View balances, positions, PnL and trade tokens inside AstraCore.',
      guestCta: 'Sign in / Create Wallet',
      tabTokens: 'Tokens',
      tabPositions: 'Positions',
      hideSmall: 'Hide small',
      searchPlaceholder: 'Search tokens',
      allNetworks: 'All Networks',
      selectNetwork: 'Select Network',
      selectWallet: 'Select Wallet',
      noTokens: 'No tokens',
      noPositions: 'No positions',
      avgCost: 'Avg',
      pnl: 'Unrealized PnL',
      highRisk: 'High Risk',
      logout: 'Sign Out',
      logoutConfirm: 'Sign out of current account?',
      loggedOut: 'Signed out'
    },
    auth: {
      welcomeTitle: 'Welcome to AstraCore',
      welcomeSubtitle: 'Fast, secure on-chain trading & asset management',
      emailSignIn: 'Continue with Email',
      createWallet: 'Create Wallet',
      connectWallet: 'Connect Wallet',
      legalPrefix: 'By continuing, you agree to our ',
      userAgreement: 'Terms of Service',
      legalAnd: ' & ',
      privacyPolicy: 'Privacy Policy',
      emailLoginTitle: 'Email Sign In',
      emailPlaceholder: 'Enter email address',
      passwordPlaceholder: 'Enter password',
      nextStep: 'Continue',
      loginBtn: 'Sign In',
      twoFactorTitle: '2FA Verification',
      twoFactorDescEmail: 'Enter the 6-digit code sent to your email',
      twoFactorDescTotp: 'Enter the 6-digit code from your authenticator app',
      otpPlaceholder: '6-digit code',
      resendCode: 'Resend',
      verifyAndLogin: 'Verify & Sign In',
      loginSuccess: 'Signed in',
      walletCreated: 'Wallet created',
      noWeb3Wallet: 'No browser wallet detected. Open in a wallet browser or use Email.',
      walletConnectCancelled: 'Wallet connection cancelled',
      walletLoginFailed: 'Wallet sign in failed',
      invalidEmail: 'Please enter a valid email',
      backToWelcome: 'Other sign-in options'
    }
  }
}

export const i18nState = reactive({
  locale: detectInitialLocale()
})

export function setLocale(lang) {
  if (lang !== 'zh' && lang !== 'en') return
  i18nState.locale = lang
  try {
    localStorage.setItem(STORAGE_KEY, lang)
  } catch (e) {
    // ignore
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN'
  }
}

export function toggleLocale() {
  setLocale(i18nState.locale === 'zh' ? 'en' : 'zh')
}

export function t(key) {
  const parts = String(key).split('.')
  let cur = messages[i18nState.locale] || messages.zh
  for (const p of parts) {
    if (cur && Object.prototype.hasOwnProperty.call(cur, p)) {
      cur = cur[p]
    } else {
      cur = null
      break
    }
  }
  if (typeof cur === 'string') return cur
  // fallback to zh
  let fb = messages.zh
  for (const p of parts) {
    if (fb && Object.prototype.hasOwnProperty.call(fb, p)) fb = fb[p]
    else return key
  }
  return typeof fb === 'string' ? fb : key
}

export default {
  install(app) {
    app.config.globalProperties.$t = t
    app.config.globalProperties.$i18n = i18nState
    app.config.globalProperties.$setLocale = setLocale
    app.config.globalProperties.$toggleLocale = toggleLocale
  }
}
