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
  {
    path: '/create-wallet',
    name: 'CreateWalletProgress',
    component: () => import('@/views/CreateWalletProgress.vue'),
    meta: { title: '创建钱包', hideTabBar: true }
  },
  {
    path: '/create-wallet/success',
    name: 'CreateWalletSuccess',
    component: () => import('@/views/CreateWalletSuccess.vue'),
    meta: { title: '创建成功', hideTabBar: true }
  },
  {
    path: '/mnemonic/backup',
    name: 'MnemonicBackup',
    component: () => import('@/views/MnemonicBackup.vue'),
    meta: { title: '备份助记词', hideTabBar: true }
  },
  {
    path: '/mnemonic/verify',
    name: 'MnemonicVerify',
    component: () => import('@/views/MnemonicVerify.vue'),
    meta: { title: '验证助记词', hideTabBar: true }
  },
  { path: '/search', name: 'Search', component: () => import('@/views/Search.vue'), meta: { title: '搜索', hideTabBar: true } },
  { path: '/receive', name: 'Receive', component: () => import('@/views/Receive.vue'), meta: { title: '接收', hideTabBar: true } },
  { path: '/send', name: 'Send', component: () => import('@/views/Send.vue'), meta: { title: '发送', hideTabBar: true } },
  { path: '/history', name: 'History', component: () => import('@/views/History.vue'), meta: { title: '历史记录', hideTabBar: true } },
  {
    path: '/token/:chain/:address',
    name: 'TokenDetail',
    redirect: (to) => ({
      path: '/trade',
      query: { chain: to.params.chain, address: to.params.address }
    })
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
