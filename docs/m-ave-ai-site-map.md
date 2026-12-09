# m.ave.ai — Mobile H5 Site Map & UX Analysis (for 1:1 clone)

Captured 2026-12-09 via Cursor browser, CDP emulation: 390×844, DPR 2 (3 caused tiled/broken captures in this webview), mobile=true, iPhone Safari 17 UA, touch on.
Screenshots: `docs/screenshots/*.png` (≈ 780×1688 px each).

## 1. Key findings

| Item | Finding |
|---|---|
| Domain behaviour | `ave.ai` and `m.ave.ai` **redirect by UA**. Desktop UA hitting `m.ave.ai` → `ave.ai`. Mobile UA hitting `ave.ai` → `https://m.ave.ai/`. No "旧版 / old version" link was found on the mobile site. |
| Stack (m.ave.ai) | Vue 3 + vue-router (history mode) + **Vant 4** + Element Plus (drawer/loading bits) + echarts + TradingView lightweight-charts (K-line) + vue-loading-overlay. Built with vue-cli (`chunk-vant/libs/commons`, `Home.[hash].js` route chunks). Analytics: GA4, GameAnalytics, Cloudflare Insights. |
| Viewport meta | `width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, viewport-fit=cover` |
| `theme-color` | `#2C3254` |
| Rem scaling | Design width **750px**. `html { font-size: width/7.5 }` → 52px at 390 (1rem = 100 design px). pxtorem style: `0.28rem` = 14.56px body text. Same pattern as the `winwin-vue3-h5-scaffold`. |
| Font | `Poppins-Regular` (webfont, only Regular loaded), fallback `"Haas Grot Text R", PingFangSC-Regular, "Helvetica Neue", "Microsoft YaHei", Arial, sans-serif` |
| Trading | **View-only on web.** Any trade action opens Vant dialog "Trade Contracts In-App — The current page only supports viewing data and downloading the Ave.ai App to perform trading operations." [Later] [Download]. |
| Persistent overlays | (a) "Open in APP" floating pill (bottom, above tabbar, dismiss ×); (b) first-visit **Security Reminder** notice popup (close ×); (c) first-visit **Disclaimer** popup with checkbox + Confirm (state stored client-side; not shown again). |
| Live data | Tickers, rows flash (`animation-bg up/down`) on price change; polling/WebSocket. `/signal` stayed on "Loading..." (likely WS blocked from this network). |

## 2. Layout shell

```
┌──────────────────────────────┐ 0
│ Header (62px @390, #2C3254)  │  ← sticky/fixed, dark
│  [👤 avatar] [search pill] [👛]│
├──────────────────────────────┤
│ Page content (white / #FAFAFA│
│ on most list pages; #1D223D   │
│ dark on token/perp detail)    │
├──────────────────────────────┤
│ Tabbar (62px, #1D223D, fixed,│
│ safe-area-bottom)             │
└──────────────────────────────┘
```

### 2.1 Header variants
1. **Search header** (Home, Follow, Me, Token detail, Perp detail, Discover/EVM/Runes/Inscription, Official verification): left user icon → `/me`; centre search pill (bg `#3B436D`, radius 10.4px, shows current chain-token icon with gold chain badge, placeholder `Symbol/Address`, right copy/paste icon); right wallet icon → wallet connect. Height 62px, bg `#2C3254`. Tapping pill opens full-screen search overlay (see 4.1).
2. **Market header** (Market, Signal, US Stocks, Perps): text tabs `All Chains ▾` (opens chain list) · `Signal` · `US Stocks` · `Perps` + search icon on right. Active = white, inactive = `#878FBC`-ish muted. Bg `#2C3254`. These four tabs are separate routes (`/market/AllChains`, `/signal`, `/stocks`, `/perps`) and the bottom tab "Market" stays highlighted.
3. **Nav-bar header** (Vant `van-nav-bar`): back arrow + centered title. Used on Notice, My Balances, Check, Alerts, New Pool, Trending(gold), Invitation Reward, CV Airdrop, Zones(plate), Favorites, My Chats, etc. No tabbar on some (`/alert`, `/plate`, `/download*`, `/myChat`, `/userInfo`, `/official`, `/favoriteManage`, `/cvAirdrop`, `/login`).

### 2.2 Bottom tabbar (5 items, Vant `van-tabbar`, fixed, `#1D223D`)
Icon over label, 10.4px (0.2rem) text. Active `#558BED`, inactive `#878FBC`.

| # | Label | Route | Notes |
|---|---|---|---|
| 1 | Home | `/` | |
| 2 | Market | `/market/AllChains` | |
| 3 | Follow | `/fav` | Favorites list; star icon |
| 4 | Trades | `/token/<default>` — clicking resolved to `/token/0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c-bsc` (WBNB) | opens last viewed / default token detail (K-line + trades) |
| 5 | Wallet | `/connect/1` (not logged in) → "Connect" | when connected presumably `/wallet` / `/address/...`. `/wallet` redirects to `/connect/1`. |

Tabbar is **hidden** on: `/download*`, `/login`, `/alert`, `/plate/*`, `/myChat`, `/userInfo`, `/official`, `/favoriteManage`, `/cvAirdrop`.

## 3. Full route table (from vue-router `getRoutes()`)

Priority: **P0** = core flow, must clone first; **P1** = secondary, clone after core; **P2** = long-tail / rarely reached / legacy.

### P0
| Route | Name | Screen | Screenshot |
|---|---|---|---|
| `/` | Home | Header search · banner swiper (170px high, 390 wide; ad images) · notice marquee + list icon · 3 hot-plate cards (Flap / Pump.fun / Elysium + %, mini token icons, `>` chevron) · BTC/ETH/BNB/SOL price ticker · tabs: **Hot · Perps(HOT) · Fomo(HOT) · Signals(HOT) · Stocks MEME · Hot Stocks · Gainers · New** · chain chips (All / Bsc / Sol / Robinhood) · sortable table (Price, 24hChg%) | `01-home-hot.png` |
| `/market/:chain?` | Market | Market header · sub-tabs (Trending · New · Flap · Four · Pump · Montra · PonsV2 · Perps Meme · Stocks MEME · Recently Verified · BnAlpha · Fomo · Signals · Gainers) · sortable table (Amount, Holders, Price, Chg%) · bottom filter bar (Age ▾ · All pool ▾ · LaunchPad ▾ · Sort ▾ · Smarter ▾ ...) | `03-market.png` |
| `/token/:id?` (`<contract>-<chain>`) | Token | **Dark** page. Search header with token chip · star(fav) + price + chg · stats (24h Vol, Mkt Cap, Pool Size, Holders) · collapsible details · tag chips (age, risk %, FOMO, smart money, KOL, …) · timeframe row (1s 1m 5m 30m 1h 4h 1d · More · Price · Portrait) · TradingView-style candlestick with MA5/10/20, volume · indicator row (MA EMA BOLL VOL MACD KDJ RSI) · pair/LP row + blue **Trade** button (→ in-app dialog) · sticky sub-tabs **Trades · Liquidity · Holders · Money · My · Favorite · Intro** · trade filter chips (All/Buy/Sell/KOL/SmartMoney/FOMO/whale/Phishing/Cabal) · trades table (Time, Price, Amount, Amount($), User + heart) | `06-token-detail.png`, `07-token-detail-trades.png` |
| `/fav/:id?` | Fav (Follow tab) | Search header · edit icon (→ `/favoriteManage`) · Token / Price / 24hChange sortable header · empty state "No Data" illustration | `05-follow-fav.png` |
| `/connect/:id` | Connect | Wallet tab. `1`: illustration + "Connect / Start Meme's journey" + blue full-width button. `2`: options list: **Watch Wallet** (import 130+ chain addresses), **Jump Telegram Bot wallet**, **Import App Code** (sync favorites) | `08-wallet-connect.png`, `09-wallet-connect-options.png` |
| `/me` | Me | Search header + dark welcome banner ("Welcome to Ave / On-chain quotation terminal with k-line") · rounded white sheet with cell list (Wallet Address, My Balances, Contract Check, Runes & Inscript | Switch language, Token Name Translation (switch), Red+ Green- (switch → colour inversion), Clear Cache | Invitation Reward, Contact Us, About Us, Disclaimer, App Download) | `12-me-menu.png` |
| Search overlay (not a route; modal on `.search-btn-container`) | — | Full-screen dark list: search field "Search token/contract/wallet" + clipboard · tabs **Popular Searches · Wallet · Perps · US Stocks** · ranked rows (rank, icon+chain badge, symbol(*addr tail), tags, Vol, price, chg%, Hol, Txs) | `16-search-overlay.png` |

### P1
| Route | Name | Screen | Screenshot |
|---|---|---|---|
| `/signal/:chain?` | Signal | Market header (Signal active) · "Hub" tab · chain selector (Solana ▾) · Filter (count badge) · bell · list/grid toggle · feed (stuck "Loading..." in capture) | `04-signal.png` |
| `/stocks` | Stocks (US Stocks) | Market header · chips: All, Serenity Call, AI, Storage, Metals, M7, CN Concept, Crypto, ETF · Overnight / Non-standard trading session toggle · table Company / 24hVol / Price / 24hChg% | `11-us-stocks.png` |
| `/perps` | Perps | Market header · chips All/Stocks/MEME/Commodities/Pre-IPO/FX/Crypto/Indices · table Perp Pair/Amount, Price, 24hChg%, leverage badge (10x…40x) | `10-perps-list.png` |
| `/perp/:id?` (e.g. `/perp/BTC`) | Perp | Dark detail: pair + leverage badge · price, funding rate/countdown · 24h change, open interest, 24H amount, oracle price · K-line (1m…1w) + indicators · Orders / Recently Trade (order book with green/red bars). Trade → "Trade Contracts In-App" dialog | `17-perp-detail.png` |
| `/gold` | Gold (Trending) | NavBar "Trending" · rich table: Pair/Vol/Pool, Price/Txs/Holders, Change/Time · bottom filter bar (24H, BSC, Dex, Sort, Risk, Pool, 24h Txs, 15m Txs, 24h Vol, Holders, FDV, Snipers) | `14-gold-trending.png` (with in-app trade dialog) |
| `/pool` | Pool | NavBar "New Pool" · filters All Chains / All pool / $100000 · table Pair, Amount, AMM, Chain, Pool Size | — |
| `/address/:userAddress?/:chain?` | WalletDetail | Wallet analytics: connect, 24H/7D/30D tabs, Win Rate, 7D PnL, Unrealized, Total Trades, Bought/Sold, Balance, Token/Activity tabs, Hide Sold / Hide Small, Recently Traded | — |
| `/balance` | Balance | NavBar "My Balances" · "Unconnected Wallet" · Total Balances / Balance Details · tabs Token / NFT · empty state | — |
| `/invitation` | Invitation | NavBar "Invitation Reward" · Invite Friends hero · Point Rules · My Points · friends invited · Invitation Code / Link | `15-invitation.png` |
| `/download` | Download | No tabbar. "Download Ave APP — On-chain wallet for new finance / Meme · Perps · Stocks · Metals" · App Store / Android / Install guide | `13-download.png` |
| `/favoriteManage/:id?/:type?` | FavoriteManage | NavBar "Favorites"; Groups, Default, Token, Change Group, Sort, Remark | — |
| `/notice` | Notice | NavBar "Notice" · announcement list (e.g. "BSC Chain Network Anomaly Alert") | — |
| `/check/:id?` | Check | NavBar "Check" · contract security check (honeypot etc.) + disclaimer text | — |
| `/alert/:id?` | Alert | NavBar "Alerts" · price alert: Current Price, Set Price, Alert Type, Alert Frequency, Create Alert, Alert Setting Records (Token/Type/Price/Operate) | — |
| `/plate/:id?` | Plate (Zones) | NavBar "Zones" · tabs Top / DeFi / Game / Web3.0 · chain chips ETH/BSC/HECO/OKC/Polygon/Solana/... · table Token/Price/24hChg% (opened from home hot-plate cards, e.g. `/plate/12`) | — |
| `/whaleTracking/:id/:address/:symbol?`, `/whaleTrackingUser/...` | Whale tracking | Token holder/whale tracking | — |

### P2
| Route | Name | Notes |
|---|---|---|
| `/login/:type?` | Login | Blank in unauth emulation; likely wallet/social login |
| `/discover` | Discover | "InscriptRunes" — Trending / Minting tabs (Runes list, BTC denominated) |
| `/runes`, `/inscription/:chain?`, `/brc/:id?`, `/nft/:id?`, `/evm` | Chain-specific explorers | Runes; Inscription (chips All/Brc20/Bsc/Eth/Core/Avalanche/Arc20/Polygon/Pipe/ierc20/merlin + Live); BRC token detail; NFT detail; EVM stats (24h Volume, New Tokens, All Tokens) |
| `/official-verification` | OfficialVerification | "Authenticity verification" input + Verify |
| `/official` | ChatOfficial | Project official certification (contact Telegram) |
| `/chat/:id` (+`/set`, `/burn/:id/:illegalId?`, `/banned`, `/penalty`, `/penaltyInfo`, `/top`, `/redCreate`, `/redRecord`), `/chatNewPayment`, `/chatPayment`, `/myChat` | Token chat rooms | Token community chat: red packets, penalties, burn, ban, pin-top, payments. "My Chats" shows request-failed in guest mode |
| `/userInfo` | UserInfo | Avatar, Nickname, User Address |
| `/shareLink/:regCode` | ShareLink | Invite-link landing (referral) |
| `/cvAirdrop` | CVAirdrop | Legacy 2021 Cryptovoxels airdrop campaign page (Chinese) |
| `/download/packages`, `/download/help` | DownloadPackages, InstallHelp | Android backup APKs, install/FAQ guide with device switcher |
| `/lost`, `/:pathMatch(.*)*` | not-found | Both render the Home page (soft fallback) |
| `/wallet` | Wallet | Redirects to `/connect/1` when not connected |
| `/stocks` alt `/ [Index]` | Index | Duplicate root route |

## 4. Interaction patterns to reproduce

1. **Sortable table headers** — icon with up/down triangles, "Price" with a `$` coin toggle (USD/native), 24hChg% sort. Row = 52px at 390 (≈1rem). Row flash: `.animation-bg up|down` briefly tints the row.
2. **Change% pill** — fixed-width (~47px) Vant `mini` button, white text, radius 0; up `#12B886`, down `#FF646D` (inverted by "Red+ Green-" setting in `/me`).
3. **Token cell** — 0.5rem round icon with a small chain badge (bottom-right), symbol, emoji/tag icons (launchpad logos, trophy/rank "🏆39", smart-money/KOL icons), subline (age, amount, holders) on market page.
4. **Tabs** — Vant `van-tabs` line style: active `#333` weight 500, inactive `#969799`, indicator `#558BED` 3px, radius 3.12px; "HOT" red/blue superscript badges on Perps/Fomo/Signals.
5. **Chain chips** — rounded small chips; active `#F2F7FF` bg with `#3F80F7` text, radius 4.16px.
6. **Dialogs** — Vant `van-popup--round van-popup--center`, radius 16.64px; white; two-button footer (Later | Download in `#558BED`).
7. **Open in APP** pill — fixed above tabbar, blue `#558BED`-ish gradient pill with Ave logo + text + ×.
8. **Lazy images** — Vant `van-image` with `lazy` loading; token icons from `iconaves.com/token_icon_request/...`, chain icons `iconaves.com/chain/<chain>.png`.
9. **Number formatting** — sub-zero compression `$0.0{5}7919`, compact units `$12.12M`, `K`, `B`.
10. **Empty state** — centered illustration + "No Data" in muted indigo (`#7F89C0`-like).
11. **Dark vs light**: lists (Home/Market/Perps/Stocks/Follow/Me) = light body; K-line detail pages (Token, Perp) = dark (`#1D223D` chart area, `#2C3254` tables).

## 5. Theme colors (measured computed styles)

| Token | Value | Where |
|---|---|---|
| Brand / primary blue | `#558BED` (rgb 85,139,237) | active tab, tab indicator, primary buttons (Connect, Trade), links, dialog action |
| Header bg | `#2C3254` (rgb 44,50,84) — also `<meta theme-color>` | top header |
| Header search pill | `#3B436D` (rgb 59,67,109), radius 10.4px | search field |
| Tabbar bg | `#1D223D` (rgb 29,34,61) | bottom nav, K-line chart container |
| Tabbar inactive | `#878FBC` (rgb 135,143,188) | inactive tab text/icon |
| Table dark bg (detail pages) | `#2C3254` | token/perp trade tables |
| Up / rise / buy | `#12B886` (rgb 18,184,134) | positive % pill, green candles |
| Down / fall / sell | `#FF646D` (rgb 255,100,109) | negative % pill, red |
| Body text (light pages) | `#1E2329` (rgb 30,35,41) rows; `#333` active tab; `#2C3E50` app root | |
| Muted text | `#969799` (vant gray-6) / `#999` | inactive sub-tabs, price header |
| Chip active | bg `#F2F7FF`, text `#3F80F7` | chain filter chips |
| Light page bg | `#FFFFFF` rows, ≈`#FAFAFA` for Signal/Follow list backgrounds | |
| Vant defaults still in use | success `#07C160`, danger `#EE0A24` (unused in main flows); Element Plus vars present but mostly unused | |
| Flags | HOT badge blue `#4C7CF3`-ish with white text | tab superscripts |
| Overlay mask | black ~70% | dialogs |

Typography: Poppins 400 (only weight loaded; "bold" looks synthesized/500). Base 14.56px (0.28rem); small 10.4px (tabbar), 13.5px (pill); titles in nav 0.34rem-ish; price numerics use same font.

Spacing/geometry @390: header 62px; tabbar 62px (incl. safe-area); banner 170px; list row 52px; radius 10.4 (cards/inputs), 16.64 (dialogs), 4.16 (chips).

## 6. Assets / external links seen
- Banner ads link out: `referral-race01.ave.ai/en?uc=1`, Android APK `download.ave-android.com/app/ave.wallet.2.4.03.apk`, GitBook safety knowledge `avedex.gitbook.io/...`
- Disclaimer link: `docs.avedex.cc/mian-ze-shen-ming`
- Icons: `https://www.iconaves.com/{chain|token_icon_request|signals}/...`

## 7. Screenshot index (`docs/screenshots/`)

| File | Screen |
|---|---|
| `01-home-hot.png` | Home (Hot tab, tabbar, "Open in APP" pill) |
| `02-disclaimer-modal.png` | First-visit security notice + disclaimer popups |
| `03-market.png` | Market (All Chains / Trending) |
| `04-signal.png` | Signal hub (loading state) |
| `05-follow-fav.png` | Follow / favorites empty |
| `06-token-detail.png` | Token detail (dark, K-line) |
| `07-token-detail-trades.png` | Token detail scrolled — Trades table |
| `08-wallet-connect.png` | Wallet tab — Connect landing |
| `09-wallet-connect-options.png` | Connect options (Watch Wallet / Telegram Bot / Import App Code) |
| `10-perps-list.png` | Perps list |
| `11-us-stocks.png` | US Stocks list |
| `12-me-menu.png` | Me menu |
| `13-download.png` | App download page |
| `14-gold-trending.png` | Trending (gold) with "Trade Contracts In-App" dialog |
| `15-invitation.png` | Invitation reward |
| `16-search-overlay.png` | Search overlay (Popular Searches) |
| `17-perp-detail.png` | Perp detail (BTCUSDC) with in-app trade dialog |

## 8. Clone recommendations
- Start from `winwin-vue3-h5-scaffold` (Vue 3 + vue-cli + Vant 4 + pxtorem 750 design width), matching Ave's own stack. Override Vant theme: `--van-primary-color:#558BED`, tabbar bg `#1D223D`.
- Build order: shell (header variants + tabbar + dialogs) → Home → Market (+Perps/Stocks/Signal header) → Token detail (K-line via lightweight-charts) → Follow/Me/Connect → remaining P1 → P2 stubs.
- Use mock data; public API not attempted. Implement "Trade → in-app dialog" globally as a single helper.
- Not captured: desktop `ave.ai` layout (redirects to mobile on mobile UA), logged-in states, `/signal` loaded data, `/pool`, `/check`, `/alert`, `/address`, `/balance`, `/notice`, `/plate` screenshots (text structure only).
