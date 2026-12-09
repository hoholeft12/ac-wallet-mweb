# AstraCore API — Overview (for H5 integration)

Source: `docs/api-raw/index.html` (UI by-page index) + `docs/api-raw/ws.html`, `auth.html`, `scan.html`, `trade.html`, `transfer.html`, `perp.html`, `flash.html`, `open-invite.html`; module docs in `docs/api-raw/modules/` (from `.../assets/docs/index.html`).
Online: by-page `https://fusionx-prod.s3.ap-northeast-1.amazonaws.com/assets/docs/ui/index.html` · by-module `https://fusionx-prod.s3.ap-northeast-1.amazonaws.com/assets/docs/index.html` (doc version tag `v=20261207b`).
Per-endpoint detail: [api-by-page.md](./api-by-page.md).

Doc conventions: fields are documented as JSON5 with `//` comments (not valid JSON, strip comments in real requests). Energy / points / launchpad / gas-station APIs are offline and intentionally absent.

---

## 1. Environments

| Env | HTTP | WebSocket |
|---|---|---|
| prod | `https://api.ququ.bid` | `wss://ws.ququ.bid/ws/` (trailing slash required) |
| test | `http://test-alb-225776467.ap-northeast-1.elb.amazonaws.com` (plain HTTP) | `ws://test-alb-225776467.ap-northeast-1.elb.amazonaws.com/ws/` (plain ws) |

- Production builds must point to prod; defaulting to test means plaintext HTTP.
- Business service listens on `:18100`; the K-line service is separate (`:18101`) but exposed through the same gateway as `GET /k-line` (compat: `GET /api/k-line`).
- `anubis` and `robinhood` chains are **test-only** (prod `/global.json` strips them).
- H5 share/registration links (`inviteid` is the invite-code param):
  - invite: `https://api.ququ.bid/h5/register?inviteid=<code>`
  - red packet: `https://api.ququ.bid/h5/register?inviteid=<code>&envelop_id=<no>` (when the packet is not linked to an invite: `?envelop_id=<no>` only)
  - Backend config keys: `z_configs.invite_page_host`, `invite_page_host_envelop`.
  - Deep-link files: `/.well-known/assetlinks.json` (Android), `/.well-known/apple-app-site-association` (iOS).
- Third-party `/open/invite/*` (server-to-server, HMAC signing, **never from browser/H5**) — see section 8. The raw `open-invite.html` contains **test** AK/SK; they are intentionally not copied here.

## 2. Common request headers

```json5
{
  "Authorization": "Bearer <access_token>",   // login state; market/content endpoints may omit it
  "X-Source": "web",                           // web | app | ios | android   (H5 → "web")
  "X-Device-ID": "0123456789abcdef0123456789abcdef" // 32-char hex device id
}
```
- `Content-Type: application/json` for bodies.
- `X-Device-ID` matters for auth: quick-created accounts without a password can re-login with `method=uid` only from the **same** `X-Device-ID`; a new device forces email-OTP instead of Google 2FA.
- No refresh-token flow is documented. `POST /user/login` returns `{ token, expired_at }`; use `DELETE /user/logout` to clear the device session.
- `/open/invite/*` does **not** use these headers (uses `X-App-Id/X-Timestamp/X-Nonce/X-Signature`, section 8).

## 3. Response envelope

All Business and K-line responses (success and failure) share one shape — **except** bare-JSON endpoints: `GET /global.json`, `GET /content/dapps`.

```json5
// success
{ "ok": true,  "data": { }, "error": null }
// failure
{ "ok": false, "data": null, "error": { "reason": "market.token_info", "message": "token not found" } } // message optional
```
- Branch on `error.reason` (machine code), use `message` only for debugging; check HTTP status **and** `ok`.
- Many writes return HTTP `201` on success (login, perp deposit, …).
- Special status: **HTTP 428 + `error.reason = account.2fa_required`** on email/UID login without a 2FA code — this is a prompt for a code (with metadata `{ otp, totp, force_otp }`), not a server error.
- Seen reasons: `account.not_exists`, `account.credential`, `account.no_binding_email`, `account.passkey_required`, `account.email_already_exists`, `account.invalid_referral_code`, `general.bad_request`, `swap.no_route_available`, `swap.amount_out_of_range`, `swap.quote_expired`. Open-invite reasons: `open.unauthorized`(401) `open.rate_limit`(429) `open.bad_request`(400) `open.user_not_found`(404) `open.user_unavailable`(403) `open.signature_invalid`(400) `open.code_invalid`(400) `open.code_taken`(409) `open.code_not_found`(404) `open.code_limit`(409) `open.token_bound`(409) `open.forbidden`(403) `open.rate_invalid`(400) `open.already_bound`(409) `open.bind_self`(400) `open.bind_cycle`(400).
- `GET /content/splash` returns `data: null` and `GET /app-version` returns `data: null` when nothing is configured (not an error).

## 4. Data conventions

- **Money / price / percent / amounts: strings** (parse as string/decimal; avoid JS float loss). Percent fields are percent numbers: `"2.15"` = +2.15%. Rates such as `rebate_*` / `point_invite_award` in `/app-configs` are fractions (`0.15` = 15%).
- Trade-order amounts: quote uses **minimal units** (`amount_in`, check `token_*_decimals`); order body `input_amount` is in **readable units**.
- Time: HTTP fields are RFC3339 (`2026-09-19T13:00:00Z`); K-line `datetime` and trade `tx_timestamp` are Unix **seconds**.
- Addresses: EVM lowercase; Solana Base58 as-is.
- Chain enum (`chain`): `solana`, `bsc`, `base`, `anubis` (test only), `robinhood` (test only). Trading/quote additionally lists `xone xlayer monad arbitrum`; open-invite accepts `solana ethereum bsc base anubis arbitrum robinhood polygon`. Supported chains for the UI are returned (ordered) by `GET /global.json` → `support_networks`; `GET /content/networks` follows the same order (anubis, bsc, robinhood, solana, base, then others by id).
- Token search/market IDs are `(chain, address)` pairs; path form `/token/:chain/:address`.
- K-line `interval`: `1s 30s 1m 5m 15m 30m 1h 2h 4h 6h 8h 1d 3d 1w`; WS kline topic keys: `1s 30s 1m 5m 15m 30m 1h 4h 1d`.
- Board `period`: `1m 5m 1h 6h 24h`.

## 5. Pagination

```json5
// request Query (most list endpoints)
{ "offset": 0,   // PAGE INDEX starting at 0 — NOT a skip count. rows skipped = offset * limit
  "limit": 20 }  // 1~100, default 10
// response data
{ "total": 1035, "list": [] }
```
- Watch out: `offset` is a page number. `GET /board/meme` uses the same convention with `limit` 1~100.
- Some endpoints are not paginated and return arrays directly (e.g. `/content/home-navs`, `/content/banners`, `/v2/board/tabs`, `/native-coin-info`).

## 6. API call chains (flows)

**App/H5 cold start & Home** (all public unless noted)
1. `GET /global.json` → `support_networks`, `meme_protocols` (+ per-protocol WS `topics`), hot-update domains.
2. `GET /content/splash`, `GET /app-version?platform=`, `GET /app-configs`, `GET /content/networks`.
3. Home body: `GET /content/home-navs` · `GET /content/banners?category=home&language=` · `GET /board/meme/summary` · `GET /v2/board/tabs?chain=` → `GET /board?name=<tab.name>&chain=&period=&sort_field=&offset=&limit=` (`/board/us-stocks` for stocks tab).
4. Logged-in extras: `GET /user/bootstrap` (profile, unread, 2FA flags) · `GET /user/token-favorite` · `perp_usdc` appears in `/board/meme/summary` when `Authorization` is sent.

**Login**
- Email/UID: `POST /user/login/exists` → `POST /user/login` (`method=password|uid`). If HTTP 428 `account.2fa_required` → send email code via `POST /common/send_verify` (`source=login`) or use TOTP → re-call `POST /user/login` with `two_factor_method` (`otp|totp`) + `two_factor` → `{ token, expired_at }` → `GET /user/bootstrap`.
- Wallet: `POST /user/wallet/nonce` → sign message → `POST /user/login` (`method=wallet`, `chain`, `address`, `message`, `credential`=signature; no 2FA) or `POST /user/register/wallet`.
- Register (email): `POST /common/send_verify` (`source=register`) → `POST /common/check_verify` → `POST /user/register` (optional `inviteid`/`envelop_no`). Quick account: `POST /user/register/quick`.

**Token detail**
1. `GET /token/:chain/:address` → data incl. `topics` (WS channel names — subscribe verbatim), `inner_pool`/`outer_pool`, `windows`.
2. `GET /k-line?token_address&chain_name&end_time&limit&interval[&pools=inner,outer]` (newest first).
3. `GET /token/:chain/:address/transactions|holders|pools|smart-transactions`; favorite via `GET|POST|DELETE /user/token-favorite/:chain/:address`.
4. WS: subscribe `topics.price_info`, `topics.kline[interval]`, `topics.transaction` (+ optional `topics.native_price`); on interval switch unsubscribe old kline topic, subscribe new.

**Spot trade**: `GET /trade/setting` → `GET /trade/quote/order` (preview, login) → `POST /v2/trade/order` (with `security_password` **or** `security_ticket` when the "trade" scene is on) → `GET /trade/order[/:id]` / `DELETE /trade/order/:id`. Limit orders need `trigger_price` + `condition`; market orders omit `condition`. `type`: 0 limit buy / 1 limit sell / 2 market buy / 3 market sell. Optional `follow_up_orders` (TP/SL) follow buy orders. Gas helper: `GET /trade/gas/:type`; native prices: `GET /native-coin-info`, `GET /token/:chain/native`.

**Flash swap / bridge**: `GET /swap/chains` → `GET /swap/preview` (cached 30 s, returns `preview_id`) → `POST /swap/execute` (`preview_id`, scene `trade` security) → poll `GET /swap/:swap_id` / `GET /swap/records`. Separate cross-chain family: `/biz/bridge/*` + `GET /trade/quote/bridge`.

**Perp funding**: `GET /trade/perp/transfer` (params: Arbitrum USDC, balances, min/fee, `activated`) → `POST /trade/perp/deposit` (min 5.2 USDC, fee 1.2) or `POST /trade/perp/withdrawal` (scene `withdraw`) → poll `GET /trade/perp/transfers/:id` (`EXECUTING` → `EXECUTED|FAILED`). Deposits cannot repeat within ~3 min (`deposit in progress`). Perp orders: `POST|PUT|DELETE /trade/perp`, leverage/margin via `/trade/perp/leverage`, `/trade/perp/margin/*`; positions `GET /user/positions`.

**Withdraw/transfer**: `POST /trade/transfer` always needs Google TOTP (`two_factor_method=totp`) + (scene `withdraw`) `security_password|security_ticket`.

**Scan-chain (meme)**: `GET /global.json` (`meme_protocols[chain][]`) → `GET /board/meme?protocol=<p1,p2>&chain=&begin_bounding_curve&end_bounding_curve&offset&limit` per tab (newly 0–50 / about_filled 50–99.99 / filled 100–100; protocols may be comma-joined only within the same chain) → WS `topics.pair_create` + `topics.meme_board`.

**Invite / red packet**: `GET /biz/rebate*` family and `/biz/envelop/*`; shared links in section 1; registration reads `inviteid` and `envelop_id`/`envelop_no`.

**Security tickets**: sensitive actions accept either `security_password` or a 60-second one-time `security_ticket` (scene `trade` or `withdraw`; defined in the account module's "biometric" docs under `docs/api-raw/modules/account.html`).

## 7. WebSocket

- URL: prod `wss://ws.ququ.bid/ws/`, test `ws://test-alb-…/ws/` — keep trailing `/`.
- Anonymous allowed for token-detail and scan-chain market data. Optional auth: header `Authorization: Bearer …` + `X-Source`, **or** query `?auth=<token>&source=web`.
- Heartbeat: standard WS ping/pong (server pings ~10 s; disconnect after 60 s of no data). Send queue full → new messages dropped (no disconnect). **After reconnect (or login/logout rebuild) all subscriptions are lost → resubscribe.**
- Envelope (both directions):
```json5
{ "id": "<uuid v7>", "type": "subscribe|unsubscribe|batch|event|ack|error",
  "topic": "price_bsc_0x...", "timestamp": "RFC3339", "payload": {} }
```
- Subscribe: `{id, type:"subscribe", topic, timestamp}`; unsubscribe likewise; `batch`: `payload` is an array of sub-messages (each with `id/type/topic`). Server replies `ack` with same `id`; pushes use `type:"event"`.
- **Channel names must be taken from REST (`topics`), never hand-built.**
- Token-detail topics (from `GET /token/:chain/:address` → `topics`):
  - `price_info` → `price_{chain}_{address}` (80 ms coalesced; also used for BNB/SOL, payload `{chain,address,pool_address,price,timestamp}`)
  - `transaction` → `transaction_{token}` (payload: `id` hash, `type` Buy|Sell|Swap, `trader_address`, base/quote amounts, `usd_amount`, `explorer_url`, …)
  - `kline[interval]` → `kline_{interval}_{token}` (token address, not pool; same candle pushed repeatedly → overwrite by `datetime+interval`; payload `{datetime,interval,open,high,low,close,vol,base_token_vol,quote_token_vol}`)
  - `native_price` → fixed `native_price` (global broadcast `{chain,price,pool_address,timestamp}`)
- Scan-chain topics (from `GET /global.json` → `meme_protocols[chain][].topics`; `protocol` must match exactly, e.g. `pump.fun`, `four.meme`):
  - `pair_create_{protocol}` (only fresh coins, <~3 min old; initial stats 0)
  - `meme_board_{chain}_{protocol}` (recommended) and legacy `pair_update_{protocol}` (same payload, ~30 ms coalesced): `{chain,protocol,address,tx_count,volume,volume_usd,holders,market_cap,bonding_curve}`; move rows between tabs when progress crosses 50 / 100.

## 8. Open-invite (third-party, server-side only)

- Base: prod `https://api.ququ.bid`, path prefix `/open/invite/*`. Same `{ok,data,error}` envelope. Limit 120 req/min per app.
- Headers: `X-App-Id`, `X-Timestamp` (Unix s, ±5 min), `X-Nonce` (8–64 chars, unique within 5 min), `X-Signature` = hex(HMAC_SHA256(secret, canonical)).
- `canonical` = `METHOD\nPATH\nRAW_QUERY\nTIMESTAMP\nNONCE\nSHA256_HEX(BODY)` (empty query → empty line; empty body hash `e3b0c442…b855`).
- Secrets stay on the partner server — never in H5/App.

## 9. Page / doc coverage

19 UI pages (17 UI pages in the doc nav + 三方邀请 + 实时推送): 登录注册, 首页, 搜索, 代币详情, 扫链, AI 信号, 聪明钱, 交易, 闪兑, 划转, 资产, 邀请, 红包, 消息, 合约, 交易大赛, 奖励活动, 三方邀请, 实时推送.
Module docs (`docs/api-raw/modules/`): home, token-detail, scan-chain, ai, trade, account, open-invite, activity, websocket, **admin** (back-office CMS API, not for H5; ops config like banners/navs/dapps/protocols/versions is changed there without app release).
Downloaded-file notes: stray 263-byte AccessDenied stubs (`swap.html`, `envelop.html`, `contest.html`, `reward.html`) are not real doc pages and were removed; `modules/index.html` is the module-docs overview.
