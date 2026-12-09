# H5 Home vs Flutter AstraCore — Visual QA punch list

Reference: `docs/flutter-home-ui-spec.md` (Flutter wins over Ave web screenshots).
Baseline: `docs/screenshots/home-h5.png` (dark, 390 wide). Fresh captures after fixes: `home-review-top.png`, `home-review-board.png` (390×844 viewport, dark).
Units below are 375-design px; the H5 source uses 750-design px (×2, `rootValue 75`).

## Verified OK (no action)

Section order (top bar → search → wallet → quick nav → banner → scan/contract cards → board), page margin 16, block gap 16, top bar 55 / padding-x 20, search bar 34 high, quick-nav 44×44 r8 / 10px label, banner 84 r12 with 8×4 dots, scan/contract cards (r12, gap 12, min-h 145, avatar overlap 17), board tab 16/600 with 16×3 indicator, chain chips (24 high, r4, gap 4), token row paddings (10/16), 28 avatar + 12 chain badge, 60×24 r4 change block with white 12/500 text, colours (`#03C376` / `#FA5151`, bg tokens).

## Fixed in this pass

| # | Item | Files |
|---|---|---|
| F1 | Bottom bar was a full-width Vant tabbar with Vant font icons. Replaced with the floating capsule from §1: 16 side inset, 50 high, r999, `bg.secondary` @80% + blur, 1px `#333` border, shadow `l`, padding-x 24, Flutter nav SVGs (selected = green, unselected = grey), 20 icon + 4 gap + 10px label (500 white when active, 400 `#8C8C8C` otherwise). | `src/components/TabBar.vue`, `src/assets/images/nav/*.svg` (new) |
| F2 | Scroll inset for the floating bar was 50 → now 56 (`appBottomBarScrollInset`), so the last row is not covered. | `src/assets/style/variables.scss` (`--tabbar-height`) |
| F3 | Wallet copy icon sat next to the chevron; Flutter pins it to the far right of row 1 (with 8 hit-slop). | `src/components/home/HomeWalletCard.vue` |
| F4 | Scan card "24h 最高 +x%" was ellipsized (`+15,556.93…`) for wide values; Flutter uses `FittedBox(scaleDown)`. Now scales down to fit. | `src/components/home/HomeScanCards.vue` |

## Remaining backlog (priority order, max 10)

1. **Chain badge coverage** — `chainIcon()` only knows 8 chains (anubis, arbitrum, base, bsc, eth, polygon, robinhood, solana). Tokens on any other chain get no badge at all. Add the remaining chain logos or a text/initial fallback. `src/utils/chain.js`, `src/components/home/TokenRow.vue`.
2. **Period button icon** — spec uses a 10px sort icon after the period label; H5 uses a solid caret triangle. `HomeBoardPanel.vue` (`&__period-caret`).
3. **Sort arrows geometry** — spec: two 6×6 triangles in a 6×16 box (top 2.2 / 7.8); H5 uses 6-wide × 4-tall triangles in 6×16. Slightly flat. `HomeBoardPanel.vue` (`.sort-arrows`).
4. **Header "涨跌幅" column alignment** — spec has a fixed 60-wide column above the change block; H5 uses margin-left only, so header text is right-aligned to the edge but not centred over the 60px badge. `HomeBoardPanel.vue` (`&__col--change`).
5. **Today change colour for zero / negative with `-$`** — Flutter derives sign from string prefix `-`; H5 `changeUp` test uses `changeUsd || changePercent`, which can misjudge `0` vs negative percent. `HomeWalletCard.vue`.
6. **Light theme** — spec defines light + dark tokens; H5 is dark-only (`variables.scss`, `TabBar`, `HomeBoardPanel` fade gradient hard-codes `rgba(17,17,17)`). Fine while product is dark-only; hard-coded colours need tokens before any light mode.
7. **Brand pull-to-refresh** — spec: "dot-grid" header image, trigger 170. H5 uses default Vant refresh. `Home.vue`.
8. **Top bar notifications / avatar** — avatar should open `/profile`, bell `/messages`; currently both toast "请先登录". `Home.vue`.
9. **Hide-trade variant** — `hideTrade` (only 首页/信号 tabs, no wallet block, no contract card) is not implemented in `TabBar.vue` / `Home.vue`.
10. **Tab bar active icon animation** — Flutter plays a one-shot Lottie on select; H5 swaps the SVG instantly (acceptable, low priority).

## Notes

- The CDP `Page.captureScreenshot` path produced tiled/garbled output under mobile emulation in the Cursor browser; screenshots were taken with `browser_take_screenshot`, which crops the pane to ≈390×720 CSS px, so the floating bar sits just below the fold in `home-review-top.png` (verified separately at 390×716).
- Search bar navigation to `#/search` occasionally triggered after reload in the embedded browser (tap synthesised by the tool); not a page bug.
