# Signal tab (信号) — H5 vs Flutter review notes

Reference: Flutter `features/signal/presentation/{signal_page,scan_chain_panel}.dart`, API docs `scan.html` / `ai.html` / `smart.html`.
Screenshot: `docs/screenshots/signal-scan-h5.png` (390 wide, dark, SOL / 新代币).

## Implemented

- `src/views/Signal.vue` — sticky section tabs 市场 | 扫链 | 合约, default 扫链, `?section=market|scan|contract` deep link. Opened sections stay mounted (scan chain / tab / launchpad / list survive switching). 合约 = “合约开发中” placeholder.
- `src/api/scan.js` — `getGlobalConfig` (`GET /global.json`, bare JSON, no `{ok,data}` envelope), `getMemeBoard` (`GET /board/meme`, always `trench=1` like Flutter), `MEME_TABS`, re-export of `getMemeSummary`.
- `src/api/signal.js` — `getResonance` (`/tools/resonance`), `getSmartSignal` (`/tools/signal`).
- Scan panel (`components/signal/ScanChainPanel.vue`, `ScanTokenCard.vue`): Flutter mobile layout = single list + sub-tabs 新代币 / 即将发行 / 已迁移 (progress buckets 0–50 / 50–99.99 / 100), chain pill + sheet (order from `support_networks`, only chains with enabled protocols), launchpad multi-select sheet (empty = all, per-chain memory, comma-joined `protocol`, `chain` always sent so Robinhood `flap` is correct), listen toggle, preset pill, pull-to-refresh, infinite scroll (`offset` = item offset), skeleton / empty / error states.
- Card: bonding-curve frame + % badge + protocol badge, symbol/name/copy, MC, age (live), holders ▲Δ1h, TX + buy/sell bar, V, Dev status/% + 发N (red ≥20) + socials, F price + 5m (新代币) / 1h change, bottom chips Top10 / sniper / bundle / insider (red ≥30%), tax (red ≥10% or `swap_fee_high`) + 高税 tag, hard security hits, 交易 button. Row tap → `/token/:chain/:address`.
- 市场: 3 entry chips + reused `HomeBoardPanel` (new `stickyTop` prop, default 110 so Home is unchanged). 信号共振 / 聪明钱 open a bottom sheet with a basic list from `/tools/resonance` and `/tools/signal` (chain chips SOL/BSC/Base); tapping a row opens token detail.

## Gaps vs Flutter

1. **No realtime WebSocket.** Flutter subscribes `trench_<chain>` (new coin insert, patch, move between buckets) and re-fills. H5 polls the HTTP list every 6 s (silent, keeps row count ≤100) while the 扫链 section is active, the page is visible and 监听 is on. `pair_create` / `meme_board_*` topics from `scan.html` are not wired; new coins can lag ~6 s + server cache (15 s).
2. **交易 button / 交易预设 pill are stubs** (toast). Flutter quick-buy (`scanQuickBuy`, preset editor, `/settings/trade-presets`, filter icon) not implemented; needs login + trade API.
3. **Long-press trench sheet** (full windows / risk breakdown) missing; “all 8 security items passed” green shield missing (only hard-risk red chips shown).
4. **Icons are simplified inline SVGs** (holder, dev, top10, sniper, bundle, insider, shield, tax, X/web/telegram). Flutter uses Figma assets; TikTok / YouTube / Instagram social icons and `progress.svg` badge art not ported. Chain badge falls back to nothing for chains without a local PNG (Home backlog #1).
5. **Layout fidelity:** Flutter uses `FittedBox(scaleDown)` + measured text widths to drop elements on narrow screens; H5 uses flex + ellipsis/clipping (row 3 socials/dev can clip on 360px). Ring progress start offset (72 %) approximated with SVG `pathLength`; not pixel-verified against Flutter.
6. **Protocol badge** shows blank when the logo URL fails (no letter fallback after load error, only when URL missing). Launchpad logo stack shows grey dots until images load.
7. **市场 section is not Flutter-complete:** Flutter has no preview sheets; entries push `/signal/resonance`, `/signal/smart-money`, `/us-stocks` pages (not in H5 router). H5 sheets are basic lists (no sparkline `closes`, no buy/sell ratio, no follow, no detail). 美股 shows a toast. Flutter’s `showContractTab` board tab is not included. Market has no pull-to-refresh.
8. **Contract section** is a placeholder (Flutter reuses the board with `contractOnly`).
9. Dev-mode `hideTrade` variant, guide overlays (`runScanChainGuidesIfNeeded`), TickerMode pause semantics, and light theme are not handled.
10. API note: `GET /board/meme` docs don’t list `trench`, but the live server honours `trench=1` (verified through the dev proxy); direct calls without `X-Device-ID` (32 hex) are rejected.
