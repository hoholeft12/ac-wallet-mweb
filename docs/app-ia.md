# AstraCore App 信息架构（Shell / Tab 映射）

来源：`app/shell/home_shell.dart`、`shared/components/app_nav_bar.dart`、`app/state/app_lock_provider.dart`。

## 1. Shell

`HomeShell` = `Scaffold(extendBody)` + `IndexedStack`（所有 Tab 保活，非当前 Tab 的 `TickerMode` 关闭以暂停轮询）+ 悬浮胶囊底栏 `AppBottomBar`。

| Tab idx | id | 中文 | English | 页面 | 顶部 AppBar |
|---|---|---|---|---|---|
| 0 | home | 首页 | Home | `HomePage` | 无（自带吸顶顶栏） |
| 1 | signal | 信号 | Signals | `SignalPage` | 无 |
| 2 | trade | 交易 | Trade | `ExchangePage` | 无 |
| 3 | portfolio | 资产 | Assets | `PortfolioPage` | 无 |

- `shouldHideTrade`（`block_trade` + 本机未装目标 App）→ 只显示 **首页 / 信号**；若 idx>1 则回 0。
- 全局状态：`mainTabIndexProvider`（0-3）。
- 返回键：非首页 Tab 或有「子页进 Tab」来源 → 拦截；先回来源路由（`dexShellBackRouteProvider`），否则切回首页 Tab。
- 用户手动切 Tab 清掉一次性回跳来源，并触发轻触觉。
- Shell 全局监听：交易订单推送 Toast、资产推送刷新、消息未读数推送、账号安全推送。

## 2. Tab 内二级结构

| Tab | 二级 | 状态 provider | 说明 |
|---|---|---|---|
| 信号 | 0 **市场 Market**（行情 + 共振/聪明钱/美股入口）· 1 **扫链 Scan chain** · 2 **合约 Futures** | `signalSectionIndexProvider` | 顶部 `AppSectionTabs`（plain） |
| 交易 | 0 **交易 Trade（现货）** · 1 **合约 Perp** · 2 **跨链·闪兑 Cross-chain · Swap** | `exchangeTopTabIndexProvider` | `l10n.exchangeTabSpot/Perp/Swap` |
| 首页 | 榜单一级 Tab：热门 / 合约 / 美股 / 后端 Tab（主流币…） + ★自选 | `homeBoardQueryProvider` | 见 `flutter-home-ui-spec.md` |
| 首页顶栏 | DEX / WEB3 切换 | `homeTopModeIndexProvider` | WEB3 有宿主时跳 RN `web3.home` |

## 3. 首页入口 → 目标

| 入口 | 目标 |
|---|---|
| 头像 | push `/profile` |
| 通知 | push `/messages` |
| 搜索 | push `/search` |
| 钱包名 | push `/wallet` |
| 接收 | push `/receive` |
| 金刚：发币 | push `/launch` |
| 金刚：信号共振 | push `/signal/resonance` |
| 金刚：扫链 | Tab=信号(1) + 分区=扫链(1) |
| 金刚：邀请 | push `/profile/invite` |
| 金刚：闪兑 | Tab=交易(2) + 顶部=闪兑(2) |
| 金刚：发现 | push `/discover` |
| 金刚：合约账户 | Tab=交易(2) + 顶部=合约(1) |
| 金刚：红包 | push `/red-packet` |
| 扫链卡 | Tab=信号(1) + 分区=扫链(1) |
| 合约账户卡 | push `/contract-account` |
| 榜单现货行 | 代币详情页 |
| 榜单合约行 | push `/exchange/perp/:coin` |

## 4. 其它路由（Shell 之外，go_router）
`/`（Shell）· `/search` · `/profile`（含 `/profile/info`、`/profile/invite/*`）· `/scan` · `/red-packet/*` · `/settings/*` · `/security/*` · `/wallet` · `/receive` · `/discover` · `/launch` · `/contract-account` · `/messages` · `/signal/resonance` · `/exchange/perp/:coin` · `/exchange/perp-order/:id` · `/auth/*`（创建钱包 / 邮箱 / 2FA / 忘记密码）· `/splash` · `/app-lock` · `/onboarding` · `/welcome`

## 5. H5 落地建议（wc-mweb-ai）
- 路由：`/` 下 4 个 Tab 用 keep-alive 容器（对应 IndexedStack），底栏悬浮胶囊 `position: fixed; left/right: 16px; bottom: env(safe-area-inset-bottom)`，高 50，圆角 999，`backdrop-filter: blur(2.5px)`。
- 无独立 AppBar：每个 Tab 自带顶栏；子页才有标准 44 高导航栏（居中标题，返回箭头）。
- `hideTrade` 在 H5 通过配置开关控制 Tab 2/3 显隐。
- 内容区 `padding-bottom: 56px + safe-area`。
