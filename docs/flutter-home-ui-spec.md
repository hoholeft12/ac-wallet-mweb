# AstraCore Flutter 首页 → H5 UI/UX 规格

来源：`/Users/yylc/Desktop/webpro/crypto_exchange_wallet/module/lib/`（Flutter，1:1 设计源，Ave 风格）。
所有尺寸为 **375 设计稿 px**（Flutter 里写作 `.w/.h/.r/.sp`）。H5 用 `px → rem`（设计宽 375）等比缩放即可。

---

## 0. 全局基准

| 项 | 值 | 出处 |
|---|---|---|
| ScreenUtil designSize | **375 × 812**（`AppSizeConfig.defaultDesignSize`） | `app/theme/app_size_config.dart` |
| 平板（shortestSide ≥ 600） | 设计尺寸 = 屏幕/1.35，即缩放上限 ≈ 1.35× | 同上 |
| ScreenUtilInit | `minTextAdapt: true, splitScreenMode: true` | `app/crypto_exchange_wallet_app.dart:130` |
| `.w` | `px × 屏宽/375` | |
| `.h` | `px × 屏高/812`（H5 建议 **统一用宽度比例**，避免高度拉伸） | |
| `.r` | `min(w,h)` 比例（方形元素） | |
| `.sp` | 字号随宽度缩放 | |
| 页面左右边距 | **16**（`AppSpacing.s16`；`AppGrid.mobileMargin`），内容宽 343 @375 | `tokens/app_grid.dart` |
| 字体 | `Inter`，CJK 回退 `HarmonyOS Sans SC`；weight 400/500/600(→700) | `tokens/app_typography.dart` |
| 主题 | 同时有 light / dark（`AppColors.light/dark`），下文 hex 同时给出 |

---

## 1. 底部 Tab（`app_nav_bar.dart` / `home_shell.dart`）

顺序（`AppBottomBar.destinationIds = ['home','signal','trade','portfolio']`）：

| idx | id | 中文 `app_zh.arb` | English `app_en.arb` | 图标 |
|---|---|---|---|---|
| 0 | home | 首页 `navHome` | Home | `nav/home_{selected,unselected}[_dark].svg`（选中播放一次 Lottie 并停末帧） |
| 1 | signal | 信号 `navSignal` | Signals | `signal_*.svg` |
| 2 | trade | 交易 `navTrade` | Trade | `trade_*.svg` |
| 3 | portfolio | 资产 `navPortfolio` | Assets | `wallet_*.svg` |

**隐藏规则**：`shouldHideTradeProvider == true`（服务端 `block_trade` 且本机未装目标交易 App）时只显示 **首页 / 信号** 两项；若当前 index>1 强制回 0。

### 底栏视觉：悬浮胶囊（不是通栏）
- 位置：悬浮在内容之上（`Scaffold.extendBody`），左右外边距 **16**，距底部仅 safe-area（`kAppBottomBarBottomGap(24) - 24 = 0` 额外间距）。
- 胶囊高 **50**，圆角 **999（full）**，水平内边距 **24**，项间距 **30**，项等分（`Expanded`）。
- 背景：`bg.secondary` @ **80% 透明**（light `#F7F7F7`cc / dark `#1E1E1E`cc）+ **backdrop blur σ=2.5**。
- 边框 1px：light `#FFFFFF`，dark `#333333`（`border.subtle`）。
- 阴影 `AppShadows.l`：`0 6px 30px 5px rgba(71,85,105,.10)`（`#475569` @ 0x1a≈10.2%）。
- 单项：图标盒 **20×20** + 间距 **4** + 文案；文案 10px/14 line-height，选中 `text10Medium`(500) 色 `text.primary`，未选中 `text10Regular`(400) 色 `text.tertiary`（light `#8C8C8C`）。
- 触觉：切换 Tab 时 `AppHaptics.selection()`。
- 列表底部留白 `appBottomBarScrollInset = 50 + safeBottom + 6`（≈ 56 + safe-area）。

---

## 2. 首页纵向结构（`home_page.dart`）

整页是一个 `AppStickyRefreshView`（`CustomScrollView` 逻辑）：**顶栏 pinned → header（随页滚走）→ 榜单吸顶栏 sticky → 榜单行**。页面背景 `bg.primary`；整屏铺到 y=0，安全区高度并入顶栏。

自上而下顺序：

| # | 区块 | 高度 / 间距 | 说明 |
|---|---|---|---|
| 1 | **顶栏 `_HomeTopBar`**（pinned，吸顶，实底 `bg.primary`） | 内容 **55** + 状态栏 inset；左右 padding **20** | 左：头像 28×28（→`/profile`）；中：DEX/WEB3 切换 `ProductModeTabs`（宽 132，高 30，屏幕居中）；右：通知铃 34×34 容器 + 20 图标，未读红点 6×6 `brand.red`，位置 top5/right5（→`/messages`） |
| 2 | **搜索条 `_HomeSearchBar`** | 外 padding `16 / 7 / 16 / 7`，条高 **34**，圆角 full | 背景 `bg.secondary`，内 padding-x 12；左搜索图标 20 + gap 6 + 占位字 14px `text.tertiary`（文案 搜索代币 / Search tokens）；整条点击 → `/search` |
| 3 | **钱包总览 `_WalletOverview`**（`!hideTrade` 才显示） | 见 §5.1 | 钱包名 + 复制；总资产大数字 + 「接收」按钮；今日涨跌 |
| 4 | gap | **16** | |
| 5 | **金刚区 `_QuickActions`** | 左右 16；最多 **5** 个 | 见 §5.4 |
| 6 | gap | **16** | |
| 7 | **Banner `_HomeBanner`**（有数据才显示） | 高 **84**，左右 16，圆角 **12** | 自动轮播、指示点（§6） |
| 8 | gap | **16** | |
| 9 | **扫链 + 合约账户双卡 `_HomeWidgets`** | 左右 16，两卡间距 **12**，各占半宽，min-height **145** | 见 §5.3。`hideTrade` 时合约卡位置留空（扫链卡仍半宽） |
| 10 | gap | **16** | |
| 11 | **榜单吸顶栏 `HomeBoardStickyBar`**（滚过 header 后 pin 在顶栏下方） | 顶 padding 8 + 一级 Tab 44 + 二级筛选 44 + 表头行 ≥32 | 背景 `bg.primary` |
| 12 | **榜单行 `HomeBoardTokenRow`** … 上拉加载更多 | 行 padding 上下 10、左右 16 | §5.1 |
| 13 | 列表底部留白 | ≈56 + safe-area | 避免被悬浮底栏遮挡 |

无金刚区数据且在加载 → 骨架（5 个 44×44 圆角 8 方块 + 36×10 文案条）；Banner 加载 → 84 高 r12 骨架。

> 没有单独的「钱包卡」背景：钱包总览是**无卡片底色**的纯排版块（直接坐在 `bg.primary` 上），不是 Ave 式彩色卡。

---

## 3. 颜色 Token（`app_palette.dart` + `app_colors.dart`）

### 3.1 语义色（light / dark）

| Token | Light | Dark |
|---|---|---|
| `bg.primary`（页面背景） | `#FFFFFF` | `#111111` |
| `bg.secondary`（搜索条、卡片、金刚底、Tab 底） | `#F7F7F7` | `#1E1E1E` |
| `bg.tertiary`（「永续」小标签底） | `#EDEDED` | `#272727` |
| `bg.disable`（Banner 未选中点、无涨跌占位） | `#E5E5E5` | `#333333` |
| `bg.brand` | `#F0FCF6` | `#0D3F2A` |
| `bg.inversePrimary` | `#111111` | `#FFFFFF` |
| `text.primary` | `#111111` | `#FFFFFF` |
| `text.secondary` | `#666666` | `#B2B2B2` |
| `text.tertiary` | `#8C8C8C` | `#8C8C8C` |
| `text.disable` | `#B2B2B2` | `#333333` |
| `text.inversePrimary` | `#FFFFFF` | `#111111` |
| `text.success` | `#249D68` | `#6DDDA9` |
| `text.error` | `#FA5151` | `#FA5151` |
| `text.warning` | `#FA9D3B` | `#C87D2F` |
| `border.gutter` | `#F7F7F7` | `#272727` |
| `border.subtle` | `#EDEDED` | `#333333` |
| `border.strong` | `#E5E5E5` | `#4C4C4C` |
| `border.input` | `#D9D9D9` | `#666666` |
| `layer.card` / `layer.modal` | `#FFFFFF` | `#272727` / `#1E1E1E` |
| `layer.bg` | `#EDEDED` | `#111111` |
| `layer.active` | `#DCF8EA` | `#0D3F2A` |
| `link.normal` | `#576B95` | `#7D90A9` |
| `white` / `black` | `#FFFFFF` / `#111111` | 同 |

### 3.2 涨跌 / 品牌色（**绿涨红跌**）

| 用途 | Token | Hex |
|---|---|---|
| **涨 / 正 / 品牌主色 / accent**（`colors.positive` = `brand.primary`） | `primary6` | **`#03C376`**（两主题一致，与 K 线同色） |
| 品牌主色按下 | `primary7` | `#2EBB7C` |
| 品牌主色禁用 | `primary3` (light) / `primary10` (dark) | `#C4F2DB` / `#155F40` |
| **跌 / 负 / 错误 / 未读红点**（`colors.negative` = `brand.red`） | `red6` | **`#FA5151`** |
| 红按下 | light `red7` / dark `red5` | `#E14949` / `#FB7373` |
| 橙（warning） | `orange6` | `#FA9D3B` |
| 遮罩 | `maskLight / maskDark` | `rgba(0,0,0,.35)` / `rgba(0,0,0,.70)` |
| 阴影基色 | `shadow` | `rgba(71,85,105,.10)` |

涨跌使用规则：
- **榜单涨跌幅**：实心色块 + 白字（`colors.white`），涨 `#03C376`、跌 `#FA5151`，缺失 `bg.disable` 底 + `text.tertiary` 字 `-`。
- **钱包今日涨跌 / 扫链最高涨幅**：纯文字着色（涨绿跌红）。
- 判涨跌：字符串以 `-` 开头为跌，否则涨。显示 `formatSignedPercent`：保留 2 位小数，正数补 `+`，零显示 `0%`。

### 3.3 灰阶（Palette）
`gray2 #F7F7F7 · gray3 #EDEDED · gray4 #E5E5E5 · gray5 #D9D9D9 · gray6 #B2B2B2 · gray7 #8C8C8C · gray8 #666666 · gray9 #4C4C4C · gray10 #333333 · gray11 #272727 · gray12 #1E1E1E · gray13 #111111`
Primary 绿阶：`#F0FCF6 #DCF8EA #C4F2DB #9FE9C6 #6DDDA9 #03C376 #2EBB7C #249D68 #1C7E54 #155F40 #0D3F2A`

---

## 4. 间距 / 圆角 / 字号 / 阴影

### 4.1 Spacing（`AppSpacing`）
`4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64 · 80 · 96 · 128`
首页高频用法：页边距 16 ｜ 区块间 16 ｜ 双卡间 12 ｜ 卡内 padding 12 ｜ 顶栏横向 20 ｜ 行内头像→文字 10 ｜ 价格→涨跌块 16 ｜ 链筛选 chip 间 4 ｜ 一级 Tab 间 16。

### 4.2 Radius（`AppRadius`）
| 值 | 用途 |
|---|---|
| 4 | 涨跌幅块、「永续」标签、链筛选 chip（`r4`）、骨架条 |
| 8 | 金刚位图标底 |
| 12 | Banner、扫链/合约卡、输入模块 |
| 16 | 资产/运营/内容卡 |
| 20 | 弹窗、底部 sheet |
| 999 | 底栏胶囊、搜索条、DEX/WEB3 切换、按钮、通知红点 |

### 4.3 Typography（`size / line-height`，字重）
`10/14 · 11/16 · 12/16 · 14/20 · 16/24 · 18/26 · 20/28 · 24/32 · 26/34 · 28/36 · 32/40 · 48/56`；每档 Regular 400 / Medium 500 / Semibold 600。`letter-spacing: 0`。

首页具体用法：
| 位置 | 样式 |
|---|---|
| 搜索占位 | 14 Regular `text.tertiary` |
| 钱包名 | 12 Regular `text.secondary` |
| 总资产 | `SplitDecimalAmountText`（整数大号 + 小数小号，`text.primary`）；总高块 65 |
| 今日 label | 12 Regular `text.secondary`；涨跌值 12 Medium 绿/红 |
| 金刚文案 | 10 Regular，line-height 1.4，`text.primary`，单行省略 |
| 卡片标题 | 14 Regular `text.primary` |
| 扫链数字 | 24 Semibold；副行 12 Regular |
| 合约资产值 | 14 Semibold；label 12 Regular `text.secondary` |
| 一级 Tab | 选中 16 Semibold `text.primary`；未选 16 Medium `text.tertiary` |
| 链 chip / 周期 | 12 Medium |
| 表头 | 12 Regular `text.tertiary` |
| 行主文 / 价格 | 14 Semibold `text.primary` |
| 行副文 | 11 Regular `text.tertiary` |
| 涨跌块 | 12 Medium 白字 |

### 4.4 Shadow（`AppShadows`）
- `s`：`0 1px 10px rgba(71,85,105,.10)`
- `m`：`0 3px 14px 2px rgba(71,85,105,.10)`
- `l`：`0 6px 30px 5px rgba(71,85,105,.10)`（底栏胶囊）

---

## 5. 关键组件结构

### 5.1 代币榜单行 `HomeBoardTokenRow`（`home_board_widgets.dart`）

```
[padding: 10 16 10 16]  整行 AppPressable → 代币详情
┌───────────────────────────────────────────────────────────────┐
│ [头像28 + 链角标] 10 │ 主文 symbol 14/600  ………… 价格 14/600 │ 16 │ [涨跌块 60×24] │
│                      │ 副文 市值 · 成交额 11/400 tertiary   │      │                │
└───────────────────────────────────────────────────────────────┘
```
- 头像：`TokenAvatarWithChain` 28×28 圆；外框宽 30；右下链标 **12×12**（left `17`, top `16`，描边 `text.inversePrimary`）。
- 中间列 `Expanded`：第一行 `symbol` 14 Semibold `text.primary`；间隔 2；第二行 `$市值` + `  ·  ` + `$成交额`（`moneySymbol: true`，大数缩写，11px `text.tertiary`），均 `Flexible`。
- 价格 `FormattedPriceText(isPrice:true, moneySymbol:false)`，14 Semibold，右对齐（极小价格用下标 0 缩写）。
- 价格与涨跌块之间固定 **16**。
- **涨跌块**：宽 **60**、高 **24**、圆角 **4**、padding-x 2、居中，`FittedBox(scaleDown)` 防溢出；涨 `#03C376`，跌 `#FA5151`，文字 12 Medium 白色，内容 `+12.34%`。
- **合约行 `HomeContractRow`**：同结构，头像 `PerpCoinAvatar`；主文 `{symbol}USDC` + 可选「永续/Perp」标签（padding 2，圆角 4，`bg.tertiary`，11 Regular `text.secondary`）；副文 `[公司/商品名 · ]成交额`；缺涨跌 → `bg.disable` 灰块 `-`。
- 骨架行：头像圆 28 + 两条文字条（72×14 / 120×12）+ 56×14 + 60×24（`bg.secondary`，透明度 0.45↔1 脉冲 900ms）。默认 8 行。
- 推送：行可见时才订阅价格推送（H5 用 WS/轮询时同理：仅可视行更新，滚动中不重排）。

### 5.2 榜单 Tab / 吸顶栏 `HomeBoardStickyBar`

吸顶栏 = `padding-top 8` + 三层，背景 `bg.primary`：

**(a) 一级 Tab 行（高 44）**
```
[16] ★收藏(20) [16] │ 热门 │16│ 合约 │16│ 美股 │16│ 主流币… (横向滚动)
```
- 顺序：`★` → **热门**（固定首位，空 name）→ **合约**（`showContractTab`）→ **美股**（`showUsStockTab`）→ 后端下发其他 Tab（后端的「美股」被过滤）。
- ★ 图标 20：激活 `#03C376`，未激活 `text.tertiary`。
- Tab 文字：选中 16 Semibold `text.primary`；未选 16 Medium `text.tertiary`；Tab 间距 16。
- 选中指示条：文字下方居底，**16×3**，圆角 1，`brand.primary #03C376`。
- 加载中骨架：4 条（首条 36×16、其余 48×16，r4）。

**(b) 二级筛选行（高 44）**
- 普通榜单：**链筛选 chips**（横向滚动，左 padding 16，右 20，chip 间距 **4**）+ 右侧渐隐遮罩（宽 20，`bg.primary` 0→1，stops 0/0.55）+ 间距 10 + **周期按钮** + 右 16。
  - chip：高 **24**，padding-x **10**，圆角 **4**，选中底 `bg.secondary` + 字 `text.primary`，未选透明底 + `text.tertiary`，12 Medium。
  - chip 数据 = 当前一级 Tab 的 `chains`：去重；空→默认全链 `[全部, …boardChainIds]`；只 1 条→仅该链（无「全部」）；多条→`[全部, …]`。「全部」文案 全部/All；链名 BSC / SOL / Base / Polygon / Arbitrum 等。
  - 周期按钮：文字 12 Medium `text.primary`（1分钟…24小时 / 1m…24h）+ gap 4 + 排序小图标 10。
- 合约 Tab：chips = `热门 / 美股 / 大宗商品`（不含「自选」）。
- 美股 Tab：chips = `代币 / 合约` 分段。

**(c) 表头行（高 ≥ 32，padding-x 16；实际 = max(32, 文本高+8)）**
- 现货榜：`代币` [gap12] `市值↕` [gap12] `交易额↕` ——Spacer—— `价格↕` [gap **32**] `涨跌幅↕`
- 合约榜 / 美股榜：`代币` [12] `交易额↕` —— `价格↕` [32] `涨跌幅↕`
- 文案 12 Regular `text.tertiary`；排序箭头：上下两个 **6×6** 三角叠放（容器 6×16，top 2.2 / 7.8，gap 文字 2），**上箭头=降序高→低**，下箭头=升序；激活色 `text.primary`，未激活 `border.subtle`。
- 排序循环（代币/合约一致）：**降序 → 升序 → 默认**（默认=成交额降序且三列箭头不亮）。

### 5.3 扫链摘要卡 `_ScanChainCard` + 合约账户卡 `_ContractAccountCard`

两卡并排（`IntrinsicHeight` + stretch，间距 12，各半宽，`min-height 145`，圆角 **12**，背景 `bg.secondary`，`overflow:hidden`，整卡 `AppPressable`）。

**扫链卡**
```
padding 12
┌ 扫链 14/400 ………………………… › (16) ┐
│ 12                                    │
│ [头像×3 重叠]  (24×24, 重叠7, 白描边1) │  容器宽 65 高 24；第 i 个 left = i*17
│ ……（Spacer 撑开）                      │
│ 123  ← created24h 24/600 text.primary  │
│ 4                                      │
│ ↗ 24h 最高  +256.3%  (12/400)          │  label=text.tertiary；值：涨绿 #03C376 / 跌红 #FA5151 / 空 '--' tertiary
└────────────────────────────────────────┘
背景装饰：右下角 165×110 区域，scanBg 图 192.7×104.1，opacity 0.08，left 21 / bottom -4.6
```
- 数据：`created24h`（24h 新增数量，空 `--`）、`maxPriceChange24h`、`topGainers[0..2].logoUrl`（占位 token placeholder）。
- 副行 `FittedBox(scaleDown)` 单行不换行。
- 点击 → 切到「信号」Tab 的「扫链」分区。进入页面和回前台时静默 reload。

**合约账户卡**
- 标题 `合约账户 / Futures` 14/400 + 右箭头 16；gap 4；`contractChart` 图 40×40；Spacer；`总余额 / Total balance` 12/400 `text.secondary`；gap 5；`{accountValue ?? 0} USDC` 14/600 `text.primary` 单行省略。
- 背景装饰：右下 `165 × (165×681/1189×0.8)`，opacity **0.16**。
- 点击 → `/contract-account`。`hideTrade` 时整卡隐藏（占位）。

### 5.4 金刚区（Diamond nav）`_QuickActions`

- 数据来自 `homeNavs` 接口，过滤：`更多/more` 永远不展示；`hideTrade` 时过滤交易类（一键发币 launch / 闪兑 flash / 红包 red packet）。**最多取 5 个**。
- 布局：`Row`，左右 padding 16；**满 5 个 → `space-between`**；不足 5 个 → 靠左，项间距 **20**。
- 单项（宽 **44**，`AppPressable`）：
  - 图标底：**44×44**，圆角 **8**，背景 `bg.secondary`，居中；远程图标 **24×24**（`nav.iconUrl(dark)`，亮/暗分别取图，失败回退本地图标）。
  - gap **6**。
  - 文案：10 Regular，`text.primary`，line-height 1.4，单行 ellipsis（`titleFor(languageCode)`：cn/en/vn）。
- 默认目标映射（`resolveHomeNavDestination`；先匹配 targetUrl / title 关键字，否则按 `sortOrder` 0..5）：

| 目的 | 关键字 / sortOrder | 跳转 |
|---|---|---|
| 一键发币 launch | `groupId==launch` / targetUrl `launch` | push `/launch` |
| 红包 | red/envelop/packet / 红包 | push `/red-packet` |
| 发现 | discover / 发现 / sort 4 | push `/discover` |
| 邀请 | invite/referral / 邀请 / sort 2 | push `/profile/invite` |
| 闪兑 | swap/flash / 闪兑 / sort 3 | 主 Tab=交易(2)，交易顶部 Tab=闪兑(2) |
| 扫链 | scan/meme / 扫链 / sort 1 | 主 Tab=信号(1)，信号分区=扫链(1) |
| 合约账户 | perp/contract / 合约 / sort 5 | 主 Tab=交易(2)，交易顶部 Tab=合约(1) |
| 信号（共振） | signal/resonance/alpha / 信号 / sort 0 | push `/signal/resonance` |
| 未识别 | — | Toast「{name} 功能预设中」(`actionPresetPending`) |

### 5.5 钱包总览 `_WalletOverview`

```
padding-x 16
行1 (高20)： 钱包名 12/400 secondary [8] ⌄(12, 旋转270°)      ……         ⧉复制(16)
[gap 4]
行2 (总高65)：  $总资产 (SplitDecimalAmountText, Expanded)           [接收 按钮 minW72 h32 12/500]
               [gap 4]
               今日  +$xx (+x.xx%)   ← "今日" 12/400 secondary；[gap 4]；值 12/500 涨绿/跌红
```
- 钱包名点击 → `/wallet`（切换钱包）；复制图标 hitSlop 8，复制成功 Toast「地址已复制」；地址空则 Toast 预设中。
- 「接收」`AppButton small`（高 32，padding-x 12，brand 实心 `#03C376`，字 12 Medium）→ `/receive`。
- 涨跌文案：`PortfolioFormatters.signedChange(changeUsd, changePercent)`；`isPositive`（`-` 开头为跌）。

### 5.6 DEX / WEB3 切换 `ProductModeTabs`
- 容器 **132×30**，padding 2.4，圆角 full，背景 `bg.secondary`；两个等分项，圆角 full。
- 选中：底 `bg.primary`（亮 `#FFF` / 暗 `#111`），字 `text.primary` 12 Semibold；未选：透明底，字 12 Medium，亮色 `#18263A` @68% / 暗色 `#FFFFFF` @70%。
- 切换无渐变动画（瞬时）。

---

## 6. 交互说明

### 下拉刷新（`AppStickyRefreshView` + `brandRefresh: true`）
- **品牌下拉**：下拉露出首页顶部「网点」背景图（铺满状态栏，顶栏随内容下移）；触发距离 **170**，刷新中指示区高 **170**。（普通列表为 72 / 64。）
- 刷新并发拉：金刚区 navs、banners、board tabs、scan summary、未读消息数、榜单 reload、资产总览、profile。
- 任一失败不阻断；各区块自己展示错误态。
- **榜单加载更多**：上拉触底（扣除尾部留白）触发 `loadMore`；合约/美股榜不分页（`hasMore=false`）。
- **断网恢复**：由 `online` 事件触发，延迟 **450ms** 后整页刷新。
- **异常自愈**：navs/banners/tabs/board/scan 任一「error 且无缓存」→ 每 **15s** 静默重试，直到恢复。
- 回到前台：重新拉扫链卡；数据异常则整页补拉；检查剪贴板（代币地址 / 红包口令）。
- 缓存：navs / banners / board tabs 有磁盘缓存，先显示缓存避免闪空。

### Banner
- 高 84，圆角 12，`object-fit: cover`，占位 `bg.secondary`。
- **5s 自动轮播**，切换动画 800ms `fastOutSlowIn`，无限循环；手指按下暂停，抬起恢复；只在首页 Tab 可见时轮播。
- 仅多张才显示指示点：底部居中，bottom **8**，每点 **8×4** 圆角 4，间距 5；当前 `#03C376`，其他 `bg.disable`。
- 点击 → `openHomeBanner`（外链 / 内部路由）。
- Banner 按主题（dark/light）与语言（`bannerLanguageCode`）筛选图。

### 周期切换（period）
- 点击右侧周期文案 → 底部 **Filter Sheet**（`AppFilterSheet`，选项 `1分钟 / 5分钟 / 1小时 / 6小时 / 24小时`，值 `1m/5m/1h/6h/24h`，默认 **1h**）。
- 选择后：榜单按新周期重新取数（涨跌幅/成交额随周期变化）；保持吸顶位置不回顶。

### 链筛选（chain filter）
- 仅普通现货榜显示；切一级 Tab 后 chains 重算并校正当前 chain（越界→全部；单链→固定该链）。
- 点 chip → `selectChain`；列表仅展示该链；保持吸顶位置。

### 一级 Tab / ★
- 点 Tab：热门/其他 → `selectBoardTab`；合约 / 美股 → 本地切换分区（不走接口 Tab）。
- 点 ★：切换自选榜；未登录时空态提示登录（`homeFavorites` + `homeFavoritesLoginHint`）；空自选 `暂无自选 / No watchlist`。
- **吸顶保持**：已吸顶状态下切 Tab/筛选/排序，滚动位置钉在吸顶阈值（`retainStickyOffset`），而不是回到 0；未吸顶则保持当前位置。
- 榜单区最小高度 = 视口 − 吸顶栏 − 顶栏（至少 120），避免切 Tab 时内容变短导致滚动回弹。

### 空态 / 错误态
- 加载中：8 行骨架。
- 空：`暂无行情数据 / No market data`；失败：`homeLoadFailed` + 错误副标题 + 「重试」按钮（未授权不显示重试）。
- 美股榜每 **120s** 静默刷新；榜单行级实时价推送。

### 导航目标汇总

| 触发 | 目标 |
|---|---|
| 头像 | `/profile` |
| 通知铃 | `/messages`（返回后刷新未读） |
| DEX/WEB3 → WEB3 | 有宿主 → `web3.home` 原生跳转（并立刻还原 DEX 高亮）；无宿主 → 本地切 product mode |
| 搜索条 | `/search` |
| 钱包名 | `/wallet` |
| 接收 | `/receive` |
| 金刚位 | 见 §5.4 |
| Banner | `openHomeBanner` |
| 扫链卡 | 主 Tab 信号 → 分区「扫链」，`context.go('/')` |
| 合约账户卡 | `/contract-account` |
| 榜单现货行 | 代币详情 `pushTokenDetail(chain, address, seed)` |
| 榜单合约行 | `/exchange/perp/:coin`（并写入 `perpSelectedPair`，展示名 `{symbol}USDC`） |

### 弹层 / 引导（首页进入后）
- 登录后依次：活动弹窗、公告弹窗、更新弹窗、剪贴板口令弹窗、新手引导（高亮钱包卡+金刚区 / 扫链卡 / 榜单 Tab 三步）。H5 首版可忽略引导，仅保留公告/活动弹窗位。
