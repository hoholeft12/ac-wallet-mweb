import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import i18n from './i18n'
import 'amfe-flexible'
import 'vant/lib/index.css'
import '@/assets/style/reset.css'
import '@/font/font.css'
import {
  Tabbar,
  TabbarItem,
  Icon,
  Toast,
  ConfigProvider,
  Swipe,
  SwipeItem,
  List,
  PullRefresh,
  Popup,
  ActionSheet,
  Loading,
  Dialog
} from 'vant'

createApp(App)
  .use(Tabbar)
  .use(TabbarItem)
  .use(Icon)
  .use(Toast)
  .use(ConfigProvider)
  .use(Swipe)
  .use(SwipeItem)
  .use(List)
  .use(PullRefresh)
  .use(Popup)
  .use(ActionSheet)
  .use(Loading)
  .use(Dialog)
  .use(i18n)
  .use(router)
  .mount('#app')
