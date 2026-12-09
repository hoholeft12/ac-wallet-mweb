# Trade（交易）H5 Review Notes

Screenshot: `docs/screenshots/trade-h5.png` (390×700, guest, BSC BNB, 100 USDT entered)

## What ships

| Area | Behavior |
|---|---|
| Top tabs | 现货 / 合约 / 闪兑，`?tab=spot|perp|swap`. A tab stays mounted after its first open, the same way the Signal page works. |
| Pair source | `?chain=&address=` first, then the last pair (`localStorage.trade_pair`), then WBNB on BSC (`0xbb4c…095c`). |
| Pair picker | Bottom sheet with 主流 (`/board name=Major`) and 热门 (`name=Hot`) lists, plus debounced `/search`. Picking a token replaces the route query. |
| Spot form | Buy/sell pill, 市价单 (market only), pay/receive currency sheet (chain stables + native, excluding the traded token), amount input capped at the input token's decimals, % chips (25/50/75/全部), 可用, 预计得到, submit button, and 滑点/费率/Gas chips. |
| Market side | 市值 / 24h额 / 流动性 / 持有人, price + 24h change, 9-row recent-trade tape (`/token/:chain/:addr/transactions`). Price and tape refresh every 10s while the tab is visible. |
| Quote card | Guest: a local estimate from USD prices (`amount × inPrice / outPrice × (1 − fee)`, minimum after 5% slippage). Logged in: `GET /trade/quote/order`, debounced 500ms, and the card shows 实时报价. If the quote fails, it falls back to the estimate. |
| Submit | Guest: toast + jump `/login?redirect=当前交易 URL`. Logged in: confirm dialog, then `POST /v2/trade/order` (type 2/3 market, `trigger_price` = current price, `sell_all` when 全部 is used to sell). |
| Orders | 当前委托 (status 0,1,6) and 历史委托 (2,3,4,5), with 只看当前代币 and 撤单 for PENDING/TRIGGERED orders. Guests see 登录后查看委托. |
| 合约 | Placeholder (合约开发中) styled like Signal's, with a 先去现货交易 link. |
| 闪兑 | Chains and tokens from `/swap/chains`, from/to chain and token sheets, flip button, USD equivalents. Guest: estimate with a 0.3% fee. Logged in: `/swap/preview` (debounced, with `error.reason` mapped to Chinese), then confirm, then `/swap/execute`. |
| TokenDetail | 买入/卖出 → `/trade?tab=spot&chain=&address=&side=buy|sell`. |

## API notes (verified against api.ququ.bid)

- No login needed: `/native-coin-info`, `/swap/chains`, `/token/:chain/native`, `/trade/gas/:type`.
- Login required (`can not resolve header 'Authorization'`): `/trade/quote/order`, `/swap/preview`, `/trade/setting`, `/trade/order`, `/wallet`, `/user/balances`.
- The gas endpoint is `GET /trade/gas/:type` per trade.html. There is no `/trade/gas-type`, so `getGasPrice(type)` wraps the documented path.
- Requests need a 32-hex `X-Device-ID`. Any other format returns `invalid header 'X-Source'`, which is misleading. `request.js` already handles this.
- Native pay asset mint: EVM uses the zero address and Solana uses wSOL, matching Flutter `spot_quote_mint.dart`. Anubis' native DAI is an ERC20 (contract from native-coin-info).

## Gaps / follow-ups

1. **The logged-in path is untested end to end.** `/login` exists (email + 快速创建钱包), but quote/order/balances/swap execute still need a real account token to verify.
2. **Security password / ticket.** Orders and swap execute need `security_password` or `security_ticket` when the trade scene is on. Right now the server error is just toasted. Next step: a password sheet triggered by that error reason.
3. **Limit orders and TP/SL.** Only market orders are supported. 限价 needs `trigger_price` + `condition`; `follow_up_orders` (止盈止损) isn't built.
4. **Trade presets.** `/trade/setting` is wrapped but not read. Slippage is fixed at 5%, and there's no MEV/priority-fee UI or one-click 快捷金额 slots.
5. **Gas reserve.** Buying with 100% of native balance doesn't hold back gas. Flutter's `spotBuyGasPrecheck` still needs porting.
6. **Insufficient balance state.** The button doesn't switch to “余额不足 / 充值”, and min-unit checks are missing (Flutter 飞书 #9/#12).
7. **Holdings tab.** Flutter has 持仓 | 委托 | 历史. H5 only has the two order tabs; 持仓 needs `/user/balances` positions.
8. **Order list.** No pagination (first 20 only) and no order detail page. History doesn't show executed price or gas.
9. **Swap.** No history entry (Flutter has an orders icon top-right → `/portfolio/history?type=swap`). The 30s preview isn't auto-refreshed after `expires_at`, there's no bridge selection, and `whitelist` chains aren't handled specially.
10. **Realtime.** The tape and price poll every 10s. They should move to the WS token topic used by TokenDetail.
11. **K-line.** The chart icon opens TokenDetail. Flutter's pull-down K-line on the trade page isn't built.
12. **Perp tab.** Placeholder only (needs `perp.html` + Hyperliquid data).
