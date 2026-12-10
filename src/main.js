import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import i18n from './i18n'
import 'amfe-flexible'
// Vant styles per component (the full vant/lib/index.css is ~195KB, most of it unused).
// Add the matching `vant/es/<name>/style` here when a new Vant component or show* API is used.
import 'vant/es/action-sheet/style'
import 'vant/es/config-provider/style'
import 'vant/es/dialog/style'
import 'vant/es/icon/style'
import 'vant/es/list/style'
import 'vant/es/loading/style'
import 'vant/es/popup/style'
import 'vant/es/pull-refresh/style'
import 'vant/es/swipe/style'
import 'vant/es/swipe-item/style'
import 'vant/es/switch/style'
import 'vant/es/toast/style'
import '@/assets/style/reset.css'
import {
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
