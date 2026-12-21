import { createRouter, createWebHashHistory } from 'vue-router'
import MainLayout from '@/layout/MainLayout.vue'

const routes = [
  {
    path: '/',
    component: MainLayout,
    children: [
      { path: '', name: 'Home', component: () => import('@/views/Home.vue'), meta: { title: 'AstraCore', tab: 'home' } },
      { path: 'signal', name: 'Signal', component: () => import('@/views/Signal.vue'), meta: { title: '信号', tab: 'signal' } },
      { path: 'trade', name: 'Trade', component: () => import('@/views/Trade.vue'), meta: { title: '交易', tab: 'trade' } },
      { path: 'assets', name: 'Assets', component: () => import('@/views/Assets.vue'), meta: { title: '资产', tab: 'assets' } }
    ]
  },
  { path: '/login', name: 'Login', component: () => import('@/views/Login.vue'), meta: { title: '登录', hideTabBar: true } },
  { path: '/create-wallet', redirect: '/login' },
  { path: '/create-wallet/success', redirect: '/login' },
  { path: '/mnemonic/backup', redirect: '/login' },
  { path: '/mnemonic/verify', redirect: '/login' },
  { path: '/search', name: 'Search', component: () => import('@/views/Search.vue'), meta: { title: '搜索', hideTabBar: true } },
  { path: '/receive', name: 'Receive', component: () => import('@/views/Receive.vue'), meta: { title: '接收', hideTabBar: true } },
  { path: '/send', name: 'Send', component: () => import('@/views/Send.vue'), meta: { title: '发送', hideTabBar: true } },
  { path: '/history', name: 'History', component: () => import('@/views/History.vue'), meta: { title: '历史记录', hideTabBar: true } },
  {
    path: '/history/swap/:id',
    name: 'SwapDetail',
    component: () => import('@/views/SwapDetail.vue'),
    meta: { title: '兑换详情', hideTabBar: true }
  },
  { path: '/profile/wallet', name: 'WalletManage', component: () => import('@/views/WalletManage.vue'), meta: { title: '钱包管理', hideTabBar: true } },
  { path: '/profile/invite', name: 'Invite', component: () => import('@/views/Invite.vue'), meta: { title: '邀请返佣', hideTabBar: true } },
  { path: '/profile/trade-presets', name: 'TradePresets', component: () => import('@/views/TradePresets.vue'), meta: { title: '交易预设', hideTabBar: true } },
  { path: '/trade/preferences', name: 'TradePreferences', component: () => import('@/views/TradePreferences.vue'), meta: { title: '偏好设置', hideTabBar: true } },
  { path: '/trade/order/:id', name: 'TradeOrderDetail', component: () => import('@/views/TradeOrderDetail.vue'), meta: { title: '订单详情', hideTabBar: true } },
  {
    path: '/token/:chain/:address',
    name: 'TokenDetail',
    component: () => import('@/views/TokenDetail.vue'),
    meta: { title: '代币详情', hideTabBar: true }
  },
  {
    path: '/signal/resonance',
    name: 'ResonanceSignal',
    component: () => import('@/views/signal/ResonanceSignalPage.vue'),
    meta: { title: '信号共振', hideTabBar: true }
  },
  {
    path: '/signal/smart-money/follows',
    name: 'SmartMoneyFollows',
    component: () => import('@/views/signal/SmartMoneyFollowsPage.vue'),
    meta: { title: '我的关注', hideTabBar: true }
  },
  {
    path: '/signal/smart-money/:chain/:address',
    name: 'SmartMoneyDetail',
    component: () => import('@/views/signal/SmartMoneyDetailPage.vue'),
    meta: { title: '聪明钱', hideTabBar: true }
  },
  {
    path: '/signal/smart-money',
    name: 'SmartMoney',
    component: () => import('@/views/signal/SmartMoneyPage.vue'),
    meta: { title: '聪明钱', hideTabBar: true }
  },
  {
    path: '/us-stocks',
    name: 'UsStocks',
    component: () => import('@/views/signal/UsStockPage.vue'),
    meta: { title: '美股', hideTabBar: true }
  },
  { path: '/:pathMatch(.*)*', redirect: '/' }
]

const router = createRouter({
  history: createWebHashHistory(process.env.BASE_URL),
  routes,
  scrollBehavior() {
    return { top: 0 }
  }
})

router.afterEach((to) => {
  document.title = (to.meta && to.meta.title) || 'AstraCore'
})

export default router
