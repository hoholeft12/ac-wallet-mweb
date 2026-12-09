# Assets (资产) tab — implementation & review notes

Reference: Flutter `features/portfolio/presentation/portfolio_page.dart`, API `docs/api-raw/assets.html`, `auth.html`.
Screenshots (dark, 390 wide, `browser_take_screenshot`):
`docs/screenshots/assets-h5.png` (logged-in, 代币 tab), `assets-positions-h5.png` (仓位 tab), `assets-guest-h5.png` (guest).
Logged-in shots were taken with an XHR mock (temporary script, removed) because no real test account was created.

## What was built

| File | Purpose |
|---|---|
| `src/views/Assets.vue` | Rewritten. Guest + logged-in layouts, pull-to-refresh |
| `src/components/assets/AssetRow.vue` | Token row (token / position mode), chain badge, 高风险 tag, hide-balance |
| `src/components/assets/AssetsCurve.vue` | Tiny SVG 24h curve (toggle by tapping the 今日 row, like Flutter) |
| `src/api/assets.js` | `getWallets`, `createWallet`, `renameWallet`, `getBalances`, `getPositions`, `getCurveRecords`, `getUserControls` |
| `src/api/auth.js` | `login`, `loginExists`, `sendVerifyCode`, `quickRegister`, `bootstrap`, `logout`, helpers (`isTwoFactorRequired`) |
| `src/views/Login.vue` + route `/login` | Email + password → `POST /user/login`; handles HTTP 428 `account.2fa_required` (email OTP via `/common/send_verify`); "快速创建钱包" → `POST /user/register/quick` |
| `src/utils/format.js` | + `formatAssetUsd`, `formatSignedUsd` |
| `src/router/index.js` | + `/login` (hideTabBar) — only change outside Assets |

Token persistence: `localStorage.token` via `setToken` in `request.js` (login/quickRegister write it; 401 clears it; `logout()` always clears).

## Behaviour

- **Guest** (no `token`): `$0.00`, hint "登录后查看…", action balls toast 请先登录, CTA card → `/login?redirect=/assets`. No assets API is called.
- **Logged in**: parallel `GET /user/balances`, `/user/positions`, `/wallet`, `/user/assets/curve/records` (last 24h, ms) — `silent` so failures don't spam toasts.
- Total = sum of `wallet.total` in scope; 今日 change = `total - curve[0].amount` (Flutter `portfolioChangeFromCurve`), `--` when a chain/group filter is active (curve is account-wide).
- Tabs 代币 | 仓位; 仓位 rows show holding USD + unrealized PnL (`unrealized_pnl[_percent]`) and avg cost.
- Filters: 隐藏小额 (<$1), search toggle (symbol/name/address), network sheet (globe button, chains derived from balances), wallet switcher = action sheet stub (single group today; selection only filters locally), hide-balance eye, copy address.
- Row tap → `/token/:chain/:address` (toast if address missing). `is_hidden` tokens are dropped from the list; zero-amount tokens are dropped on 代币 tab.
- 发送 / 接收 / 合约账户 / 历史: toast "功能开发中" (no screens yet).

## Deviations / decisions

1. **Curve path**: task text says `curve-records`; `assets.html` documents `GET /user/assets/curve/records` — doc path used. Flutter sends only `startTime`/`endTime`; same here.
2. `GET /biz/uc` (`block_trade`) wrapper exists but is **not wired** (Trade tab is being built in parallel; hiding trade entries belongs there).
3. Unauthenticated calls to these endpoints return HTTP 400 `can not resolve header 'Authorization'` (not 401) — hence the client-side token gate. An *invalid/expired* token → 401 → `request.js` clears it and the page falls back to guest with a toast.
4. Login 2FA: when the server asks, we auto-send an email OTP and use `two_factor_method=otp`; Google-authenticator-only accounts (`otp=false`) send `totp`. Email-code login for accounts that already bound TOTP and want to choose is not offered.
5. Real login / quick-create / 2FA flows were **not** exercised against `api.ququ.bid` (would create real accounts); verified via build + UI render only.

## Backlog (priority order)

1. Verify with a real account: balance shape, native token `address` value (docs say "链配置地址"; `/token/:chain/:address` may 404 for native), `data: null` curve.
2. Native token / `0x0` rows: map to a wrapped-token detail or disable tap.
3. Wire `/biz/uc` `block_trade`; wire 发送/接收/合约账户/历史 once screens exist (Trade owner for contract account).
4. Real wallet switcher (`PATCH /wallet/:id` rename, create wallet via `createWallet` from the empty state) — API helpers already exist.
5. Chain badge only covers 8 chains (`utils/chain.js`) — tokens on other chains show no badge (same gap as Home).
6. Chain-filtered change % (needs per-chain curve or client-side recompute).
7. Live price push (WS) + 20s silent refresh as in Flutter; currently pull-to-refresh and re-entry only. `activated()` hook is a no-op unless the layout adds `keep-alive` — add it (or re-sync in `beforeRouteEnter`) so returning from `/login` without redirect refreshes.
8. Token management page (`+` add / 隐藏代币), "绑定邮箱" card (needs `bootstrap().profile.email_bound`), avatar → profile, brand pull-to-refresh.
9. Registration with email + captcha (`/user/register`, `challenge`), forgot password, wallet/passkey login — out of scope for the placeholder.
10. Light theme tokens (dark-only like the rest of the app).
