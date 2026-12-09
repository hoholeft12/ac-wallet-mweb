# AstraCore API — By Page

> Generated from `docs/api-raw/*.html` (UI by-page docs, `.../assets/docs/ui/`). 19 pages (incl. 三方邀请 + WebSocket), 219 endpoint sections, **181 unique METHOD+path** (many endpoints are repeated on several pages, e.g. token favorites, trade, transfer).
> Envelope / headers / pagination / env: see [api-overview.md](./api-overview.md). Fields are `name — meaning`; indentation = nesting. Money/price/percent values are **strings**. `auth`: public = no login, login = Bearer required (heuristic from doc text; verify in raw HTML).
> Home page is rendered verbatim (full JSON5 with comments). Other pages are condensed (params in full, responses truncated to ~40 fields).

## Index

1. [首页](#1-home) — `home.html` · 14 endpoints
2. [登录注册](#2-auth) — `auth.html` · 29 endpoints
3. [搜索](#3-search) — `search.html` · 4 endpoints
4. [代币详情](#4-token) — `token.html` · 36 endpoints
5. [扫链](#5-scan) — `scan.html` · 3 endpoints
6. [AI 信号](#6-ai) — `ai.html` · 5 endpoints
7. [聪明钱](#7-smart) — `smart.html` · 11 endpoints
8. [交易](#8-trade) — `trade.html` · 13 endpoints
9. [闪兑](#9-flash) — `flash.html` · 11 endpoints
10. [划转](#10-transfer) — `transfer.html` · 11 endpoints
11. [资产](#11-assets) — `assets.html` · 12 endpoints
12. [邀请](#12-invite) — `invite.html` · 14 endpoints
13. [红包](#13-redpacket) — `redpacket.html` · 9 endpoints
14. [消息](#14-message) — `message.html` · 11 endpoints
15. [合约](#15-perp) — `perp.html` · 14 endpoints
16. [交易大赛](#16-competition) — `competition.html` · 5 endpoints
17. [奖励活动](#17-campaign) — `campaign.html` · 8 endpoints
18. [三方邀请](#18-open-invite) — `open-invite.html` · 9 endpoints
19. [实时推送](#19-ws) — `ws.html` · 0 endpoints

---

## 1. 首页 {#1-home}

Source: `docs/api-raw/home.html` · 14 endpoints, 14 sections

**Suggested home-screen call order (inferred):** `/global.json` (chains + scan protocols) → `/content/home-navs` + `/content/banners?category=home` + `/v2/board/tabs` → `/board?name=<tab>` ; `/board/meme/summary` (cards) ; `/user/token-favorite` (login) ; `/user/bootstrap` (login, unread) ; `/app-configs` ; `/app-version` ; `/content/splash` (cold start). Search box → see page 3.

**Home API quick list (UI page `home.html`, 14 endpoints)**

| # | Method + Path | Auth | Purpose |
|---|---|---|---|
| 1 | `GET /content/home-navs` | public | 金刚区 icon grid (invite/envelop/discover/swap/perp…) |
| 2 | `GET /content/banners?category=home&language=` | public | Home banners |
| 3 | `GET /board/meme/summary` | public (+login adds `perp_usdc`) | Scan-chain card (24h new memes, top3) + perp account USDC |
| 4 | `GET /v2/board/tabs?chain=` | public | Hot-board custom tabs |
| 5 | `GET /board` | public | Hot / gainers / losers board (paged) |
| 6 | `GET /board/us-stocks` | public | US-stock board (same query as `/board`) |
| 7 | `GET /user/token-favorite` | login | Watchlist (dex / perp) |
| 8 | `GET /content/dapps` | public, **bare JSON** | Discover DApps |
| 9 | `GET /app-configs` | public | Withdraw mins, rebate rates, quick-buy presets |
| 10 | `GET /app-version?platform=` | public | Version check |
| 11 | `GET /app-download-url` | public | apk/ipa URLs |
| 12 | `GET /app-download-url-analysis` | public | Download click counter |
| 13 | `GET /content/splash` | public | Splash screen config (nullable) |
| 14 | `GET /content/networks` | public | RPC / explorer / min gas per chain |

**Home-adjacent (documented on other pages / module `home.html`):** `GET /global.json` (chains + scan protocols, bare JSON, page 5), `GET /search`, `GET /search/hot`, `GET /user/search-history`, `DELETE /user/search-history` (page 3), `GET /native-coin-info` (page 8/9), `GET /user/bootstrap` (login, page 2), `GET /board/meme` (page 5). In the *module* `home.html` the search group + `/native-coin-info` are part of Home (19 sections total).

### 首页金刚区
**`GET /content/home-navs`** · auth: public · anchor `#get-content-home-navs`

无需登录。后台改导航后按 `MAX(updated_at)` 换缓存 key。`targetUrl` 决定跳转：`invite` 邀请、`envelop` / `red-packet` 红包、`discover` 发现、`swap` / `flash` 闪兑、`perp` / `contract` 合约。
**响应 `data`**
对象数组。
```json5
{
  "groupId": "invite",                                                    // 分组标识，可空
  "titleCn": "邀请好友",                                                   // 中文标题
  "titleEn": "Invite",                                                    // 英文标题
  "titleVn": "Moi ban",                                                   // 越南文标题，可空
  "iconUrlLight": "https://cdn.example/nav-invite-light.png",             // 浅色图标
  "iconUrlDark": "https://cdn.example/nav-invite-dark.png",               // 深色图标
  "targetUrl": "invite",                                                  // 跳转：invite | envelop | discover | swap | perp | activity | board 等
  "sortOrder": 0,                                                         // 排序，小的在前
  "displayScope": "all",                                                  // all 全部 | new 新用户 | perp 合约用户 | invite 邀请用户
  "enable": true                                                          // 是否展示；接口已过滤为 true
}
```

### 首页 Banner
**`GET /content/banners`** · auth: public · anchor `#get-content-banners`

无需登录。
**Query**
```json5
{
  "category": "home",        // 分类，稿面首页传 home；可空
  "language": "cn"           // 语言：cn | en | vn 等；可空
}
```
**响应 `data`**
对象数组。
```json5
{
  "img": "https://cdn.example/banner.png",   // 图片地址
  "url_type": "token",                       // 跳转：route 站内 | activity 活动 | dapp | link 外链 | none | token
  "url": "bsc:0x55d3...",                    // 跳转目标；none 时可空
  "category": "home",                        // 分类
  "language": "cn",                          // 语言
  "sort": 1,                                 // 排序
  "start_at": "2026-08-01T00:00:00Z",        // 定时开始，可空表示永久
  "end_at": "2026-08-31T00:00:00Z"           // 定时结束，可空表示永久
}
```

### 首页扫链统计
**`GET /board/meme/summary`** · auth: public · anchor `#get-board-meme-summary`

扫链数字无需登录，缓存约 30 秒。带 `Authorization` 时另返回当前用户的合约账户总 USDC，按用户缓存约 15 秒。
给首页两张卡片：左侧「扫链」是近 24 小时新建 meme 的数量、涨跌幅前 3 的头像，以及其中的最高涨跌幅；右侧「合约账户」是 `perp_usdc`。
多链合计，链范围与首页热门榜相同。涨跌幅是百分比字符串，`2.15` 表示 +2.15%。金额也是字符串。没有扫链数据时数量为 0，最高涨跌幅为 `"0"`，`top` 为空数组。未登录、未开通合约或查询失败时 `perp_usdc` 为 `"0"`。钱包里的 Arbitrum USDC 不会自动划进合约，要在划转页自己划，见交易文档「合约划转参数」。
**响应 `data`**
```json5
{
  "created_count_24h": 8861,                                      // 近 24 小时新建 meme 数量，各链合计
  "max_price_change_24h": "29405.144",                            // 近 24 小时最高涨跌幅 %，没有则为 "0"
  "perp_usdc": "8.54114",                                         // 当前用户合约账户总余额 USDC；未登录或未开通为 "0"
  "top": [                                                        // 涨跌幅从高到低，最多 3 条
    {
      "chain": "solana",                                          // 链
      "address": "4MN7pQ2ZkMroFJ8MS4uPUqg1CoXwNta91h5aZCSDpump",  // 合约
      "symbol": "tok",                                            // 符号
      "name": "tok",                                              // 名称
      "logo_url": "https://cdn.example/tok.png",                  // 头像，可空
      "price_change_24h": "29405.144"                             // 该 meme 的 24 小时涨跌幅 %
    }
  ]
}
```

### 榜单 Tab
**`GET /v2/board/tabs`** · auth: public · anchor `#get-v2-board-tabs`

无需登录。首页热门区顶部自定义 Tab。旧路径 `/board/tabs` 已下线。
**Query**
```json5
{
  "chain": "bsc"     // 链；可传 all 或不传表示全部
}
```
**响应 `data`**
对象数组。
```json5
{
  "name": "hot",                    // Tab 标识，请求 GET /board 时作为 name
  "status": 0,                      // 0 可用
  "i18n_name": {
    "en_US": "Hot",                // 英文
    "zh_CN": "热门",               // 简体中文
    "zh_HK": "熱門",               // 繁体中文
    "vi_VN": "Nổi bật",            // 越南语
    "ja_JP": "人気",               // 日语
    "ko_KR": "인기"                // 韩语
  }
}
```

### 热门 / 涨跌榜
**`GET /board`** · auth: public · anchor `#get-board`

无需登录。首页热门、涨幅、跌幅。分页约定见概览。
**Query**
```json5
{
  "chain": "bsc",              // 链；可空表示多链
  "name": "hot",               // Tab 名，对应 /v2/board/tabs 的 name；可空
  "period": "24h",             // 统计窗口：1m | 5m | 1h | 6h | 24h
  "sort_field": "score",       // 排序字段，可空。空或 score 按热度分，这是默认。也可：market_cap | tx_count | buy_count | sell_count | volume | buy_volume | sell_volume | price | price_change | trader_count | buy_trader_count | sell_trader_count
  "sort_order": "desc",        // asc | desc
  "honeypot": false,           // true 时过滤蜜罐
  "offset": 0,                 // 页码
  "limit": 20                  // 每页条数
}
```
**响应 `data`**
`{ total, list }`。list 元素字段平铺在代币上，没有 `statistic` 包裹。金额、涨跌幅是字符串。涨跌幅是百分比，`2.15` 表示 +2.15%。周期后缀为 `_1m` `_5m` `_1h` `_6h` `_24h`，下面每个周期都列出。
`price_change_*` 用最新价和对应的 `price_*_ago` 现算，公式和代币详情的 `price_change_24h`、`windows` 相同：`(最新价 - 窗口前价格) / 窗口前价格 × 100`。Redis 没有这段窗口前价格时，用 K 线补：取窗口起点之前最后一根已收盘 K 线的收盘价；这段还没有那么早的 K 线时，用窗口内最早一根的开盘价。再没有，才用统计表里已经写好的涨跌幅。1 分钟、5 分钟、1 小时用 1 分钟 K 线，6 小时和 24 小时用 1 小时 K 线。
`name` 是主流币、股票或其他自定义 Tab 时，只返回该 Tab 在 `token_stages` 里的代币；没有配置时 `list` 为空。`name` 为空、`hot` 或 `热门` 走热门榜，不读这张名单。
热门榜每 30 秒重算。候选是近 24 小时有成交的代币。先去掉稳定币、主链币、包装币、主流币名单、股票白名单，以及后台「热门排除名单」里启用的币（包装 / 桥接 / 质押币、项目币、股票映射资产、风险币等），名称和符号都为空的也不进。再要求近 24 小时成交额至少 1 万美元、独立地址至少 50、成交至少 100 笔、卖出地址至少 10 且有卖出额，并且至少有一个池的流动性达到 2 万美元。没有安全检测、蜜罐、不能买卖、暂停转账，或卖出税超过 10% 的不进榜。5 分钟还要至少 5 笔、3 个地址；1 小时还要至少 20 笔、10 个地址；所选时段没有成交的不进该时段。每条链按热度分取前 500，不够不补。热度分满分 100：独立地址 35%、成交额 25%、笔数 20%、买卖活跃度 10%、上涨动量 10%，市值不计。地址数、成交额和笔数取对数后按七链同一基准映射。
Anubis 单独放宽：近 24 小时至少 1 笔成交、安全检测通过、价格有效就进榜，不看成交额、地址数、笔数、卖出地址和流动性门槛，也不看 5 分钟 / 1 小时的笔数门槛。所选时段没有成交的 Anubis 币仍在榜上，排在有成交的币后面。安全检测仍然必须有结果。
全链（`chain=all`）热门榜默认按热度分排序时，Anubis 的热度分乘 1.3 后和其他链一起从高到低排，不按链轮流；第一页 20 条里至少有 8 个 Anubis（合格的不到 8 个就全部放进前 20）。单链榜、点了市值或成交额等列排序时都用原始分。
`honeypot=false` 不再把已经写入热门榜的风险币放回来；`honeypot=true` 仍只保留已有安全检测且不是蜜罐的代币。`name=Major`（主流币）保留 BTC、ETH、SOL、BNB 这类主流币，稳定币仍然不进，顺序按市值档位。不传 `sort_field` 或传 `score` 时按热度分从高到低，这是默认。传了市值、价格、成交额、涨跌幅、笔数或地址数时，只对这批合格币按该列排。
```json5
{
  "chain": "bsc",                              // 链
  "address": "0x0e09...",                      // 合约
  "symbol": "Cake",                            // 符号
  "name": "PancakeSwap Token",                 // 名称
  "decimals": 18,                              // 精度
  "logo_url": "https://cdn.example/cake.png",  // Logo
  "total_supply": "5329000000",                // 总供应
  "last_price_usd": "2.31",                    // 最新价 USD
  "market_cap": "12336110575",                 // 市值 USD
  "website_url": "https://example.com",        // 官网，可空
  "twitter_url": "https://x.com/example",      // Twitter，可空
  "telegram_url": "https://t.me/example",      // Telegram，可空
  "discord_url": "https://discord.gg/example", // Discord，可空
  "protocol": "pancake",                       // 协议，可空
  "volume_1m": "1200.5",                       // 1 分钟成交额 USD
  "volume_5m": "8400",                         // 5 分钟成交额 USD
  "volume_1h": "52000",                        // 1 小时成交额 USD
  "volume_6h": "310000",                       // 6 小时成交额 USD
  "volume_24h": "3600732.40",                  // 24 小时成交额 USD
  "buy_volume_1m": "600",                      // 1 分钟买入额 USD
  "buy_volume_5m": "4000",                     // 5 分钟买入额 USD
  "buy_volume_1h": "26000",                    // 1 小时买入额 USD
  "buy_volume_6h": "150000",                   // 6 小时买入额 USD
  "buy_volume_24h": "1800000",                 // 24 小时买入额 USD
  "sell_volume_1m": "600",                     // 1 分钟卖出额 USD
  "sell_volume_5m": "4400",                    // 5 分钟卖出额 USD
  "sell_volume_1h": "26000",                   // 1 小时卖出额 USD
  "sell_volume_6h": "160000",                  // 6 小时卖出额 USD
  "sell_volume_24h": "1800732",                // 24 小时卖出额 USD
  "price_1m_ago": "2.30",                      // 1 分钟前价格
  "price_5m_ago": "2.28",                      // 5 分钟前价格
  "price_1h_ago": "2.35",                      // 1 小时前价格
  "price_6h_ago": "2.40",                      // 6 小时前价格
  "price_24h_ago": "2.32",                     // 24 小时前价格
  "price_change_1m": "0.43",                   // 1 分钟涨跌幅 %
  "price_change_5m": "1.31",                   // 5 分钟涨跌幅 %
  "price_change_1h": "-1.70",                  // 1 小时涨跌幅 %
  "price_change_6h": "-3.75",                  // 6 小时涨跌幅 %
  "price_change_24h": "-0.32",                 // 24 小时涨跌幅 %
  "tx_count_1m": 4,                            // 1 分钟成交笔数
  "tx_count_5m": 20,                           // 5 分钟成交笔数
  "tx_count_1h": 180,                          // 1 小时成交笔数
  "tx_count_6h": 900,                          // 6 小时成交笔数
  "tx_count_24h": 23700,                       // 24 小时成交笔数
  "buy_count_1m": 2,                           // 1 分钟买入笔数
  "buy_count_5m": 11,                          // 5 分钟买入笔数
  "buy_count_1h": 90,                          // 1 小时买入笔数
  "buy_count_6h": 400,                         // 6 小时买入笔数
  "buy_count_24h": 12000,                      // 24 小时买入笔数
  "sell_count_1m": 2,                          // 1 分钟卖出笔数
  "sell_count_5m": 9,                          // 5 分钟卖出笔数
  "sell_count_1h": 90,                         // 1 小时卖出笔数
  "sell_count_6h": 500,                        // 6 小时卖出笔数
  "sell_count_24h": 11700,                     // 24 小时卖出笔数
  "trader_count_1m": 3,                        // 1 分钟交易地址数
  "trader_count_5m": 12,                       // 5 分钟交易地址数
  "trader_count_1h": 80,                       // 1 小时交易地址数
  "trader_count_6h": 300,                      // 6 小时交易地址数
  "trader_count_24h": 900,                     // 24 小时交易地址数
  "buy_trader_count_1m": 2,                    // 1 分钟买入地址数
  "buy_trader_count_5m": 7,                    // 5 分钟买入地址数
  "buy_trader_count_1h": 40,                   // 1 小时买入地址数
  "buy_trader_count_6h": 160,                  // 6 小时买入地址数
  "buy_trader_count_24h": 500,                 // 24 小时买入地址数
  "sell_trader_count_1m": 1,                   // 1 分钟卖出地址数
  "sell_trader_count_5m": 6,                   // 5 分钟卖出地址数
  "sell_trader_count_1h": 40,                  // 1 小时卖出地址数
  "sell_trader_count_6h": 150,                 // 6 小时卖出地址数
  "sell_trader_count_24h": 420                 // 24 小时卖出地址数
}
```

### 美股榜
**`GET /board/us-stocks`** · auth: public · anchor `#get-board-us-stocks`

无需登录。稿面若展示美股 Tab 用此接口。Query 与 `GET /board` 相同（`period` / 分页 / 排序）。
首页榜单饼子 `name` 为 `股票` 时，`GET /board` 用同一份名单：Solana 的 xStocks、BSC 的 bStocks。`chain=all` 两链都返回，指定链只返回该链。
**响应 `data`**
同热门榜 `{ total, list }`。

### 自选列表
**`GET /user/token-favorite`** · auth: login · anchor `#get-user-token-favorite`

**需登录**。首页 Watchlist / 自选。
**Query**
```json5
{
  "type": "dex",            // dex | perp；缺省 dex
  "sort_field": "price",    // 可空：price | price_change
  "sort_order": "desc",     // asc | desc
  "offset": 0,              // 页码
  "limit": 20               // 每页
}
```
**响应 `data`**
分页 `{ total, list }`。list 元素：
```json5
{
  "id": "0190...",                         // 收藏记录 ID
  "chain": "bsc",                          // 链
  "address": "0x55d3...",                  // 合约
  "symbol": "USDT",                        // 符号
  "name": "Tether USD",                    // 名称
  "decimals": 18,                          // 精度
  "logo_url": "https://cdn.example/u.png", // Logo
  "total_supply": "1000000000",            // 总供应
  "last_price_usd": "1.00",                // 最新价
  "market_cap": "1000000000",              // 市值
  "price_change_24h": "0.01",              // 24h 涨跌 %
  "website_url": "",                       // 官网，可空
  "twitter_url": "",                       // Twitter，可空
  "telegram_url": "",                      // Telegram，可空
  "discord_url": ""                        // Discord，可空
}
```

### 发现 DApp
**`GET /content/dapps`** · auth: public · anchor `#get-content-dapps`

无需登录。金刚区 `targetUrl=discover`。**裸 JSON**，没有 `{ ok, data, error }` 外壳。管理后台「发现内容管理」`cms_dapps` 有 `status=published` 的行时，用表里的 `apps` 替换内置列表；「发现分类」有数据时替换 `categories`；「发现推荐位」写入 `featured`。否则走内置。改完 **App 不用发版**。
**响应（与 App 相关字段）**
`apps` 元素：
```json5
{
  "name": "PancakeSwap",                    // 中文名
  "name_en": "PancakeSwap",                 // 英文名
  "logo_url": "https://cdn.example/p.png",  // Logo
  "link_url": "https://pancakeswap.finance", // 打开地址
  "category": "dex",                        // 分类 code，对齐 categories[].code
  "tags": ["热门", "DeFi"],                   // 标签，可空
  "chains": ["bsc"]                         // 支持的链
}
```

### App 配置
**`GET /app-configs`** · auth: public · anchor `#get-app-configs`

无需登录。邀请文案、开关等。
**响应 `data`**
```json5
{
  "withdraw_min_solana": 1,              // Solana 提现最小额
  "withdraw_min_base": 1,                // Base 提现最小额
  "withdraw_min_bsc": 1,                 // BSC 提现最小额
  "withdraw_min_xone": 1,                // Xone 提现最小额
  "withdraw_min_xlayer": 1,              // Xlayer 提现最小额
  "point_invite_award": 0.3,             // 邀请积分分成比例，0.3 = 30%
  "usdt_trade_setting": ["10", "50", "100", "300"], // 快捷买入 USD 档位
  "rebate_self_bonus": 0.1,              // 自返，0.1 = 10%
  "rebate_direct_rate": 0.15,            // 基础直推，0.15 = 15%
  "rebate_platform_min": 0.3,            // 平台最低留存，0.3 = 30%
  "rebate_max_node_cap": 0.45,           // 节点上限，0.45 = 45%
  "rebate_bind_hours": 72,               // 普通用户绑定时限，小时。只影响之后注册的用户
  "rebate_level_limit": true,            // 是否只结算最近若干级邀请人
  "rebate_max_levels": 3,                // 限制开启时向上结算的邀请人数
  "rebate_max_codes": 5,                 // 同时启用的邀请码上限
  "withdraw_min_sol": 0.1,               // SOL 返佣最低提现
  "withdraw_min_bnb": 0.02,              // BNB 返佣最低提现
  "withdraw_min_eth": 0.001              // Base ETH 返佣最低提现
}
```

### 版本检查
**`GET /app-version`** · auth: public · anchor `#get-app-version`

无需登录。
**Query**
```json5
{
  "platform": "android"    // android | ios，大小写都可以
}
```
没有 `status=ON` 的记录时 `data` 为 null，不报错。有多条打开的记录时取 id 最大的一条。
**响应 `data`**
```json5
{
  "platform": "ANDROID",           // 平台
  "version": "1.2.0",              // 最新版本号
  "url": "https://...",            // 下载地址
  "force_update": "N",             // Y 强制更新 | N 否
  "release_type": "recommend",     // force | recommend | silent
  "min_version": "2.4.0",          // 最低版本
  "gray_percent": 100,             // 灰度百分比
  "content": "fix bugs",           // 默认更新说明
  "cn": "修复问题",                  // 中文说明
  "en": "bug fixes",               // 英文说明
  "vn": "",                        // 越南文，可空
  "zh_hk": "",                     // 繁中，可空
  "web_view_version": 12,          // WebView 版本
  "web_view_url": "https://..."    // WebView 地址
}
```

### App 下载地址
**`GET /app-download-url`** · auth: public · anchor `#get-app-download-url`

无需登录。读管理后台 App 版本表 `z_app_version` 里 `status=ON` 的 ANDROID / IOS 最新一条。
**响应 `data`**
```json5
{
  "apk_url": "https://cdn.example/app.apk",  // Android 包，可空
  "ipa_url": "https://cdn.example/app.ipa"   // iOS 包，可空
}
```

### 下载点击统计
**`GET /app-download-url-analysis`** · auth: public · anchor `#get-app-download-url-analysis`

无需登录。落地页点下载时打一次，Redis 计数。
**Query**
```json5
{
  "from": "landing",     // 来源标识
  "platform": "ios"      // ios | android | testflight | playstore
}
```
**响应 `data`**
成功即可，载荷可空。

### 启动页
**`GET /content/splash`** · auth: public · anchor `#get-content-splash`

无需登录。后台「启动页配置」`cms_splash`。按优先级返回当前窗口内一条，没有则 `data` 为 null。字段见 管理后台。

### 网络配置
**`GET /content/networks`** · auth: public · anchor `#get-content-networks`

无需登录。后台「网络配置」`cms_networks`，RPC / 浏览器 / 最少 Gas。字段见 管理后台。`list` 顺序与首页链 Tab 相同：anubis、bsc、robinhood、solana、base，其余已发布链按 id 接在后面。

---

## 2. 登录注册 {#2-auth}

Source: `docs/api-raw/auth.html` · 29 endpoints, 30 sections

### 登录
**`POST /user/login`** · auth: login · anchor `#post-user-login`

成功时 HTTP 状态多为 `201`。之后请求带 `Authorization: Bearer `。
邮箱 / UID 登录在密码通过后 **必须再做一次 2FA**：未绑定 Google 验证器时走邮箱验证码（`source=login`）；已绑定则可在邮箱验证码和 Google 验证器中任选。新设备若选择 Google，服务端会强制改走邮箱验证码。输完账号先调 `POST /user/login/exists`。账号不存在时本接口和 exists 都返回 `account.not_exists`。密码错误仍是 `account.credential`。连续失败会进入冷却。
快速创建、还没设置登录密码的账户，用 `method=uid`，`credential` 填用户 ID，在**注册时的同一设备**（同一个 `X-Device-ID`）可以不带密码续登。已绑定邮箱或 Google 后，续登仍要走上面的 2FA。换设备且未绑邮箱时返回 `account.no_binding_email`，需先在原设备绑定邮箱。已绑定 passkey 的账户不能走这条免密续登，返回 `account.passkey_required`，要再调 `POST /user/register/quick` 并带上新的 `identity_token`。`method` 只接受 `password`、`uid`、`wallet`。
`method=wallet` 需先 `POST /user/wallet/nonce` 拿一次性签名原文，再带签名登录。外部钱包只证明身份，登录后使用该 UID 的托管（AI）钱包。连接钱包登录不走 2FA，即使该账号已绑 Google 也不返回 `account.2fa_required`。提交时带上 `external_wallet`（钱包产品名，如 `MetaMask`）。账号还没记过这个名字和签名链时会写入，已经记过的不覆盖。安全中心读 `GET /user/bootstrap` 的 `profile.external_wallet`。
**Body**
- `method` — password 邮箱 | uid 用户 ID | wallet 外部钱包
- `credential` — password 时为邮箱（会转小写）；uid 时为用户 ID；wallet 时为签名
- `password` — 登录密码；wallet 可空；未设密码的快速创建账户在原设备续登时可空
- `chain` — wallet 时必填
- `address` — wallet 时必填
- `message` — wallet 时必填，须含服务端 nonce
- `external_wallet` — wallet 时可空。外部钱包产品名，最长 64。账号还没记过才写入，安全中心用这个名字
- `two_factor_method` — 邮箱 / UID 登录：otp 邮箱验证码 | totp 谷歌验证器；wallet 忽略
- `two_factor` — 邮箱 / UID 登录的 6 位 2FA；缺省时返回 2FA 必填。wallet 忽略
- `otp` — 是否可用邮箱验证码
- `totp` — 是否已绑定 Google 验证器
- `force_otp` — 新设备时为 true，必须用邮箱验证码
**响应 `data`**
- `token` — access token，放进 Authorization
- `expired_at` — 过期时间

### 登录前校验账号
**`POST /user/login/exists`** · auth: public · anchor `#post-user-login-exists`

无需登录。输完账号、进入密码页之前调用。只判断账号是否存在，不校验密码、不记登录失败、不发 token。
`method=password` 时 `credential` 为邮箱（会转小写）。`method=uid` 时 `credential` 为用户 ID。不存在返回 `account.not_exists`。存在且状态为正常则成功，载荷可空。同一 IP 每分钟最多 30 次。
**Body**
- `method` — password 邮箱 | uid 用户 ID
- `credential` — password 时为邮箱；uid 时为用户 ID
**响应 `data`**
成功即可，载荷可空。

### 注册
**`POST /user/register`** · auth: — · anchor `#post-user-register`

邮箱注册。先 `source=register` 发验证码，验证码页再 `POST /common/check_verify`。邮箱会去空格并转小写存储。已注册邮箱返回 `account.email_already_exists`，并且优先于验证码过期、验证码错误和密码规则，不创建新 UID。登录密码 **8-20 位，须同时含英文字母和数字**，禁止明显弱密码。邀请码选填，最长 20 个 ASCII，也认分享链接上的 `inviteid`。从红包页来注册时带 `envelop_no`（也认 `envelop_id`）。这张红包开启了绑定邀请关系时，用红包创建时保存的邀请码建立上下级；这枚码之后停用，带原 `inviteid` / `referral_code` 注册仍按这份快照放行，没有快照的停用码仍是 `account.invalid_referral_code`。带了红包口令时以该红包的快照为准。已有账号不会因为这次注册被…
**Body**
- `email` — 邮箱，必填
- `password` — 登录密码，8-20 位，字母+数字
- `challenge` — 人机校验挑战串
- `verify_code` — 6 位邮箱验证码，约 10 分钟有效
- `wallet_name` — 托管钱包名，可空，默认 Wallet 1，最长 64
- `referral_code` — 邀请码，可空，最长 20 ASCII。也认 inviteid。现行有效码照常绑定。红包创建时记下的码停用后，只带这个码注册仍按红包快照归因；没有快照的停用码无效。带了红包口令且这张红包开了绑定关系时，以红包快照为准
- `access_code` — 内测码，可空
- `envelop_no` — 红包口令，可空。也认 envelopNo、envelop_id。从红包页来注册时带上。红包开启了绑定邀请关系时，用红包创建时保存的邀请码建立上下级，邀请码之后停用也放行
**响应 `data`**
同登录：`token` / `expired_at`。

### 快速创建钱包
**`POST /user/register/quick`** · auth: public · anchor `#post-user-register-quick`

无需登录。创建 UID 和托管（AI）钱包，不绑定邮箱、不设登录密码。
不带 `identity_token` 是原来的设备号快速创建：同一 `idempotency_key`（缺省用设备 ID）10 分钟内重试返回同一账户。会话过期后，同一 `X-Device-ID` 用 `method=uid` 续登。这条路换设备必须先绑定邮箱。下面的 passkey 不走这条。
带 `identity_token` 走 passkey。**不强制绑定邮箱，引导页可以跳过。** 跳过之后不调补邮箱接口，账号没有邮箱也能用。回来登录、换设备，都是再调本接口并带一份新的 identity token，不要求邮箱，也不走 `method=uid`。以后要补，再按「补邮箱」三步做。客户端不要拦截退出，也不要提示「没绑邮箱就找不回钱包」。
创建成功后，用返回登录态调 `POST /wallet/{group_id}/mnemonic` 读取助记词。`group_id` 在 `GET /wallet` 里。响应里的助记词是加密的，见「导出助记词」。这一步不要求谷歌验证器。可以反复导出，服务端不会删掉。这次之前已经建好的钱包没有助记词，会返回 `wallet.mnemonic_unavailable`。
客户端先用 Privy 完成 passkey，并关掉 Privy 的嵌入式钱包，再把 identity token 放进 `identity_token`。服务端验签通过、且关联账号里有 passkey，才继续。验签失败直接拒绝，不会退回去建一个没绑定的钱包。
同一个 Privy 用户号只对应一个 UID。第一次调用创建托管钱包，响应里 `created` 为 true。之后同一把 passkey 再调本接口是登录，不再建钱包，响应里没有 `created`。
**Body**
- `wallet_name` — 托管钱包名，可空。passkey 仅第一次创建时用
- `referral_code` — 邀请码，可空。也认 inviteid。passkey 仅第一次创建时用。红包创建时记下的码停用后仍按快照归因；带了红包口令且开了绑定关系时以红包快照为准
- `envelop_no` — 红包口令，可空。也认 envelopNo、envelop_id。只在第一次创建账号时生效。红包开启了绑定邀请关系时，用红包创建时保存的邀请码建立上下级，邀请码之后停用也放行
- `idempotency_key` — 幂等键，可空，默认 X-Device-ID。带 identity_token 时忽略
- `identity_token` — Privy identity token，可空。有值则按 passkey 创建或登录
**响应 `data`**
- `token` — access token，放进 Authorization
- `expired_at` — 过期时间
- `created` — 仅 passkey 第一次创建时为 true；再次登录省略
**客户端对接**

### 补邮箱
_(non-endpoint section, anchor `#section`)_

Passkey 或快速创建的账号没有邮箱。这一步可以跳过，跳过就不要调下面三个接口。不补邮箱不影响 passkey 登录，也不影响导出助记词。
要补的时候再做，三步都要带登录后的 `Authorization`。
1. `POST /common/send_verify`，`source` 为 `update_email`，`email` 为要绑定的新邮箱
2. `POST /user/email/exchange`，带这个邮箱和 6 位验证码，拿到 24 位 `token`
3. `PUT /user/email`，`email_out` 为新邮箱，`token_out` 为上一步的 token。还没有旧邮箱时不要传 `token_in`
发验证码和换 token 见「发验证码」「验证码换一次性 token」。写入见「改邮箱」。

### 导出助记词
**`POST /wallet/:id/mnemonic`** · auth: login · anchor `#post-wallet-id-mnemonic`

**需登录**。`:id` 是 `GET /wallet` 里的 `group_id`。导出这一组托管钱包的 12 个英文助记词。EVM 地址由 `m/44'/60'/0'/0/0` 推出，Solana 地址由 `m/44'/501'/0'/0'` 推出。
可以反复导出，服务端保留这串助记词。私钥也留在服务端用来签名。这次改动之前创建的钱包没有助记词，返回 `wallet.mnemonic_unavailable`。不要求已绑定邮箱。创建钱包后第一次读取不做校验，请求体只要 `public_key`。已经导出过再请求，不要谷歌验证器，提现场景开着时再带 `security_password` 或 `security_ticket`（场景 `withdraw`）。
本机清掉助记词明文之后，Thumb 登录和 Anubis 发币交易不要在本地签。改调「代签个人消息」和「代签交易」。
助记词不出现在 JSON 明文里。客户端每次请求临时生成一对 P-256 密钥，私钥留在设备上，公钥放进 `public_key`。服务端另生成一对临时密钥，用 ECDH 共享秘密加密助记词。这套临时密钥用完即丢，下次导出重新生成。
`public_key` 和 `ephemeral_public_key` 的编码同生物识别「公钥怎么编码」：标准 Base64，65 字节未压缩点 `0x04 || X || Y`，或 X.509 SubjectPublicKeyInfo 的 DER。响应里的 `ephemeral_public_key` 固定是 65 字节未压缩点的 Base64。
解密：
1. 用客户端私钥和服务端 `ephemeral_public_key` 做 P-256 ECDH，得到共享秘密
**Body**
- `public_key` — 本次临时 P-256 公钥。65 字节点或 SPKI DER，标准 Base64。不要传私钥
**响应 `data`**
- `ephemeral_public_key` — 服务端临时公钥，65 字节未压缩点的 Base64
- `nonce` — AES-GCM 的 12 字节 nonce
- `ciphertext` — 密文加 16 字节 tag。解开后是同一串助记词

### 发验证码
**`POST /common/send_verify`** · auth: public · anchor `#post-common-send-verify`

无需登录。注册 / 忘记密码 / 2FA / 改邮箱等先拿邮箱验证码。成功 HTTP `201`。注册、忘记密码、绑定谷歌验证器在离开验证码页前再调 `POST /common/check_verify`。
**Body**
- `email` — 邮箱
- `source` — login | register | forget_password | reset_password | update_email | two_factor | delete_wallet | invite_withdraw | reset_security_password
- `language` — 可空。邮件文案：en | zh | zh-CN | zh-HK | zh-TW | ja | ko | vi。空则读 Accept-Language，都没有用英文
**响应 `data`**
成功即可，载荷可空。验证码写入 Redis，约 10 分钟有效。邮件主题和正文按 `language` 或 `Accept-Language` 出简体、繁体、英文、日文、韩文、越南文，品牌名是 AC Wallet。`source` 为 `forget_password` 或 `reset_password` 时，邮箱未注册返回 `account.no_binding_email`，不发送验证码。

### 校验验证码
**`POST /common/check_verify`** · auth: public · anchor `#post-common-check-verify`

无需登录。注册、忘记密码、绑定谷歌验证器的验证码和下一页（登录密码或扫码）分开填写。在验证码页调用本接口，错误停在当前页。本接口 **不消耗** 验证码，下一步原接口仍会再校验并消耗。
`source=register` 时，已注册邮箱优先返回 `account.email_already_exists`，先于 `account.verify_code_expired` 和 `account.invalid_verify_code`。`source=forget_password` 或 `reset_password` 时，邮箱未注册优先返回 `account.no_binding_email`。`source=two_factor` 时邮箱不存在返回 `account.not_found`。同一邮箱每分钟最多 5 次，同一 IP 每分钟最多 10 次。
**Body**
- `email` — 邮箱
- `source` — register | forget_password | reset_password | two_factor
- `verify_code` — 6 位邮箱验证码，约 10 分钟有效
**响应 `data`**
成功即可，载荷可空。

### 外部钱包 nonce
**`POST /user/wallet/nonce`** · auth: public · anchor `#post-user-wallet-nonce`

无需登录。WalletConnect / 外部钱包登录或注册前先调本接口，拿到 **待签原文**（签文本，不是发交易、不是 approve）。约 10 分钟有效，校验成功后作废，防重放。同一 `chain + address` 再次请求会覆盖旧 nonce。
客户端必须把返回的 `message` **原样**交给钱包签名，不要自己拼文案。
**调用顺序**
1. 钱包连上，拿到 `chain` + `address`
2. `POST /user/wallet/nonce`
3. EVM 用 `personal_sign` 签 `message`；Solana 用 `signMessage` 签 `message`
4. 已有账号：`POST /user/login`，`method=wallet`，`credential` 填签名
5. 新账号：`POST /user/register/wallet`，`signature` 填签名
WalletConnect（EVM）常见写法：把 `message` 转成 `0x` + UTF-8 hex，再 `personal_sign`，参数顺序为 `[hexMessage, address]`。提交登录/注册时 `message` 仍传本接口返回的原文，不要传 hex。
**Body**
- `chain` — 链：bsc | base | ethereum | solana 等
- `address` — 即将签名的地址；EVM 会转小写
**响应 `data`**
- `nonce` — 一次性随机串，已写入 Redis
- `message` — 待签原文，钱包弹窗展示并签名
- `expired_at` — 过期时间，约 10 分钟
`message` 实际为多行文本，示例：
- `AC Wallet identity verification`
- `Wallet`
- `Network`
- `Purpose`
- `Fee`
- `This request will not send a transaction or approve any assets.`
- `Nonce`
- `Expires`
失败常见 `error.reason`：`account.wallet_nonce`（过期、未申请、或提交的原文对不上）；登录/注册验签失败为 `account.wallet_verify`。AstraCore 邀请码查询失败不影响登录和注册。

### 钱包登录 / 注册
**`POST /user/register/wallet`** · auth: public · anchor `#post-user-register-wallet`

无需登录。先 `POST /user/wallet/nonce` 拿到可读签名文案，用户用钱包 **签这段文本**（EVM：`personal_sign`；Solana：`signMessage`）后再提交。签名只用于证明钱包归属并创建/登录 UID，**不会使用外部钱包资产**。地址已是某个用户的登录钱包，或已是某个用户的托管钱包，都直接登录原来的用户 ID，不看是否绑过 Google，也不再建一套托管钱包。两种都对不上才创建新 UID 和托管钱包。用托管钱包签名登录时，不改原来的登录钱包地址。`message` 必须是 nonce 接口返回的原文。签名校验通过后消耗 nonce。连接钱包不走 2FA。
新账号会记下签名链和 `external_wallet`（钱包产品名，如 `MetaMask`、`OKX Wallet`、`Trust Wallet`）。地址已有账号时，这两项还空着才会补上，已经记过的不覆盖。安全中心读 `GET /user/bootstrap` 的 `profile.external_wallet`。`wallet_name` 仍是托管钱包名，不是 MetaMask 这种产品名。不传 `external_wallet` 时，安全中心里的钱包产品名是空字符串。
EVM 新地址在验签通过后，服务端向 AstraCore 同步邀请码。地址已在 AC 注册且邀请码未被占用时，本账户邀请码写成钱包返回的 `inviteCode`（区分大小写）。未注册、查询失败、或邀请码已被占用，都由本系统生成邀请码，登录和注册继续。这只同步展示码，不建立 AC 侧的上下级。地址已在本系统则直接登录，不再查询。Solana 不查询，邀请码仍由本系统生成。
**Body**
- `chain` — 链
- `address` — 签名地址
- `message` — nonce 接口返回的原文
- `signature` — 签名
- `challenge` — 人机校验挑战串
- `wallet_name` — 新用户托管钱包名，可空
- `external_wallet` — 外部钱包产品名，可空，最长 64。安全中心「连接外部钱包」用这个
- `envelop_no` — 红包口令，可空。也认 envelopNo、envelop_id。只在这次是新建账号时生效。红包开启了绑定邀请关系时，用红包创建时保存的邀请码建立上下级，邀请码之后停用也放行。地址已有账号则直接登录，不改邀请关系
**响应 `data`**

### 忘记密码
**`POST /user/forget_password`** · auth: public · anchor `#post-user-forget-password`

无需登录。邮箱验证码和 Google 验证码完成一种即可：走邮箱就先 `source=forget_password` 发验证码，验证码页再 `POST /common/check_verify`；账号已绑定 Google 时也可以只传 `google_code`。两个都不传返回 428 `account.2fa_required`，`metadata.otp` / `metadata.totp` 表示可用的方式。没绑 Google 却只传 `google_code` 返回 `account.2fa_not_set`。邮箱未注册时发码、预校验和本接口都优先返回 `account.no_binding_email`，不进入重置。新密码规则同注册。成功后 **撤销该账户全部会话**，并加上 24 小时冷却。冷却期间不能往外转账、提现返佣。跨链兑换、合约划转、创建代币不受这把冷却限制。`check_verify` 不消耗验证码，本接口…
**Body**
- `email` — 已绑定邮箱
- `password` — 新登录密码
- `challenge` — 人机校验挑战串
- `verify_code` — 6 位邮箱验证码。与 google_code 二选一，都传时按邮箱码校验
- `google_code` — 6 位 Google 验证码。已绑定 Google 时可代替邮箱验证码
**响应 `data`**
成功即可，载荷可空。

### 登出
**`DELETE /user/logout`** · auth: login · anchor `#delete-user-logout`

**需登录**。清当前设备会话。
**响应 `data`**
成功即可，载荷可空。

### 引导信息
**`GET /user/bootstrap`** · auth: login · anchor `#get-user-bootstrap`

**需登录**。登录后首屏拉用户资料、2FA、未读数。安全中心也读这份 `profile`。
`profile.external_wallet` 为 `null` 时不要展示「已关联外部钱包」。不为 `null` 时列表状态是「已关联」，点开展示：
- 连接外部钱包：`name`。客户端没传时是空字符串，留空，不要自己填成 MetaMask
- 钱包网络：`chain`。接口是小写链名，展示用大写，例如 `bsc` 显示 `BSC`
- 钱包地址：`address`。缩短和复制由客户端做
邮箱、快速创建、passkey 且没有外部钱包地址时，这个字段是 `null`。这次改动之前已经用钱包注册的账号，地址马上有，链要等下一次钱包登录才补上，补上前 `chain` 是 `""`。
`profile.role` 是身份，字符串枚举：`user` 普通用户，`agent_root` 总代，`agent_sub` 总代下级。上级成为总代之后才绑上来的，这个用户自动是 `agent_sub`；上级成为总代之前就被邀请的，仍是 `user`。上级是总代下级、普通用户，或者还没有上级时，是 `user`；总代下级拉来的人要当代理商，得由后台单独授予。`profile.quota` 是当前节点额度，百分数字符串，`"45"` 表示 45%，没有额度时是 `"0"`。`profile.invite_codes` 是这个用户的全部邀请码。`profile.wallets` 同时列出登录钱包和托管钱包，`type` 用字符串枚举区分。
**响应 `data`**
- `unread_message` — 未读消息数
- `balance` — 展示用余额，可能为 0
- `profile`
  - `id` — 用户 ID
  - `email` — 邮箱，可空
  - `google_id` — Google 绑定，可空
  - `apple_id` — Apple 绑定，可空
  - `address` — 钱包登录地址，可空
  - `nickname` — 昵称
  - `avatar` — 头像
  - `two_factor` — 是否已绑定 Google 验证器
  - `security_password` — 是否已设置 6 位安全密码；设置后不可关闭
  - `email_bound` — 是否已绑定邮箱
  - `has_login_password` — 是否已设置登录密码
  - `passkey_bound` — 是否已用 passkey 绑定。true 时换设备走快速创建的 identity_token，不要走 uid 免密
  - `status` — 账号状态
  - `invite_code` — 主邀请码，可空
  - `role` — 身份：user 普通用户 | agent_root 总代 | agent_sub 总代下级
  - `quota` — 当前节点额度，百分数字符串。45 表示 45%
  - `invite_codes` — 全部邀请码。没有时是空数组
    - `code` — 邀请码，大小写按创建时保留
    - `status` — active 可绑定 | disabled 不能再绑新人
    - `system` — true 是注册时生成的主码
    - `channel` — 渠道名
    - `remark` — 备注
    - `rate` — 分给新用户的比例，小数。0.1 = 10%
    - `invite_url` — 邀请页。没配域名时为空字符串
    - `created_at` — 创建时间。补出来的主码可能为空字符串
  - `wallets` — 登录钱包和托管钱包。没有时是空数组
    - `type` — login 登录钱包 | custodial 托管钱包
    - `chain` — 链。登录钱包还没记过链时，EVM 为 evm，Solana 为 solana
    - `address` — 地址
    - `name` — 登录钱包是产品名，托管钱包是钱包组名称。可空
    - `group_id` — 托管钱包的组 ID。登录钱包为空字符串
    - `type` — 托管钱包
    - `chain` — 这条托管钱包所在的链
    - `address` — 托管地址。同一组 EVM 链通常是同一个地址
    - `name` — 托管钱包名
    - `group_id` — 钱包组 ID
  - `created_at` — 注册时间
- … (+26 more lines, see raw HTML)

### 更新资料
**`PUT /user/profile`** · auth: login · anchor `#put-user-profile`

**需登录**。改昵称或头像，字段均可空。
**Body**
- `nickname` — 昵称，最长 15，可空
- `avatar` — 头像 URL，可空
**响应 `data`**
成功即可，载荷可空。

### 开启 2FA
**`POST /user/two-factor`** · auth: login · anchor `#post-user-two-factor`

**需登录**。绑定谷歌验证器时，验证码页先 `POST /common/check_verify`（`source=two_factor`），通过后再调本接口。本接口仍会校验并消耗邮箱验证码，返回 otpauth URI，客户端生成二维码。无邮箱的账号按实现跳过邮箱验证码。
**Body**
- `verify_code` — 6 位邮箱验证码；无邮箱可按实现省略校验失败
**响应 `data`**
字符串，otpauth URI，例如 `otpauth://totp/AstraCore:user@example.com?secret=...`。

### 确认 2FA
**`POST /user/two-factor/confirm`** · auth: login · anchor `#post-user-two-factor-confirm`

**需登录**。用谷歌验证器当前 6 位码确认绑定。绑定本身不加冷却。之前重置或关闭过验证器留下的冷却照常计时。重置后换绑新验证器，就是再走一次「开启 2FA」和本接口，用新验证器生成的码确认。
**Body**
- `code` — 谷歌验证器 6 位
**响应 `data`**
成功即可，载荷可空。

### 关闭 2FA
**`DELETE /user/two-factor`** · auth: login · anchor `#delete-user-two-factor`

**需登录**。成功后加上 24 小时冷却。冷却期间不能往外转账、提现返佣。跨链兑换、合约划转、创建代币不受限制。剩余时间在 `GET /user/bootstrap` 的 `transfer_lock_ttl`。
**Body**
- `code` — 谷歌验证器 6 位
- `password` — 登录密码
**响应 `data`**
成功即可，载荷可空。

### 重置 2FA
**`POST /user/two-factor/reset`** · auth: login · anchor `#post-user-two-factor-reset`

**需登录**。密码 + 邮箱验证码 + 旧谷歌码。成功后加上 24 小时冷却，范围同「关闭 2FA」。
**Body**
- `password` — 登录密码
- `verify_code` — 6 位邮箱验证码
- `google_code` — 旧谷歌验证器 6 位
**响应 `data`**
成功即可，载荷可空。随后需重新走开启 / 确认。

### 登录日志
**`GET /user/login-logs`** · auth: login · anchor `#get-user-login-logs`

**需登录**。安全页登录历史。
**Query**
- `offset` — 页码
- `limit` — 每页
**响应 `data`**
分页 `{ total, list }`。list 元素：
- `id` — 日志 ID
- `user_id` — 用户
- `method` — password | wallet | google | apple | uid | passkey
- `source` — web | app-android | app-ios | app-generic
- `device_model` — 设备型号
- `device_id` — 设备 ID
- `login_ip` — IP
- `fail_reason` — 失败原因，成功可空
- `created_at` — 时间
- `updated_at` — 更新

### 验证码换一次性 token
**`POST /user/email/exchange`** · auth: login · anchor `#post-user-email-exchange`

**需登录**。改邮箱前，对新邮箱用 `source=update_email` 发验证码，再换成 24 位一次性 token。每分钟最多 3 次。
**Body**
- `email` — 新邮箱
- `code` — 6 位验证码
**响应 `data`**
- `token` — 24 位一次性 token
- `expired_at` — 约 10 分钟后过期

### 改邮箱
**`PUT /user/email`** · auth: login · anchor `#put-user-email`

**需登录**。`token_out` 是新邮箱换来的 token。还没有邮箱时只传 `email_out` 和 `token_out`。已经绑过邮箱时，旧邮箱的 `token_in` 和 Google 验证码 `google_code` 完成一种即可，`google_code` 只在已绑定 Google 时可用。两个都没有返回 `account.invalid_verify_code`。首次绑定邮箱不加冷却；换绑邮箱后加上 24 小时冷却，范围同「关闭 2FA」。
**Body**
- `email_out` — 新邮箱
- `token_out` — 新邮箱一次性 token
- `token_in` — 旧邮箱一次性 token。已有旧邮箱时与 google_code 二选一；首次绑定不传
- `google_code` — 6 位 Google 验证码。已有旧邮箱且已绑定 Google 时可代替 token_in
**响应 `data`**
成功即可，载荷可空。

### 改密码
**`PUT /user/password`** · auth: login · anchor `#put-user-password`

**需登录**。须已绑定邮箱，否则返回 `account.no_binding_email`。新密码规则同注册：8-20 位，字母和数字都要有。
已设置登录密码时，`password` 是当前密码，不传返回 `OldPassword is a required field`，密码错误返回 `account.wrong_password`。当前密码通过后还要一种验证：邮箱验证码（`source=reset_password`）或 Google 验证码，Google 只在已绑定时可用。两个都不传返回 428 `account.2fa_required`，`metadata.otp` / `metadata.totp` 表示可用的方式。首次绑定邮箱后还没有登录密码（`GET /user/bootstrap` 里 `profile.has_login_password` 为 false）时，`password` 和验证码都不传，只传 `new_password` 完成首次设置。首次设置不加冷却；修改已有密码后加上 24 小时冷却，范围同「关闭 2FA」。
**Body**
- `password` — 当前密码；尚未设置登录密码时不传
- `new_password` — 新密码，8-20 位，字母+数字
- `verify_code` — 6 位邮箱验证码（source=reset_password）。修改已有密码时与 google_code 二选一，都传时按邮箱码校验
- `google_code` — 6 位 Google 验证码。已绑定 Google 时可代替邮箱验证码
**响应 `data`**
成功即可，载荷可空。

### 设置安全密码
**`POST /user/security-password`** · auth: login · anchor `#post-user-security-password`

**需登录**。6 位数字，账号级。设置成功后不可关闭或解绑，只能修改或重置。登记生物识别公钥之前必须先调这个接口。场景开关关着时，业务接口不再因为设过密码就强制验这 6 位。
**Body**
- `password` — 6 位数字
- `confirm_password` — 再次确认，须一致
**响应 `data`**
成功即可，载荷可空。

### 修改安全密码
**`PUT /user/security-password`** · auth: login · anchor `#put-user-security-password`

**需登录**。总开关开着时，`old_password` 和 `security_ticket` 二选一。票据的场景必须是 `settings`（先 `POST /user/biometric/challenge` 再 `POST /user/biometric/assert`）。总开关关着时只能传原密码。不能只靠指纹重置一个忘了的密码，那条走下一节。
成功后服务端作废该用户全部设备公钥，并作废还没用的票据。总开关和三个场景开关保持原样。这台设备的 `device_registered` 变为 false，要重新 `POST /user/biometric/device` 之后指纹才能再签。在此之前场景若开着，用新的 6 位密码。
**Body**
- `old_password` — 原 6 位。与 security_ticket 二选一，用票据时省略
- `security_ticket` — settings 场景票据。用原密码时省略
- `new_password` — 新 6 位
- `confirm_password` — 再次确认

### 重置安全密码
**`POST /user/security-password/reset`** · auth: login · anchor `#post-user-security-password-reset`

**需登录**。忘记安全密码时使用。不能用生物识别、也不能用 `security_ticket`。已绑定 Google 时 `method` 可选 `otp`（邮箱，`source=reset_security_password`）或 `totp`；未绑定 Google 只能 `otp`。成功后同样作废全部设备公钥和未使用票据，总开关和场景开关不变，需要重新登记公钥。
**Body**
- `method` — otp 邮箱 | totp Google
- `verify_code` — 对应验证码
- `new_password` — 新 6 位
- `confirm_password` — 再次确认

### 验证安全密码
**`POST /user/security-password/verify`** · auth: login · anchor `#post-user-security-password-verify`

**需登录**。查看私钥 / 助记词，以及「打开 App」开关开着时解锁界面，都调这个接口。总开关开着时 `password` 和 `security_ticket` 二选一，票据场景必须是 `settings`。总开关关着时只能传 6 位密码。这个接口不受交易、提现、打开 App 三个场景开关影响，调用了就一定验。连续密码错误达到阈值会锁定，`reason` 为 `account.security_password_locked`。票据错误不计入密码错误次数。
**Body**
- `password` — 6 位安全密码。与 security_ticket 二选一
- `security_ticket` — settings 场景票据。用密码时省略
`GET /user/bootstrap` 的 `biometric` 和下面查询接口是同一份状态。`biometric` 为 `null` 时不要当成全部关闭，改调查询接口。

### 申请设备 OTP
**`POST /user/two-factor/otp`** · auth: login · anchor `#post-user-two-factor-otp`

**需登录**。Web 端发起，App 端再拉码。10 分钟内已有码则不重新生成。首次生成 HTTP `201`。
**响应 `data`**
成功即可，载荷可空。

### 拉取设备 OTP
**`GET /user/two-factor/otp`** · auth: login · anchor `#get-user-two-factor-otp`

**需登录**。仅 App（非 web）可拉。返回 6 位码后原 key 会改名，避免重复拉取。
**响应 `data`**
- `code` — 6 位设备 OTP

### 注销账号
**`DELETE /user/reregister`** · auth: login · anchor `#delete-user-reregister`

**需登录**。软删当前账号（邮箱加后缀、状态改为已删除），便于同一邮箱重新注册。已绑定的 passkey 一并解开，同一把 passkey 可以再开一个新 UID。
已绑定邮箱时必须带邮箱验证码（`source=delete_wallet`），不认 Google 验证码。没带返回 428 `account.2fa_required`。没有邮箱的账号不用验证码。
**Body**
- `verify_code` — 6 位邮箱验证码（source=delete_wallet）。已绑定邮箱时必填；没有邮箱时不传
**响应 `data`**
成功即可，载荷可空。

### 上传头像预签名
**`POST /assets/avatar`** · auth: login · anchor `#post-assets-avatar`

**需登录**。拿 S3 预签名后由客户端 PUT 文件，再 `PUT /user/profile` 把 `avatar` 写成 `access_url`。
**Body**
- `content_length` — 字节数
- `content_md5` — 32 位 hex MD5
- `content_type` — 图片 MIME
**响应 `data`**
HTTP 多为 `201`。
- `key` — 对象 key
- `access_url` — 最终访问 URL
- `presigned_url` — 上传地址
- `method` — 上传方法
- `signed_headers` — 上传时要带的头

---

## 3. 搜索 {#3-search}

Source: `docs/api-raw/search.html` · 4 endpoints, 4 sections

### 搜索
**`GET /search`** · auth: public · anchor `#get-search`

无需登录。带登录态时 `favorited` 为当前用户是否已收藏。
**Query**
- `text` — 关键字或合约地址，最长 256
- `chain` — 限定链；可空则全链
**响应 `data`**
- `exact` — 是否精确命中合约
- `entries`
  - `chain` — 链
  - `symbol` — 符号
  - `name` — 名称
  - `address` — 合约
  - `description` — 描述
  - `decimals` — 精度
  - `price` — 最新价
  - `market_cap` — 市值
  - `total_supply` — 总供应
  - `logo_url` — Logo
  - `price_change_24h` — 24h 涨跌 %
  - `last_trade_at` — 最近成交，可空
  - `favorited` — 是否已收藏；未登录可省略
  - `extend`
    - `liquidity` — 流动性
    - `holders` — 持币人数
    - `allowed_trade` — 是否允许交易
    - `volume_24h` — 24h 成交额
    - `top10_holder_percent` — 前十持仓占比，可空

### 热搜
**`GET /search/hot`** · auth: public · anchor `#get-search-hot`

无需登录。
**响应 `data`**
- `list`
  - `keyword` — 展示文案
  - `chain` — 链
  - `target_type` — 跳转类型
  - `target_value` — 跳转值，一般为合约

### 搜索历史
**`GET /user/search-history`** · auth: login · anchor `#get-user-search-history`

**需登录**。
**响应 `data`**
- `list`
  - `keyword` — 搜索词
  - `chain` — 链，可空
  - `searched_at` — 搜索时间

### 清空搜索历史
**`DELETE /user/search-history`** · auth: login · anchor `#delete-user-search-history`

**需登录**。成功即可，载荷可空。

---

## 4. 代币详情 {#4-token}

Source: `docs/api-raw/token.html` · 36 endpoints, 39 sections

### 代币详情
**`GET /token/:chain/:address`** · auth: public · anchor `#get-token-chain-address`

无需登录。HTTP 缓存约 15 秒，key 带 tok Redis 版本戳（持币数/成交时间/更新时间/流动性），源数据变了会换 key，避免脏读。稿上首屏「市值 / 24h 成交量 / 24h 涨跌幅 / 流动性 / 持币地址」对应 `market_cap`、`volume_24h`、`price_change_24h`、`liquidity`、`holder_count`。交易信息四个时段读 `windows`。市场信息的流通量、最大供应、完全稀释估值读 `circulating_supply`、`max_supply`、`fdv`。
**路径参数**
- `chain` — 链：solana | bsc | base | anubis | robinhood
- `address` — 代币合约地址；EVM 小写
**响应 `data`**
- `chain` — 链
- `address` — 代币地址
- `symbol` — 符号
- `name` — 名称
- `decimals` — 精度
- `description` — 描述，可空
- `deployer_address` — 创建者地址
- `block_created_at` — 链上创建时间
- `website_url` — 官网，可空
- `twitter_url` — Twitter，可空
- `discord_url` — Discord，可空
- `telegram_url` — Telegram，可空
- `logo_url` — Logo
- `meta_url` — 元数据 URI
- `total_supply` — 总供应量（可读单位）
- `last_price_usd` — 最新 USD 价
- `last_price_updated_at` — 价格更新时间，可空
- `created_at` — 入库时间，可空
- `updated_at` — 更新时间，可空
- `is_security_checked` — 是否已做过安全检测
- `bonding_curve` — 内盘进度 0~100，外盘/非 meme 可省略
- `protocol` — 发射协议，非 meme 可省略
- `migrated_at` — 内盘迁移完成时间 Unix 秒。未迁移省略。K 线按这个时间打点
- `inner_pool` — 内盘池地址。K 线请求带上，和代币 K 线合并
- `outer_pool` — 外盘池地址。和 inner_pool 一起传给 K 线
- `market_cap` — 市值 = circulating_supply × last_price_usd
- `volume_24h` — 24h 成交额 USD；无统计可省略
- `price_change_24h` — 24 小时涨跌幅 % = (当前价 - 24h 前价) / 24h 前价 × 100；没有 24h 前价格时省略
- `liquidity` — 代币流动性 USD；无数据可省略
- `holder_count` — 持币地址数；无数据可省略
- `tx_count` — 24 小时成交笔数，等于 windows.24h.tx_count；为 0 时省略。行情页顶部「交易数」
- `circulating_supply` — 流通供应量；Redis 没写流通量时等于 total_supply
- `max_supply` — 最大供应量；目前没有单独字段，等于 total_supply
- `fdv` — 完全稀释估值 = max_supply × last_price_usd
- `windows` — 交易信息。5m / 1h / 24h 来自统计窗口；4h 见下方说明
  - `5m`
    - `price_change` — 涨跌幅 %；没有窗口前价格时省略
    - `volume` — 总交易额 USD
    - `buy_volume` — 买入额 USD
    - `sell_volume` — 卖出额 USD
- … (+94 more lines, see raw HTML)
`is_dividend` 为 `true` 时展示分红入口。BSC 和 Robinhood 的 flap（地址以 `7777` 结尾，或 `protocol=flap`）总是返回。另外三种要等链上读数确认持币分红后才返回：Robinhood 的 real.fun（RWA，手续费换成 USDG 分给持有者）、Robinhood 的 coinbarrel（Hook V5，且已经有持币奖励入账）、BSC 的 four.meme 税币（持有者分成大于 0，含 `four.meme.x`）。Trench 的持币领取合约还没有公开函数，不返回这个字段。`is_tax_token`、`has_dividend`、`dividend_bps` 读代币缓存 `tok:{chain}:{address}`。缓存没有或超过 10 分钟，并且这条属于上面的候选时，详情向链上读一次并写回这三个字段。不是候选时三个字段是 `false` / `0`，不打…

### 原生币价格
**`GET /token/:chain/native`** · auth: public · anchor `#get-token-chain-native`

无需登录。`:chain` 可为单链或 `all`。
**Query**
- `price_change` — true 返回涨跌结构；false 只返回价格
**单链 + `price_change=false`**
`data` 为价格字符串，例如 `"580.12"`。
**单链 + `price_change=true`**
- `price` — 当前 USD 价
- `price_1h_ago` — 1 小时前价格
- `price_change_1h` — 1 小时涨跌幅（小数，非百分比）
- `price_24h_ago` — 24 小时前价格
- `price_24h_change` — 24 小时涨跌幅（小数，非百分比）
- `updated_at` — 更新时间 Unix 秒，可省略
**`chain=all` + `price_change=false`**
- `solana` — SOL USD 价
- `bsc` — BNB USD 价
- `base` — ETH（Base 原生）USD 价
**`chain=all` + `price_change=true`**
- `bsc`
  - `price` — 当前 USD 价
  - `price_1h_ago` — 1 小时前价格
  - `price_change_1h` — 1 小时涨跌幅
  - `price_24h_ago` — 24 小时前价格
  - `price_24h_change` — 24 小时涨跌幅
  - `updated_at` — 更新时间 Unix 秒
  - `weight` — 报价权重

### 池子列表
**`GET /token/:chain/:address/pools`** · auth: public · anchor `#get-token-chain-address-pools`

无需登录。池子列表在 Redis 缓存约 60 秒，不跟成交戳失效。
**响应 `data`**
池子对象数组。
**池子对象**
- `pool_address` — 池子地址
- `protocol` — DEX / 发射协议
- `protocol_logo_url` — 协议 Logo
- `name` — 池名称，可空
- `base_token_address` — Base 代币地址
- `quote_token_address` — Quote 代币地址
- `fee` — 手续费率，可空
- `deployer_address` — 建池地址，可空
- `base_token_reserves` — Base 储备
- `quote_token_reserves` — Quote 储备
- `reserves_last_update_at` — 储备更新时间
- `tx_hash` — 建池交易 hash
- `block_created_at` — 链上建池时间
- `block_number` — 建池区块号，可空
- `is_official` — 是否官方外盘
- `is_reverse` — 交易对是否翻转
- `has_native_token` — 是否含原生币 / 包装原生币
- `quote_price_usd` — 池内最新 USD 价（字段名 quote_price_usd）
- `liquidity` — 流动性 USD
- `last_price_updated_at` — 价格更新时间
- `created_at` — 入库时间
- `updated_at` — 更新时间
- `base`
  - `chain` — Base 代币所在链
  - `address` — Base 代币地址
  - `symbol` — Base 符号
  - `name` — Base 名称
  - `decimals` — Base 精度
  - `logo_url` — Base Logo
  - `total_supply` — Base 总供应
  - `last_price_usd` — Base 最新价
- `quote`
  - `chain` — Quote 代币所在链
  - `address` — Quote 代币地址
  - `symbol` — Quote 符号
  - `name` — Quote 名称
  - `decimals` — Quote 精度
  - `logo_url` — Quote Logo
  - `total_supply` — Quote 总供应
  - `last_price_usd` — Quote 最新价

### 持有人列表
**`GET /token/:chain/:address/holders`** · auth: public · anchor `#get-token-chain-address-holders`

无需登录；带登录态时 `counts.follow` 为当前用户关注的持币地址数。按余额从高到低。稿上分类用 query `tag` 筛选。
公共持仓快照走 Redis（key 含 tok 版本戳：持币数 / 成交时间桶 / 更新时间 / 流动性整数），关注名单单独缓存，关注/取消关注会删对应 key。登录态不会把 A 用户的关注写进公共缓存。
`list` 每一行除地址和余额外，还有该地址的持仓占比、总利润、利润比例。成本读 Redis `pos:{链}:{地址}:{代币}`，大约 30 天没有新成交会过期；没有仓位时利润字段为 `"0"`。
下面 10 个字段都是持仓榜的汇总，不随 `tag` 和分页变化。前 10、前 100 各有占比、买入均价、买入涨跌幅、卖出均价、卖出涨跌幅。
占比 = 这 N 个地址余额合计 / 总供应 × 100，和详情 `top10_holder_percent` 同一口径，超过 100 收成 100。没有总供应时为 `"0"`。
买入均价 = 这些地址累计买入美元 / 累计买入数量，卖出同理。美元额不是正数的地址不计入（转账得到、或 Redis 里已经没有成本）。成本在 `pos:{链}:{地址}:{代币}`，每笔成交刷新，大约 30 天没有新成交会过期。涨跌幅和详情 `price_change` 同一口径：`(当前价 - 均价) / 均价 × 100`。正数表示当前价高于该均价。没有样本或没有当前价时，均价和涨跌幅都是 `"0"`。
**Query**
- `offset` — 页码，从 0 开始
- `limit` — 每页条数 1~100，稿上只展示前 50
- `tag` — 分类：all | follow | smart | deployer | bot | sniper | insider；缺省 all
**响应 `data`**
- `total` — 当前 tag 下列表总数
- `counts`
  - `all` — 持币地址总数
  - `follow` — 关注（需登录）
  - `smart` — 聪明钱
  - `deployer` — 开发者
  - `bot` — 机器人
  - `sniper` — 狙击者
  - `insider` — 老鼠仓
- `top10_holder_percent` — 前 10 持仓占比 %
- `top10_avg_buy_price` — TOP10 加权平均买入价 USD
- `top10_avg_buy_change` — 相对当前价的涨跌幅 %；(当前价 - 买入均价) / 买入均价 × 100
- `top10_avg_sell_price` — TOP10 加权平均卖出价 USD
- `top10_avg_sell_change` — 相对当前价的涨跌幅 %；(当前价 - 卖出均价) / 卖出均价 × 100
- `top100_holder_percent` — 前 100 持仓占比 %
- `top100_avg_buy_price` — TOP100 加权平均买入价 USD
- `top100_avg_buy_change` — 相对当前价的涨跌幅 %；(当前价 - 买入均价) / 买入均价 × 100
- `top100_avg_sell_price` — TOP100 加权平均卖出价 USD
- `top100_avg_sell_change` — 相对当前价的涨跌幅 %；(当前价 - 卖出均价) / 卖出均价 × 100
- `list`
  - `user_address` — 持有人地址
  - `balance` — 持仓数量（可读单位）
  - `holding_percent` — 持仓占比 % = 余额 / 总供应 × 100，超过 100 收成 100
  - `total_pnl` — 总利润 USD = 已实现 + 未实现；没有成本仓位时为 "0"
  - `total_pnl_percent` — 利润比例 %，不带 %；分母优先剩余成本，否则累计买入美元
  - `tags` — 标签：top10 | follow | smart | deployer | bot | sniper | insider

### 成交列表
**`GET /token/:chain/:address/transactions`** · auth: public · anchor `#get-token-chain-address-transactions`

无需登录。HTTP 缓存约 5 秒，key 带 tok 版本戳。默认只查最近 30 天。弹窗「聪明钱交易详情」用下一节，一个还有持仓的地址一行。
**Query**
- `method` — token=按代币地址；pool=按池子地址（此时路径 :address 传池地址）
- `offset` — 页码
- `limit` — 每页条数 1~100
- `trader` — 可选，按交易者过滤
- `type` — 可选，Buy | Sell | AddLiquidity | RemoveLiquidity，多个用逗号；不传只返回 Buy 和 Sell
- `begin_at` — 可选，起始时间，需与 end_at 成对
- `end_at` — 可选，结束时间
- `begin_amount_usd` — 可选，最小成交额 USD，需与 end_amount_usd 成对
- `end_amount_usd` — 可选，最大成交额 USD
- `source` — 可选，smart 时改查聪明钱成交表
**响应 `data`**
- `total` — 是否还有下一页：满页时为已跳过条数 + 本页条数 + 1，不足一页时为已跳过条数 + 本页条数。已跳过条数 = offset × limit。不是精确总数
- `list`
  - `dex` — DEX 来源
  - `protocol` — 协议名
  - `pool_address` — 池子地址
  - `tx_hash` — 交易哈希
  - `explorer_url` — 这笔交易在区块浏览器上的地址。Robinhood 为 https://robinhoodchain.blockscout.com/tx/{tx_hash}
  - `tx_type` — 类型 Buy | Sell | AddLiquidity | RemoveLiquidity
  - `trader_address` — 交易者地址
  - `base_token_address` — Base 代币
  - `quote_token_address` — Quote 代币
  - `base_token_amount` — Base 数量
  - `quote_token_amount` — Quote 数量
  - `base_token_reserves` — 成交后 Base 储备
  - `quote_token_reserves` — 成交后 Quote 储备
  - `usd_amount` — 成交额 USD
  - `usd_total` — 同成交额，部分记录才有
  - `base_token_usd_price` — Base USD 价
  - `quote_token_usd_price` — Quote USD 价
  - `trader_base_token_balance` — 交易后持有 Base 数量
  - `trader_quote_token_balance` — 交易后持有 Quote 数量
  - `tx_timestamp` — Unix 秒，部分查询有
  - `created_at` — 成交时间 RFC3339
客户端兼容别名：`hash` / `id` ≈ `tx_hash`，`type` ≈ `tx_type`，`usd_total` ≈ `usd_amount`。

### 聪明钱交易详情
**`GET /token/:chain/:address/smart-transactions`** · auth: public · anchor `#get-token-chain-address-smart-transactions`

无需登录。详情页「聪明钱交易详情」弹窗用这一条。一个地址一行，当前持仓为 0 的地址不返回。按最近一笔成交时间从新到旧。HTTP 缓存约 5 秒，key 带 tok 版本戳。
`buy_amount` / `buy_usd` 是这个地址在这枚币上的累计买入，`sell_amount` / `sell_usd` 是累计卖出，两边都有数。`holding_amount` 是还拿着的数量，`total_pnl` 是总利润（已实现 + 未实现）。统计用这个地址的全部买卖，不限 30 天。没有当前价时 `total_pnl` 只含已实现盈亏。`total_pnl_percent` 是百分数，不带 `%`。`created_at`、`tx_hash`、`tx_type` 取最近一笔成交。
**路径参数**
- `chain` — 链：solana | bsc | base | anubis | robinhood
- `address` — 代币地址；EVM 小写
**Query**
- `offset` — 页码，从 0 开始
- `limit` — 每页条数 1~100，缺省 10
**响应 `data`**
- `total` — 是否还有下一页：满页时为已跳过条数 + 本页条数 + 1，不足一页时为已跳过条数 + 本页条数。已跳过条数 = offset × limit。不是精确总数
- `list`
  - `trader_address` — 地址。一个地址只出现一次。弹窗「地址/时间」上半行
  - `created_at` — 最近一笔成交时间。弹窗「地址/时间」下半行。没有块时间时省略
  - `tx_timestamp` — 最近一笔成交时间 Unix 秒。没有块时间时省略
  - `tx_hash` — 最近一笔交易哈希
  - `explorer_url` — 最近一笔在区块浏览器上的地址。Robinhood 为 https://robinhoodchain.blockscout.com/tx/{tx_hash}
  - `tx_type` — 最近一笔是 Buy 还是 Sell
  - `buy_amount` — 这个地址累计买入数量。弹窗「买入/卖出」上半行用金额时读 buy_usd
  - `buy_usd` — 这个地址累计买入金额 USD
  - `sell_amount` — 这个地址累计卖出数量
  - `sell_usd` — 这个地址累计卖出金额 USD。弹窗「买入/卖出」下半行
  - `holding_amount` — 当前持仓数量。为 0 的地址不会出现在 list。弹窗「持仓/总利润」上半行
  - `total_pnl` — 总利润 USD。弹窗「持仓/总利润」下半行
  - `total_pnl_percent` — 总利润百分比，不带 %。正数是赚

### 强制刷新安全检测
**`GET /token/:chain/:address/security/force-update`** · auth: public · anchor `#get-token-chain-address-security-force-update`

无需登录。不缓存。会回源 GoPlus 等检测服务后写库。
**响应 `data`**
结构同详情里的 `security` 对象。

### K 线
**`GET /k-line`** · auth: public · anchor `#get-k-line`

兼容路径：`GET /api/k-line`
独立 K 线服务。无需登录。按 **代币地址** 读 Redis。传了 `pools` 时，把这些池子上还留着的 K 线和代币 K 线合成一根返回。
**Query**
- `token_address` — 代币地址，必填
- `chain_name` — 链，必填：solana | bsc | base | ...
- `end_time` — 结束时间 Unix 秒，必填
- `limit` — 根数，必填
- `interval` — 周期，必填：1s | 30s | 1m | 5m | 15m | 30m | 1h | 2h | 4h | 6h | 8h | 1d | 3d | 1w
- `pools` — 可选。内盘池、外盘池地址，逗号分隔。和代币 K 线按开盘时间合并，不改 Redis
**响应 `data`**
数组，按开盘时间从新到旧。信号列表 `GET /tools/resonance` 的 `closes` 已经是近 6 小时 5 分钟收盘价，卡片走势直接用那个字段。本接口给完整 K 线。
数组：
- `datetime` — K 线开盘时间 Unix 秒；数组第一根是最新
- `open` — 开盘价
- `high` — 最高价
- `low` — 最低价
- `close` — 收盘价；信号列表 closes 取的就是这个字段
- `vol` — 成交额 USD
- `base_token_vol` — Base 成交量
- `quote_token_vol` — Quote 成交量
- `local` — 是否本地实时合成（短周期常见）

### 税币分红信息
**`GET /trade/dividend/:chain/:address`** · auth: login · anchor `#get-trade-dividend-chain-address`

**需登录**。税率字段为 **bps**（100 = 1%）。支持 BSC / Robinhood 的 flap、Robinhood 的 real.fun（RWA，分红币是 USDG，6 位精度）、Robinhood 的 coinbarrel Hook V5、BSC 的 four.meme 税币、Anubis 的 Thumb。不是这些币时各数字为 0。Anubis Thumb 的可领、已领读代币合约的 `claimableFee` / `claimedFee`，分红币是 `quote()`（DAI）。链上已经领过、但不是从领取接口发起的，打开本接口或分红记录时按 `FeeClaimed` 补进记录。
行情胶囊用 `buy_tax_bps_str` / `sell_tax_bps_str`，这是顶部合计：代币税 + 当前交易路径的平台手续费，买卖分开加。弹层「代币买入税」「代币卖出税」用 `token_buy_tax_bps_str`、`token_sell_tax_bps_str`，不要用合计。平台行用 `platform_name`、`platform_logo_url`、`platform_fee_bps_str`，图标直接加载 `platform_logo_url`。平台买卖手续费相同，只展示一个数。`platform_name` 为空就不要画平台行。代币税确认是 0 时文案是 `0%`，顶部合计等于平台费。还在曲线上的 PumpFun、FlapSwap 平台费是 `0.3%`；毕业后换成外盘池手续费，名称和图标一起换。分红比例、最低持仓仍只描述代币税。详情 `security` 里同一套字段是 `buy_tax_st…
**路径参数**
- `chain` — bsc、robinhood 或 anubis
- `address` — 税币地址
**响应 `data`**
- `chain` — 链
- `token` — 税币地址（小写）
- `is_tax_token` — 是否税币（买卖税 > 0）
- `has_dividend` — 链上 dividendBps > 0 才为 true
- `claimable` — 当前可领（分红币可读单位）；未登录为 0
- `claimed` — 已领取累计
- `claimable_raw` — 可领原始精度
- `dividend_token` — 分红发放币；全 0 地址表示原生 BNB
- `dividend_token_symbol` — 分红币符号
- `buy_tax_bps` — 顶部买入总费率 bps。代币买入税 + 平台手续费。3.3% + 0.3% = 360。前端显示用 buy_tax_bps_str
- `sell_tax_bps` — 顶部卖出总费率 bps，卖出方向单独相加。前端显示用 sell_tax_bps_str
- `token_buy_tax_bps` — 代币买入税 bps，不含平台手续费。弹层用 token_buy_tax_bps_str
- `token_sell_tax_bps` — 代币卖出税 bps，不含平台手续费
- `platform_fee_bps` — 当前交易路径的平台手续费 bps，买卖相同。曲线上的 PumpFun / FlapSwap 是 30（0.3%）；毕业后是外盘池手续费。不进分红比例
- `dividend_bps` — 税中分给持有者的比例 bps。只描述代币税，不含平台手续费。前端显示用 dividend_bps_str
- `burn_bps` — 税中销毁比例 bps。前端显示用 burn_bps_str
- `lp_bps` — 税中回流流动性比例 bps。前端显示用 lp_bps_str
- `market_bps` — 税中市场/金库比例 bps。前端显示用 market_bps_str
- `buy_tax_bps_str` — 顶部买入总费率文案，和 security.buy_tax_str 是同一个合计
- `sell_tax_bps_str` — 顶部卖出总费率文案
- `token_buy_tax_bps_str` — 代币买入税文案。确认是 0 时为 "0%"
- `token_sell_tax_bps_str` — 代币卖出税文案
- `platform_fee_bps_str` — 平台手续费文案。没有平台费时是 "0%"，这时 platform_name 为空
- `platform_name` — 当前交易路径的平台名。和 platform_fee_bps 同一条路径
- `platform_logo_url` — 平台图标。没有时为空字符串
- `dividend_bps_str` — 持有者分成文案
- `burn_bps_str` — 销毁文案
- `lp_bps_str` — 回流流动性文案
- `market_bps_str` — 市场/金库文案
- `min_share_balance` — 最低持仓要求（税币可读单位）
- `deployer` — 开发者地址
- `gas_estimate` — 领取预估 gas（原生币，约值）
- `to_address` — 分红到账地址（当前用户托管地址）；未登录为空

### 领取分红
**`POST /trade/dividend/claim`** · auth: login · anchor `#post-trade-dividend-claim`

**需登录**。HTTP 201。Gas 由用户托管地址支付。Anubis Thumb 调用代币上的 `claimFee(address[])`，数组里是该托管地址，分红打到这个地址。
**请求体**
- `chain` — bsc 或 robinhood
- `token` — 税币地址
**响应 `data`**
- `id` — 领取记录 ID，可去记录页轮询
- `claimable` — 本次领取金额快照

### 分红记录
**`GET /trade/dividend/records`** · auth: login · anchor `#get-trade-dividend-records`

**需登录**。
**Query**
- `offset` — 页码
- `limit` — 每页条数
- `status` — 可选：pending | success | failed
**响应 `data`**
- `total_dividend` — 累计已成功领取
- `claimed_total` — 同 total_dividend
- `supported_platforms` — 后台 z_configs.dividend_supported_platforms，空字符串表示不提示
- `total` — 当前筛选下记录数
- `list`
  - `id` — 记录 ID
  - `user_id` — 用户 ID
  - `chain` — 链
  - `token` — 税币地址
  - `from` — 发起领取的托管地址
  - `amount` — 领取金额
  - `dividend_token` — 分红币地址
  - `status` — pending | success | failed
  - `transaction_id` — 链上 hash，处理中可空
  - `reason` — 失败原因，成功可空
  - `created_at` — 创建时间
  - `updated_at` — 更新时间
  - `executed_at` — 成功时间，可空
  - `failed_at` — 失败时间，可空
  - `reward_token`
    - `chain` — 分红币链
    - `address` — 分红币地址
    - `symbol` — 分红币符号
    - `name` — 分红币名称
    - `decimals` — 分红币精度
    - `logo_url` — 分红币 Logo

### 是否已收藏
**`GET /user/token-favorite/:chain/:address`** · auth: login · anchor `#get-user-token-favorite-chain-address`

**需登录**。
**响应 `data`**
布尔值：`true` / `false`。

### 收藏代币
**`POST /user/token-favorite/:chain/:address`** · auth: login · anchor `#post-user-token-favorite-chain-address`

**需登录**。
**响应 `data`**
成功即可，载荷可为空。

### 取消收藏
**`DELETE /user/token-favorite/:chain/:address`** · auth: login · anchor `#delete-user-token-favorite-chain-address`

**需登录**。
**响应 `data`**
成功即可，载荷可为空。

### 收藏合约交易对
**`POST /user/token-favorite/perp/:pair`** · auth: login · anchor `#post-user-token-favorite-perp-pair`

**需登录**。路径 `pair` 为合约交易对，如 `BTC`。
**响应 `data`**
成功即可，HTTP 多为 `201`。

### 取消收藏合约交易对
**`DELETE /user/token-favorite/perp/:pair`** · auth: login · anchor `#delete-user-token-favorite-perp-pair`

**需登录**。路径同收藏。
**响应 `data`**
成功即可，载荷可空。

### 共振叙事背景
**`GET /tools/resonance/background`** · auth: public · anchor `#get-tools-resonance-background`

无需登录。详情页 AI 叙事：先用详情里的 `rsample_background*` 展示，再按 `rid` 拉全文。
**Query**
- `id` — 共振信号 UUID，即详情 rid
- `language` — zh_CN | en
**响应 `data`**
字符串，例如 `"这是一段中文叙事全文..."`。

### 交易者在该代币上的持仓分析
**`GET /trader`** · auth: login · anchor `#get-trader`

**需登录**。`trader_address` 必须是当前用户在该链的托管钱包（详情页「我的持仓」）。
**Query**
- `chain` — 链
- `trader_address` — 当前用户钱包地址
- `token_address` — 代币地址
**响应 `data`**
- `token_address` — 代币地址
- `token_symbol` — 代币符号
- `holding_amount` — 当前持仓数量
- `average_cost` — 持仓均价 USD
- `total_invested` — 累计投入 USD
- `realized_pnl` — 已实现盈亏 USD
- `total_buy` — 累计买入数量
- `total_sell` — 累计卖出数量
- `total_buy_usd` — 累计买入额 USD
- `total_sell_usd` — 累计卖出额 USD
- `buy_count` — 买入笔数
- `sell_count` — 卖出笔数
- `avg_buy` — 买入均价
- `pnl`
  - `current_price` — 当前价
  - `current_value` — 当前持仓市值
  - `unrealized_pnl` — 未实现盈亏
  - `realized_pnl` — 已实现盈亏
  - `total_pnl` — 总盈亏
  - `total_pnl_percent` — 总盈亏百分比
  - `roi` — 投资回报率 %
聪明钱地址请用 `GET /trader/smart`，Query 字段相同，无需钱包归属当前用户，但地址须在聪明钱名单内。

### 聪明钱持仓分析
**`GET /trader/smart`** · auth: login · anchor `#get-trader-smart`

**需登录**。详情页点某一个聪明钱地址。地址须在聪明钱名单。弹窗要一次列出多笔成交时用 `GET /token/:chain/:address/smart-transactions`。
**Query**
- `chain` — 链
- `trader_address` — 聪明钱地址
- `token_address` — 代币地址
**响应 `data`**
字段同 `GET /trader`。
- `token_address` — 代币地址
- `token_symbol` — 代币符号
- `holding_amount` — 当前持仓数量
- `average_cost` — 持仓均价 USD
- `total_invested` — 累计投入 USD
- `realized_pnl` — 已实现盈亏 USD
- `total_buy` — 累计买入数量
- `total_sell` — 累计卖出数量
- `total_buy_usd` — 累计买入额 USD
- `total_sell_usd` — 累计卖出额 USD
- `buy_count` — 买入笔数
- `sell_count` — 卖出笔数
- `avg_buy` — 买入均价
- `pnl`
  - `current_price` — 当前价
  - `current_value` — 当前持仓市值
  - `unrealized_pnl` — 未实现盈亏
  - `realized_pnl` — 已实现盈亏
  - `total_pnl` — 总盈亏
  - `total_pnl_percent` — 总盈亏百分比
  - `roi` — 投资回报率 %

### 交易员概览
**`GET /trader/summary`** · auth: public · anchor `#get-trader-summary`

无需登录。聪明钱详情页头部、关注列表补头像和盈亏用。地址不在聪明钱名单里也返回 200，标签为空，盈亏为 `"0.00"`。
盈亏只算窗口内对得上的买卖：同一代币先有买入额，再按卖出数量对齐买入成本，卖出额减去这段成本。窗口内只有买入或只有卖出的代币不进盈亏，也不进胜率。胜率 = 已实现盈亏大于 0 的代币数 / 有完整买卖的代币数 × 100。`pnl_24h_percent` = 24 小时已实现盈亏 / 对应买入成本 × 100。百分比是数字字符串，不带 `%`。`token_count` 是近 30 天交易过的代币数。`trade_count_7d` 是近 7 天成交笔数。
**Query**
- `chain` — 链
- `trader_address` — 交易员地址；EVM 传小写
**响应 `data`**
- `name` — 名称，取标签第一个；没有档案时为空字符串
- `avatar` — 头像；没有真实头像时按地址哈希分配默认头像
- `tags` — 标签；没有档案时为 []
- `pnl_24h` — 近 24 小时已实现盈亏 USD
- `pnl_24h_percent` — 近 24 小时已实现盈亏 / 对应买入成本 × 100
- `pnl_30d` — 近 30 天已实现盈亏 USD
- `win_rate` — 近 30 天胜率，与 win_rate_30d 相同
- `win_rate_30d` — 近 30 天胜率
- `win_rate_7d` — 近 7 天胜率
- `trade_count_7d` — 近 7 天成交笔数
- `token_count` — 近 30 天交易过的代币数

### 交易机器人地址
**`GET /assets/trade-bots`** · auth: public · anchor `#get-assets-trade-bots`

无需登录。详情页成交/持仓把机器人标成 bot。
**Query**
- `chain` — 链
**响应 `data`**
地址到来源名的映射。
- `0xbot111...` — 机器人地址 → 来源名
- `0xbot222...`

### 关注的聪明钱
**`GET /user/smart-money/follows`** · auth: login · anchor `#get-user-smart-money-follows`

**需登录**。持仓 Tab「关注」。
**响应 `data`**
每条自带头像和盈亏，不用再从 `GET /tools/signal` 里对。盈亏字段和 `GET /trader/summary` 同一套：`win_rate` 等于 `win_rate_30d`。没有成交时金额和胜率是 `"0.00"`，笔数是 `0`。
- `list`
  - `id` — 记录 ID
  - `user_id` — 用户
  - `chain` — 链
  - `address` — 地址
  - `note` — 备注，与地址簿 mark 是同一条；写入任一侧都会同步
  - `avatar` — 头像；地址没有真实头像时按地址哈希分配默认头像
  - `trader_avatar` — 交易员头像，与 avatar 相同
  - `name` — 名称，取标签第一个；没有档案时用备注，备注也没有则为空字符串
  - `tags` — 标签；没有档案时为 []
  - `pnl_24h` — 近 24 小时已实现盈亏 USD
  - `pnl_24h_percent` — 近 24 小时盈亏百分比
  - `pnl_30d` — 近 30 天已实现盈亏 USD
  - `win_rate` — 近 30 天胜率，与 win_rate_30d 相同
  - `win_rate_30d` — 近 30 天胜率
  - `win_rate_7d` — 近 7 天胜率
  - `trade_count_7d` — 近 7 天成交笔数
  - `token_count` — 近 30 天交易过的代币数
  - `created_at` — 时间

### 关注地址
**`POST /user/smart-money/follows`** · auth: login · anchor `#post-user-smart-money-follows`

**需登录**。
- `chain` — 链
- `address` — 地址
- `note` — 备注，可空

### 取消关注
**`DELETE /user/smart-money/follows`** · auth: login · anchor `#delete-user-smart-money-follows`

**需登录**。
**Body**
- `chain` — 链
- `address` — 地址
**响应 `data`**
成功即可，载荷可空。

### 地址簿备注
**`GET /user/address-book`** · auth: login · anchor `#get-user-address-book`

**需登录**。详情页给聪明钱写备注。
**Query**
- `chain` — 链
- `smart_wallet_address` — 地址
**响应 `data`**
无记录时仍返回空对象，不是 null。
- `chain` — 链
- `address` — 地址
- `mark` — 备注，可空

### 写入地址簿
**`POST /user/address-book`** · auth: login · anchor `#post-user-address-book`

**需登录**。
**Body**
- `chain` — 链
- `smart_wallet_address` — 地址
- `mark` — 备注
**响应 `data`**
对象，字段同「地址簿备注」。

### 删除地址簿
**`DELETE /user/address-book`** · auth: login · anchor `#delete-user-address-book`

**需登录**。
**Body**
- `chain` — 链
- `smart_wallet_address` — 地址
**响应 `data`**
成功即可，载荷可空。

### 交易预设
**`GET /trade/setting`** · auth: login · anchor `#get-trade-setting`

**需登录**。
**Query**
- `address` — 钱包地址，可空则返回该用户全部
- `offset` — 页码
- `limit` — 每页
**响应 `data`**
分页 `{ total, list }`。list 元素：
- `id` — 设置 ID
- `user_id` — 用户 ID
- `name` — 预设名
- `chain` — 链
- `address` — 钱包
- `trade_type` — 返回名字。BUY_LIMIT 限价买 / SELL_LIMIT 限价卖 / BUY_MARKET 市价买 / SELL_MARKET 市价卖。对应数字 0 / 1 / 2 / 3，不是 0 市价买
- `slippage_bps` — 滑点 bps，500=5%
- `auto_slippage_bps` — 自动滑点
- `mev` — 是否开 MEV 保护
- `priority_fee` — 优先费档位
- `jito_tip` — Jito tip 档位，可空
- `priority_fee_value` — 自定义优先费。EVM 填 Gwei，与订单 priority_fee_quote 相同；Solana 按 9 位精度换成每个 CU 的 micro-lamports
- `jito_tip_value` — 自定义 jito，可空
- `slots` — 快捷金额四档

### 更新交易预设
**`PUT /trade/setting/:chain/:address`** · auth: login · anchor `#put-trade-setting-chain-address`

**需登录**。路径 `chain` / `address` 为钱包。
**路径参数**
- `chain` — 链
- `address` — 钱包地址
**Body**
- `name` — 预设名
- `trade_type` — 0 限价买 BUY_LIMIT，1 限价卖 SELL_LIMIT，2 市价买 BUY_MARKET，3 市价卖 SELL_MARKET。数字或名字都行
- `slippage_bps` — 滑点 bps
- `auto_slippage_bps` — 自动滑点
- `mev` — MEV 保护。anubis 不支持，传 true 时按 false 保存
- `priority_fee` — 优先费档位
- `jito_tip` — Jito tip 档位，可空
- `priority_fee_value` — 自定义优先费。EVM 填 Gwei，与订单 priority_fee_quote 相同；Solana 按 9 位精度换成每个 CU 的 micro-lamports
- `jito_tip_value` — 自定义 jito，可空
- `slots` — 快捷金额，必须 4 档
**响应 `data`**
更新后的预设对象，字段同「交易预设」list 元素。

### 按 ID 更新交易预设
**`PATCH /trade/setting/:id`** · auth: login · anchor `#patch-trade-setting-id`

**需登录**。路径 `id` 为预设 ID。Body 同「更新交易预设」，无 `trade_type`。
**响应 `data`**
成功即可，载荷可空。

### 询价
**`GET /trade/quote/order`** · auth: login · anchor `#get-trade-quote-order`

**需登录**。下单前预览。
**Query**
- `chain` — 链：solana 以及 base bsc xone xlayer monad anubis arbitrum robinhood。solana 按两边单价估算，不走链上报价合约
- `type` — 与下单同一个 type：0 限价买、1 限价卖、2 市价买、3 市价卖。询价只分买卖，0 和 2 都是买，1 和 3 都是卖
- `payer` — 付款钱包
- `token_in` — 支付代币
- `token_out` — 得到代币
- `amount_in` — 支付数量（最小单位）
- `slippage_bps` — 滑点，可空默认 500
- `priority_fee` — 优先费，可空
**响应 `data`**
金额字段为最小单位整数（序列化成字符串/数字视网关而定），客户端按 `token_*_decimals` 换算。
- `id` — 报价 ID
- `chain` — 链
- `type` — 返回名字。BUY_LIMIT / SELL_LIMIT / BUY_MARKET / SELL_MARKET，对应请求里的 0 / 1 / 2 / 3
- `protocol` — 协议
- `payer` — 付款钱包
- `token_in` — 支付代币
- `token_out` — 得到代币
- `token_in_decimals` — 支付代币精度
- `token_out_decimals` — 得到代币精度
- `amount_in` — 支付数量（最小单位）
- `estimated_amount_out` — 预计得到
- `amount_out_min` — 滑点后最少得到
- `mev` — 是否走 MEV
- `slippage_bps` — 滑点
- `priority_fee` — 优先费
- `deadline` — 报价截止 Unix 秒
- `usd_amount` — 支付额 USD
- `token_in_price` — 支付代币单价
- `token_out_price` — 得到代币单价
- `router` — 路由合约
- `platform_fee_bps` — 平台手续费 bps。Meme 交易按链：Anubis 默认 50（0.5%），其他链默认 100（1%）。特殊代币命中后替换这一链的默认，不和池费相加。配置成 0 就是不另扣
- `platform_fee_str` — 确认页「手续费」读这个。没有配置时 Anubis 是 0.5%，其他链是 1%。兑换不走这个接口
- `routes`
  - `hop_count` — 跳数
  - `path_type` — 路径类型
  - `from_token` — 起点
  - `to_token` — 终点
  - `score` — 路径分
  - `paths`
    - `fee` — 池手续费，百万分之一。100 = 0.01%，2500 = 0.25%，10000 = 1%
    - `fee_str` — 池手续费文案。确认页不读这个，池费已经体现在预计到账里
    - `input` — 本跳输入
    - `output` — 本跳输出
    - `dex_name` — DEX
    - `liquidity` — 流动性
    - `pool_address` — 池子

### 下单
**`POST /v2/trade/order`** · auth: login · anchor `#post-v2-trade-order`

**需登录**。`POST /trade/order` 同样按交易场景校验 `security_password` 或 `security_ticket`。场景开关见账户文档「查询生物识别」。
`type` 以代码为准，不是「0 市价买」：`0` 限价买 `BUY_LIMIT`，`1` 限价卖 `SELL_LIMIT`，`2` 市价买 `BUY_MARKET`，`3` 市价卖 `SELL_MARKET`。请求传数字或这四个名字都行。市价不要传 `condition`。限价必须同时带正数 `trigger_price` 和 `condition`，缺了返回 400 `general.bad_request`。
**Body**
- `chain` — 链
- `type` — 本例是限价买。0 限价买 1 限价卖 2 市价买 3 市价卖。也可写 BUY_LIMIT / SELL_LIMIT / BUY_MARKET / SELL_MARKET
- `condition` — 限价必填，市价不传这个字段。0 EQ 等于，1 GT 大于，2 LT 小于，3 GTE 大于等于，4 LTE 小于等于
- `from` — 钱包
- `input_mint` — 支付代币
- `output_mint` — 得到代币
- `input_amount` — 支付数量（可读单位）
- `trigger_price` — 限价触发价；市价也需传
- `preset` — 预设名，可空
- `disable_balance_check` — 跳过余额检查
- `sell_all` — 卖出全部
- `mark` — 备注
- `security_password` — 交易场景开着时，与 security_ticket 二选一；场景关着不传
- `security_ticket` — trade 场景票据，60 秒一次性。见账户文档「生物识别」
- `follow_up_orders` — 止盈止损，可空。只跟在买单后面，买单成交后按每档挂一张限价卖单
  - `price_multiplier` — 价格倍数，相对买入成交价。止盈大于 1，止损在 0 和 1 之间
  - `sell_percent` — 卖出比例，0 到 1 的小数。基数是这笔买单实际到账数量，不是剩余仓位；止盈各档合计、止损各档合计都不能超过 1
  - `condition` — 1 GT 大于，2 LT 小于，3 GTE 大于等于，4 LTE 小于等于。止盈用 1 或 3，止损用 2 或 4
  - `sell_all` — 是否全卖
**响应 `data`**
订单对象，字段同「订单列表」元素，至少含 `id`。

### 按代币取消
**`DELETE /trade/order`** · auth: login · anchor `#delete-trade-order`

**需登录**。取消该代币未完成订单，包含待处理和处理中。交易代理不可用时返回 `trade.order_cancel`。
**Query**
- `address` — 代币地址，匹配 token_in 或 token_out
**响应 `data`**
已取消的订单 ID 数组。
- `"0190f7c8-1234-7000-8000-000000000001",` — 订单 UUID
- `"0190f7c8-1234-7000-8000-000000000002"`

### Gas 估价
**`GET /trade/gas/:type`** · auth: public · anchor `#get-trade-gas-type`

无需登录，仍要带公共请求头。`value` 是最小单位的单价，不是整笔要花的原生币。
- `bsc`、`base`、`monad`、`xone`、`xlayer`、`anubis`、`robinhood`：Wei，每个 gas 的单价。1 Gwei = 1e9 Wei。整笔原生币 = `value × gasLimit / 1e18`。`xone`、`xlayer`、`anubis`、`robinhood` 是固定估价，单位同样是 Wei。`low`、`medium`、`recommended` 是优先费；`high` 是含 base fee 的 max fee；`very_high` 是这份 max fee 的 2 倍。单位都是 Wei。
- `solana`：每个 compute unit 的 micro-lamports。1 lamport = 1e6 micro-lamports。整笔 lamports = `value × CU上限 / 1e6`。
- `jito`：整笔小费的 lamports。1 SOL = 1e9 lamports。SOL = `value / 1e9`。
**路径参数**
- `type` — solana | bsc | base | monad | xone | xlayer | anubis | robinhood | jito
**响应 `data`**
五档结构相同。下面是 `bsc` 的示例，`value` 为 Wei。
- `low` — 慢档
  - `value` — 最小单位，见上文按链区分
  - `min_wait_time_estimate` — 预计最短等待，毫秒。solana、jito 为 0
  - `max_wait_time_estimate` — 预计最长等待，毫秒。solana、jito 为 0
- `medium` — 标准档
  - `value` — 最小单位，见上文按链区分
  - `min_wait_time_estimate` — 预计最短等待，毫秒
  - `max_wait_time_estimate` — 预计最长等待，毫秒
- `high` — 快档。EVM 为含 base fee 的 max fee
  - `value` — 最小单位，见上文按链区分
  - `min_wait_time_estimate` — 预计最短等待，毫秒
  - `max_wait_time_estimate` — 预计最长等待，毫秒
- `very_high` — 极速档。EVM 为 high 的 2 倍
  - `value` — 最小单位，见上文按链区分
  - `min_wait_time_estimate` — 预计最短等待，毫秒
  - `max_wait_time_estimate` — 预计最长等待，毫秒
- `recommended` — 推荐档，与 medium 相同
  - `value` — 最小单位，见上文按链区分
  - `min_wait_time_estimate` — 预计最短等待，毫秒
  - `max_wait_time_estimate` — 预计最长等待，毫秒

### 交易签名
**`POST /trade/signature`** · auth: login · anchor `#post-trade-signature`

**需登录**。EVM 合约调用签名。
**Body**
- `chain` — 链
- `app_id` — 业务标识
- `calldata` — 十六进制 calldata，可带或不带 0x
**响应 `data`**
- `app_id` — 原业务标识
- `chain` — 链
- `from` — 签名钱包
- `to` — 目标合约
- `calldata` — 签名后的 calldata

### 原生币信息
**`GET /native-coin-info`** · auth: public · anchor `#get-native-coin-info`

无需登录。各链原生币与稳定币，闪兑与交易选币用。优先读管理后台「原生币/稳定币」`cms_native_coins`；表为空时才走代码默认（solana / bsc / ethereum / base）。每行 `extra.stables` 会作为 `type=stable` 一并返回，改 Logo / 稳定币 **App 不用发版**。
**响应 `data`**
对象数组。
- `chain` — 链
- `coin_address` — 合约；EVM 原生币为 wrapped 地址
- `coin_symbol` — 符号
- `coin_logo` — Logo
- `coin_price` — 参考价；稳定币为 1
- `type` — native 原生币 | stable 稳定币

### 连接
_(non-endpoint section, anchor `#section`)_

- `prod` — 生产，路径带尾斜杠
- `test` — 测试，明文 ws，路径带 /
支持匿名。详情/扫链行情 **不要求登录**。鉴权任选其一：
- `header_authorization` — Header 鉴权
- `header_x_source` — Header：web | ios | android
- `query_auth` — 或 Query ?auth=
- `query_source` — 或 Query ?source=
心跳用标准 WebSocket Ping/Pong（服务端约 10s 发 ping，60s 无数据断开）。客户端发送队列满时新消息丢弃，不断连。断线后订阅全部清空，重连必须重新 `subscribe`。

### 消息外壳
_(non-endpoint section, anchor `#section`)_

所有上下行都是同一结构。
- `id` — UUID v7；客户端发出的 id 用于匹配 ack
- `type` — subscribe | unsubscribe | batch | event | ack | error
- `topic` — 频道名；batch 可空
- `timestamp` — RFC3339
- `payload` — 业务体；subscribe 可省略
**订阅**
- `id` — 本次请求 id
- `type` — 订阅
- `topic` — 频道，取自 topics.price_info
- `timestamp` — 客户端时间
**取消订阅**
- `id` — 本次请求 id
- `type` — 取消订阅
- `topic` — 频道，取自 topics.price_info
- `timestamp` — 客户端时间
**批量**
- `id` — 批次 id
- `type` — 批量
- `timestamp` — 客户端时间
- `payload`
  - `id` — 子消息 id
  - `type` — 订阅
  - `topic` — 成交频道
  - `id` — 子消息 id
  - `type` — 订阅
  - `topic` — K 线频道
  - `id` — 子消息 id
  - `type` — 取消
  - `topic` — 扫链更新频道
**服务端 ACK**
- `id` — 对应客户端原 id
- `type` — 确认
- `topic` — 原 topic，与订阅的 topics.price_info 相同
- `timestamp` — 服务端时间
**推送**
- `id` — 服务端生成
- `type` — 事件
- `topic` — 频道
- `timestamp` — 推送时间
- `payload` — 见各频道

### 代币详情页 Topic
_(non-endpoint section, anchor `#topic`)_

频道名由 `GET /token/:chain/:address` 的 `topics` 返回，客户端原样 `subscribe`，不要自己拼接。离开详情时退订。
BNB、SOL 与普通代币同一规则：订返回的 `topics.price_info`。服务端在 quote 为原生币时，会把同一条最新价发到包装地址和纯原生地址（WBNB / `0x000…0`，WSOL / SOL 系统地址），所以详情接口用哪个地址，`price_info` 就会对应哪条。
- `price_info` — topics.price_info，80ms 合并；BNB/SOL 同样走这条
- `price_change_{pool}` — 兼容：池维度价格，同一 payload，接口不返回
- `transaction` — topics.transaction，最新成交流
- `kline` — topics.kline[interval]，K 线增量
- `native_price` — topics.native_price，全链广播
`kline` 的第三段是 **代币地址**（不是池地址）。`topics.kline` 的键：`1s` / `30s` / `1m` / `5m` / `15m` / `30m` / `1h` / `4h` / `1d`。
**3.1 `topics.price_info` / `price_change_{pool}`**
同一 payload。详情页订 `topics.price_info`。`price_change_{pool}` 仅兼容旧客户端。
- `id` — 消息 id
- `type` — 事件
- `topic` — 或 price_change_0xpool...
- `timestamp` — 推送时间
- `payload`
  - `chain` — 链
  - `address` — 代币地址
  - `pool_address` — 价格来源池
  - `price` — USD 价
  - `timestamp` — 报价时间
**3.2 `transaction_{token}`**
- `id` — 消息 id
- `type` — 事件
- `topic` — 频道
- `timestamp` — 推送时间
- `payload`
  - `id` — 交易哈希
  - `explorer_url` — 这笔交易在区块浏览器上的地址
  - `type` — Buy | Sell | Swap
  - `protocol` — DEX 协议
  - `pool_address` — 池子
  - `trader_address` — 交易者
  - `trader_base_token_balance` — 成交后 Base 持仓
  - `trader_quote_token_balance` — 成交后 Quote 持仓
  - `base_token_address` — Base 代币
  - `quote_token_address` — Quote 代币
  - `base_token_amount` — Base 数量
  - `quote_token_amount` — Quote 数量
  - `base_token_reserves` — 成交后 Base 储备
  - `quote_token_reserves` — 成交后 Quote 储备
  - `usd_amount` — 成交额 USD
  - `base_token_usd_price` — Base USD 价
  - `quote_token_usd_price` — Quote USD 价
  - `dex_source` — DEX 来源
  - `has_native_token` — 是否含原生币
  - `timestamp` — 区块时间
Quote 为原生币时，会向 `native_price` 派生一条，并同时写入该币的 `price_{chain}_{address}`（包装地址和纯原生地址各一条，每链约 3 条/秒）。
**3.3 `kline_{interval}_{token}`**
- `id` — 消息 id
- `type` — 事件
- `topic` — 频道
- `timestamp` — 推送时间
- `payload`
  - `token_address` — 代币地址
  - `datetime` — 该根 K 线开盘 Unix 秒
  - `interval` — 周期
  - `open` — 开
  - `high` — 高
  - `low` — 低
  - `close` — 收
  - `vol` — 成交额 USD
  - `base_token_vol` — Base 成交量
  - `quote_token_vol` — Quote 成交量
同一根 K 线会被多次推送（盘中刷新 high/low/close/vol），客户端按 `datetime + interval` 覆盖。
**3.4 `topics.native_price`**
广播。需要原生币计价时订 `topics.native_price`（固定为 `native_price`）。某个 BNB / SOL 的价格条不要订这条，订该币详情返回的 `topics.price_info`。
- `id` — 消息 id
- `type` — 事件
- `topic` — 频道
- `timestamp` — 推送时间
- `payload`
  - `chain` — 链
  - `price` — 原生币 USD 价
  - `pool_address` — 来源池
  - `timestamp` — 报价时间

---

## 5. 扫链 {#5-scan}

Source: `docs/api-raw/scan.html` · 3 endpoints, 7 sections

### 全局配置（扫链 Tab）
**`GET /global.json`** · auth: public · anchor `#get-global-json`

无需登录。**裸 JSON**，没有 `{ ok, data, error }` 外壳。生产环境会去掉 `anubis` / `robinhood`。
优先读管理后台「全局配置」`cms_global_config`（`config_key=default` 且 `status=published`）。payload 里已有非空 `meme_protocols` 时以 CMS 为准，运营可增删、改顺序、把 `enabled` 设为 false 下架协议，**App 不用发版**。payload 没有该字段时才注入代码白名单。`enabled=false` 的协议不会出现在本接口。
扫链 Tab 只关心 `meme_protocols`：按链分组、仅返回 `enabled=true` 的协议。测试环境 `meme_protocols.anubis` 含 `thumb`（Thumb 内盘，图标 `logo_url`）。
`networks..tokens` 是这条链的报价币。值可以是合约地址字符串，也可以是 `{address, decimals}`。只有地址时，接口按链上精度补成对象再返回，已写的 `decimals` 不覆盖。Anubis 的 USDC、USDT 是 6，WDAI 是 18；BSC 的 USDT、USDC 是 18。
- `networks`
  - `anubis`
    - `tokens`
      - `usdc` — USDC
        - `address` — 合约
        - `decimals` — 精度
      - `usdt` — USDT
        - `address` — 合约
        - `decimals` — 精度
      - `wdai` — 包装 DAI
        - `address` — 合约
        - `decimals` — 精度
**响应（热更新域名）**
`hot_update_domains` 是 Shorebird 热更新的域名列表，客户端从上往下找第一组能通的。Shorebird 引擎只认打包时 `shorebird.yaml` 的 `base_url`，不读这个字段；要客户端自己转发（例如 `base_url` 指向本机转发，再按这份列表转出去）才会用上。
- `hot_update_domains` — 热更新域名，按顺序尝试
  - `api` — 检查和上报的域名。检查拼 /api/v1/patches/check，上报拼 /api/v1/patches/events，都是 POST
  - `patch` — 补丁下载域名，用来替换检查响应里 download_url 的域名。空字符串表示代理已改写过，客户端不要再改
**响应（扫链相关字段）**
- `support_networks` — 当前环境支持的链，数组顺序就是客户端链 Tab 顺序。测试环境是 anubis、bsc、robinhood、solana、base
  - `"anubis",` — Anubis
  - `"bsc",` — BSC
  - `"robinhood",` — Robinhood
  - `"solana",` — Solana
  - `"base"` — Base
- `meme_protocols`
  - `solana` — Solana 扫链协议列表
    - `protocol` — 协议标识，请求 /board/meme 与订阅 WS 用这个值
    - `chain` — 所属链
    - `name` — 前端文案 key
    - `symbol` — 展示用短名
    - `logo_url` — 协议图标
    - `enabled` — 是否上架；本接口已过滤，返回的均为 true
    - `topics` — WebSocket 频道，原样订阅，不要自己拼接
      - `pair_create` — 新币创建
      - `pair_update` — 进度更新（兼容）
      - `meme_board` — 进度更新（推荐，按链+协议）
    - `protocol` — Moonshot
    - `chain` — 所属链
    - `name` — 文案 key
    - `symbol` — 短名
    - `logo_url` — 图标
    - `enabled` — 已上架
    - `protocol` — Raydium Launchpad（注意带点）
    - `chain` — 所属链
    - `name` — 文案 key
    - `symbol` — 短名
    - `logo_url` — 图标
    - `enabled` — 已上架
    - `protocol` — Believe
    - `chain` — 所属链
    - `name` — 文案 key
    - `symbol` — 短名
    - `logo_url` — 图标
    - `enabled` — 已上架
    - `protocol` — bags.fm
    - `chain` — 所属链
    - `name` — 文案 key
    - `symbol` — 短名
- … (+160 more lines, see raw HTML)

### 首页扫链统计
**`GET /board/meme/summary`** · auth: public · anchor `#get-board-meme-summary`

扫链数字无需登录，缓存约 30 秒。带 `Authorization` 时另返回当前用户的合约账户总 USDC，按用户缓存约 15 秒。
给首页两张卡片：左侧「扫链」是近 24 小时新建 meme 的数量、涨跌幅前 3 的头像，以及其中的最高涨跌幅；右侧「合约账户」是 `perp_usdc`。
多链合计，链范围与首页热门榜相同。涨跌幅是百分比字符串，`2.15` 表示 +2.15%。金额也是字符串。没有扫链数据时数量为 0，最高涨跌幅为 `"0"`，`top` 为空数组。未登录、未开通合约或查询失败时 `perp_usdc` 为 `"0"`。钱包里的 Arbitrum USDC 不会自动划进合约，要在划转页自己划，见交易文档「合约划转参数」。
**响应 `data`**
- `created_count_24h` — 近 24 小时新建 meme 数量，各链合计
- `max_price_change_24h` — 近 24 小时最高涨跌幅 %，没有则为 "0"
- `perp_usdc` — 当前用户合约账户总余额 USDC；未登录或未开通为 "0"
- `top` — 涨跌幅从高到低，最多 3 条
  - `chain` — 链
  - `address` — 合约
  - `symbol` — 符号
  - `name` — 名称
  - `logo_url` — 头像，可空
  - `price_change_24h` — 该 meme 的 24 小时涨跌幅 %

### 扫链列表
**`GET /board/meme`** · auth: public · anchor `#get-board-meme`

无需登录。缓存约 15 秒。优先 Redis 排行 ZSET，miss 回落 Postgres。
**Query**
- `protocol` — 必填。单个协议，或多个同链协议逗号分隔，如 "four.meme,flap"
- `chain` — 可选。同一协议出现在多条链时必填，例如 Robinhood 的 flap
- `begin_bounding_curve` — 内盘进度下限，>= 0
- `end_bounding_curve` — 内盘进度上限，<= 100
- `offset` — 页码，从 0 开始
- `limit` — 每页 1~100
不传 `chain` 时，选出能同时容纳全部协议的链。只有 `flap` 时仍是 BSC。Robinhood 各协议和 `flap` 放在同一次请求里时按 Robinhood 查，不必再传 `chain`。只查 Robinhood 上的 `flap` 时要传 `chain=robinhood`。`logo_url` 和列表里的 `protocol_logo_url` 都指向 `assets/protocol-logos/.png`。
**内盘进度区间（前端三个 Tab）**
- `newly` — 新创建
  - `begin_bounding_curve` — 进度起点
  - `end_bounding_curve` — 进度终点（不含即将打满）
- `about_filled` — 即将打满
  - `begin_bounding_curve` — 进度起点
  - `end_bounding_curve` — 进度终点（未开盘）
- `filled` — 已开盘 / 已迁移
  - `begin_bounding_curve` — 进度=100
  - `end_bounding_curve` — 进度=100
**响应 `data`**
- `total` — 当前协议+进度桶内总数
- `list`
  - `chain` — 链
  - `address` — 代币地址
  - `symbol` — 符号，新币可能暂时为空
  - `name` — 名称，新币可能暂时为空
  - `decimals` — 精度
  - `description` — 描述，可空
  - `deployer_address` — 创建者
  - `block_created_at` — 链上创建时间，可空
  - `website_url` — 官网，可空
  - `twitter_url` — Twitter，可空
  - `discord_url` — Discord，可空
  - `telegram_url` — Telegram，可空
  - `logo_url` — Logo，新币可能空
  - `meta_url` — 元数据 URI
  - `total_supply` — 总供应量
  - `last_price_usd` — 最新 USD 价
  - `last_price_updated_at` — 价格更新时间，可空
  - `created_at` — 入库时间
  - `updated_at` — 更新时间
  - `is_security_checked` — 是否已安全检测
  - `buy_tax` — 买入税原值，百分数，3 表示 3%。没有安全检测记录时不返回。前端显示用 buy_tax_str
  - `sell_tax` — 卖出税原值。没有安全检测记录时不返回。前端显示用 sell_tax_str
  - `buy_tax_str` — 买入税文案。0.0258 显示成 "2.58%"，2.48 仍是 "2.48%"
  - `sell_tax_str` — 卖出税文案
  - `bonding_curve` — 内盘进度 0~100
  - `protocol` — 发射协议
  - `market_cap` — 市值 = 供应 × 价格
  - `holder_count` — 持有人数
  - `top10_holder_perc` — 前十持仓占比 %
  - `protocol_logo_url` — 协议图标
  - `statistics`
    - `total_vol` — 累计成交量（币）
    - `total_vol_usd` — 累计成交额 USD
    - `buy_vol` — 买入量（币）
    - `buy_vol_usd` — 买入额 USD
    - `sell_vol` — 卖出量（币）
    - `sell_vol_usd` — 卖出额 USD
    - `tx_count` — 成交笔数
- … (+13 more lines, see raw HTML)
`buy_tax`、`sell_tax` 和详情 `security` 是同一组原值。界面用 `buy_tax_str`、`sell_tax_str`，已经带 `%`。没有 `token_security` 记录时这四个字段都不返回，界面显示 `--`。`statistics`、`advanced` 在极新币上可能暂时缺失。前端用该协议 `topics.pair_create` 插入的行，初始统计多为 0，随后靠 `topics.meme_board`（或兼容的 `topics.pair_update`）补齐。

### 对接建议
_(non-endpoint section, anchor `#section`)_

- `bootstrap` — 组装 Tab
- `tabs` — newly / about_filled / filled
- `live_create` — 仅保留约 3 分钟内的创建事件
- `live_update` — 更新进度/市值/持仓
- `gap_fill` — 防止 WS 漏推后新币 Tab 太空
- `open_detail` — 详情页

### 连接
_(non-endpoint section, anchor `#section`)_

- `prod` — 生产，路径带尾斜杠
- `test` — 测试，明文 ws，路径带 /
支持匿名。详情/扫链行情 **不要求登录**。鉴权任选其一：
- `header_authorization` — Header 鉴权
- `header_x_source` — Header：web | ios | android
- `query_auth` — 或 Query ?auth=
- `query_source` — 或 Query ?source=
心跳用标准 WebSocket Ping/Pong（服务端约 10s 发 ping，60s 无数据断开）。客户端发送队列满时新消息丢弃，不断连。断线后订阅全部清空，重连必须重新 `subscribe`。

### 消息外壳
_(non-endpoint section, anchor `#section`)_

所有上下行都是同一结构。
- `id` — UUID v7；客户端发出的 id 用于匹配 ack
- `type` — subscribe | unsubscribe | batch | event | ack | error
- `topic` — 频道名；batch 可空
- `timestamp` — RFC3339
- `payload` — 业务体；subscribe 可省略
**订阅**
- `id` — 本次请求 id
- `type` — 订阅
- `topic` — 频道，取自 topics.price_info
- `timestamp` — 客户端时间
**取消订阅**
- `id` — 本次请求 id
- `type` — 取消订阅
- `topic` — 频道，取自 topics.price_info
- `timestamp` — 客户端时间
**批量**
- `id` — 批次 id
- `type` — 批量
- `timestamp` — 客户端时间
- `payload`
  - `id` — 子消息 id
  - `type` — 订阅
  - `topic` — 成交频道
  - `id` — 子消息 id
  - `type` — 订阅
  - `topic` — K 线频道
  - `id` — 子消息 id
  - `type` — 取消
  - `topic` — 扫链更新频道
**服务端 ACK**
- `id` — 对应客户端原 id
- `type` — 确认
- `topic` — 原 topic，与订阅的 topics.price_info 相同
- `timestamp` — 服务端时间
**推送**
- `id` — 服务端生成
- `type` — 事件
- `topic` — 频道
- `timestamp` — 推送时间
- `payload` — 见各频道

### 扫链 Topic
_(non-endpoint section, anchor `#topic`)_

`protocol` 必须与 `GET /global.json` 的 `meme_protocols[].protocol` 完全一致（含点号，如 `pump.fun`、`four.meme`）。
- `pair_create_{protocol}` — 新币创建，按协议
- `pair_update_{protocol}` — 进度/市值更新，按协议（兼容）
- `meme_board_{chain}_{protocol}` — 推荐：按链+协议，同一 payload
`pair_update` 与 `meme_board_*` 双发，约 30ms 按代币合并。列表页建议订 `meme_board_{chain}_{protocol}`，减少跨链串扰。
**4.1 `pair_create_{protocol}`**
仅推送「刚创建」的币：区块创建时间距现在超过约 **3 分钟** 会被丢掉，避免积压把旧币插到「新币」顶部。
- `id` — 消息 id
- `type` — 事件
- `topic` — 频道
- `timestamp` — 推送时间
- `payload`
  - `protocol` — 发射协议
  - `base_token_symbol` — 新币符号
  - `base_token_name` — 新币名称
  - `base_token_decimals` — 新币精度
  - `base_token_address` — 新币地址
  - `base_token_reserves` — Base 储备
  - `base_token_total_supply` — 总供应
  - `base_token_logo_url` — Logo，可能空
  - `quote_token_address` — Quote（多为 WSOL/WBNB）
  - `quote_token_symbol` — Quote 符号
  - `quote_token_name` — Quote 名称
  - `quote_token_decimals` — Quote 精度
  - `quote_token_reserves` — Quote 储备
  - `deployer_address` — 创建者
  - `created_timestamp` — 创建时间 Unix 秒
  - `created_at` — 创建时间 RFC3339
插入列表时 `bonding_curve` 视为 `0`，统计视为 0，等 update 补齐。链可由 `protocol` 映射，或等 `meme_board_*` 的 `chain` 字段。
**4.2 `pair_update_{protocol}` / `meme_board_{chain}_{protocol}`**
- `id` — 消息 id
- `type` — 事件
- `topic` — 或 pair_update_pump.fun
- `timestamp` — 推送时间
- `payload`
  - `chain` — 链；旧 pair_update 也可能带
  - `protocol` — 发射协议
  - `address` — 代币地址
  - `tx_count` — 成交笔数
  - `volume` — 累计成交量（币）
  - `volume_usd` — 累计成交额 USD
  - `holders` — 持有人数
  - `market_cap` — 市值 USD
  - `bonding_curve` — 内盘进度 0~100
客户端按 `address` 更新已有行：进度、持仓人数、市值、成交笔数/额。进度跨过 50 / 100 时应在三个 Tab 间搬迁条目。

---

## 6. AI 信号 {#6-ai}

Source: `docs/api-raw/ai.html` · 5 endpoints, 5 sections

### 共振信号卡片
**`GET /tools/resonance`** · auth: public · anchor `#get-tools-resonance`

无需登录。
**Query**
- `chain` — 链
- `offset` — 页码
- `limit` — 每页
- `order_by` — holder.asc | holder.desc | highest.asc | highest.desc | created_at.asc | created_at.desc
- `text` — 搜索关键字，可空
**响应 `data`**
`{ total, list }`。list 元素：
`avg_buy` 不是价格。它是这条信号里的聪明钱地址，各自在该代币上历史累计买入美元的平均值。界面「共交易」用 `trade_usd`（时间窗内买入加卖出）。买卖比例用 `buy_usd`、`sell_usd`：买入占比 = `buy_usd / (buy_usd + sell_usd)`。
统计时间窗固定 15 分钟。结束时刻是这些聪明钱在信号 `created_at` 之前的最后一笔成交；成交就在创建前后时，就是创建时刻。`window_minutes` 当前恒为 `15`，文案读这个字段，不要写死。共振是不是触发，用的是另一段可配置时长（smart-money 的 trigger ttl，示例是 300 秒），和这里的 15 分钟不是同一个窗口。
`protocol` 是发射平台名称，和扫链的协议名相同，例如 `flap`、`pump.fun`、`four.meme`。不是发射平台的代币为空字符串。`protocol_logo_url` 和扫链列表同一个字段，指向 `assets/protocol-logos/.png`；没有图标时为空字符串。
`metrics` 是第一次推送，`metrics_newly` 是现在。市值写成 0 时，用价格 × 总供应补上：当时市值用共振价，最新市值用最新价。供应量为 0 时和排行一样，依次用 Redis、链上 `totalSupply`。`metrics_newly.holders` 写成 0 且当前有持币人数时，用当前持币人数。两边都没有时仍是 `0`，界面就是 `--` 或 `0 → 0`。
- `id` — 记录 ID
- `rid` — 共振信号 UUID，详情页 rid / 拉叙事用
- `protocol` — 发射平台；非发射币为空字符串
- `protocol_logo_url` — 发射平台图标，和扫链 protocol_logo_url 相同
- `avg_buy` — 聪明钱人均历史累计买入美元，不是价格
- `buy_usd` — 时间窗内聪明钱买入总金额 USD
- `sell_usd` — 时间窗内聪明钱卖出总金额 USD
- `trade_usd` — 时间窗内买卖合计 USD，界面「共交易」
- `window_minutes` — 买卖金额的统计时间窗，单位分钟
- `chain` — 链
- `pool_address` — 池子
- `address` — 代币
- `symbol` — 符号
- `name` — 名称
- `decimals` — 精度
- `logo_url` — Logo
- `last_price` — 最新价
- `highest_price` — 首次推送后的最高价；铃铛倍数 = 本字段 / metrics.price，大于等于 2 显示成倍数，小于 2 显示成百分数
- `background` — 中文背景摘要
- `background_en` — 英文背景
- `created_at` — 创建时间
- `updated_at` — 更新时间
- `sequence` — 第几次推送，界面「第 N 次推送」
- `closes` — 卡片走势：近 6 小时 5 分钟收盘价，从旧到新；没有 K 线时为 []
- `addresses` — 共振地址列表
- `website_url` — 官网
- `twitter_url` — Twitter
- `telegram_url` — Telegram
- `discord_url` — Discord
- `top10_holder_percent` — 前十持仓占比
- `allowed_trade` — 是否可交易
- `metrics`
  - `price` — 第一次推送时的价格，铃铛倍数的分母
  - `market_cap` — 第一次推送时的市值，涨跌幅的分母
  - `pool_cap` — 共振时池子
  - `holders` — 共振时持币人数
- `metrics_newly`
  - `price` — 最新价格
  - `market_cap` — 当前市值，界面「市值」
  - `pool_cap` — 最新池子
- … (+1 more lines, see raw HTML)

### 共振榜
**`GET /tools/resonance/board`** · auth: public · anchor `#get-tools-resonance-board`

无需登录。Query 与共振卡片相同。
**Query**
- `chain` — 链
- `offset` — 页码
- `limit` — 每页
- `order_by` — holder.asc | holder.desc | highest.asc | highest.desc | created_at.asc | created_at.desc
- `text` — 搜索关键字，可空
**响应 `data`**
`{ total, list }`。list 元素：
- `id` — 记录 ID
- `rid` — 共振信号 UUID
- `protocol` — 协议
- `avg_buy` — 平均买入价
- `chain` — 链
- `pool_address` — 池子
- `address` — 代币
- `symbol` — 符号
- `name` — 名称
- `decimals` — 精度
- `logo_url` — Logo
- `last_price` — 最新价
- `highest_price` — 周期最高价
- `background` — 中文背景摘要
- `background_en` — 英文背景
- `created_at` — 创建时间
- `updated_at` — 更新时间
- `sequence` — 序号
- `addresses` — 共振地址列表
- `metrics`
  - `price` — 共振时价格
  - `market_cap` — 共振时市值
  - `pool_cap` — 共振时池子
  - `holders` — 共振时持币人数
- `metrics_newly`
  - `price` — 最新价格
  - `market_cap` — 最新市值
  - `pool_cap` — 最新池子
  - `holders` — 最新持币人数

### 共振排行
**`GET /tools/resonance/rank`** · auth: public · anchor `#get-tools-resonance-rank`

无需登录。
**Query**
- `chain` — 链
**响应 `data`**
对象数组，按 `score` 从高到低。最多 20 条。
`market_cap` = `total_supply` × `last_price_usd`。代币表供应量为 0 时，依次用 Redis 里的供应、Redis 里已写好的市值、链上 `totalSupply`。链上读到的供应量会写回代币表。两边都没有时，市值和供应量仍是 `"0"`。
5 分钟涨跌不在顶层，在 `statistic.price_change.change_5m`。金额和涨跌幅是字符串。涨跌幅是百分比，`3.2` 表示 +3.2%。`statistic` 里周期后缀为 `_1m` `_5m` `_1h` `_6h` `_24h`。
- `chain` — 链
- `address` — 合约
- `name` — 名称
- `symbol` — 符号
- `logo_url` — Logo
- `last_price_usd` — 最新价 USD
- `total_supply` — 总供应量；没有数据时为 "0"
- `market_cap` — 市值 USD = 总供应 × 最新价；没有数据时为 "0"
- `highest_price` — 信号周期最高价
- `score` — 共振分数
- `addresses` — 共振地址
- `created_at` — 信号创建时间
- `metrics`
  - `price` — 共振时价格
  - `market_cap` — 共振时市值
  - `pool_cap` — 共振时池子
  - `holders` — 共振时持币人数
- `metrics_newly`
  - `price` — 最近一次刷新的价格
  - `market_cap` — 最近一次刷新的市值
  - `pool_cap` — 最近一次刷新的池子
  - `holders` — 最近一次刷新的持币人数
- `statistic`
  - `token_address` — 代币地址
  - `token_usd_price_latest` — 最新价 USD
  - `price_1m_ago` — 1 分钟前价格
  - `price_5m_ago` — 5 分钟前价格
  - `price_1h_ago` — 1 小时前价格
  - `price_6h_ago` — 6 小时前价格
  - `price_24h_ago` — 24 小时前价格
  - `tx_count_1m` — 1 分钟成交笔数
  - `tx_count_5m` — 5 分钟成交笔数
  - `tx_count_1h` — 1 小时成交笔数
  - `tx_count_6h` — 6 小时成交笔数
  - `tx_count_24h` — 24 小时成交笔数
  - `buy_count_1m` — 1 分钟买入笔数
  - `buy_count_5m` — 5 分钟买入笔数
  - `buy_count_1h` — 1 小时买入笔数
  - `buy_count_6h` — 6 小时买入笔数
  - `buy_count_24h` — 24 小时买入笔数
- … (+41 more lines, see raw HTML)

### 共振成交
**`GET /tools/resonance/transaction`** · auth: public · anchor `#get-tools-resonance-transaction`

无需登录。某条共振信号下、参与这 15 分钟聚合的成交。时间窗和列表上的 `buy_usd` / `sell_usd` 相同：结束于信号时间之前的最后一笔聪明钱成交，再向前 15 分钟。更早的历史和信号之后的成交不在这张明细里。`limit` 最大 50，按时间倒序分页。响应仍是数组。持仓占比和累计盈亏只按本页返回的成交计算。聪明钱地址在 Redis 没有档案时 `metadata` 省略，接口仍返回 200。
**Query**
- `id` — 共振信号 ID
- `offset` — 页码
- `limit` — 每页
**响应 `data`**
对象数组。
- `dex` — DEX
- `protocol` — 协议
- `hash` — 交易哈希
- `trader_address` — 交易者
- `base_token_address` — Base
- `quote_token_address` — Quote
- `base_token_usd_price` — 成交价
- `usd_amount` — 成交额 USD
- `market_cap` — 当时市值 = 成交价 × 总供应；成交价缺失时与当前市值相同
- `current_market_cap` — 当前市值 = 最新价 × 总供应
- `tx_type` — Buy | Sell
- `holding_percent` — 持仓占比
- `total_pnl` — 累计盈亏
- `created_at` — 时间

### 共振叙事背景
**`GET /tools/resonance/background`** · auth: public · anchor `#get-tools-resonance-background`

无需登录。详情页 AI 叙事：先用详情里的 `rsample_background*` 展示，再按 `rid` 拉全文。
**Query**
- `id` — 共振信号 UUID，即详情 rid
- `language` — zh_CN | en
**响应 `data`**
字符串，例如 `"这是一段中文叙事全文..."`。

---

## 7. 聪明钱 {#7-smart}

Source: `docs/api-raw/smart.html` · 11 endpoints, 11 sections

### 聪明钱信号成交
**`GET /tools/signal`** · auth: public · anchor `#get-tools-signal`

无需登录。AI 聪明钱流水。`market_cap` 是成交当时市值，`current_market_cap` 是当前市值。代币还没进代币表、Redis 也没有供应和市值时，这两个字段为 `"0"`。`logo_url` 为空时按代币地址分配默认头像，`trader_avatar` 是交易者头像。
详情页按交易员看动态时带上 `trader_address`，和 `chain` 一起由服务端筛选这个地址的成交。
`metadata` 恒为对象。档案里原来的字符串数组（`["SmartMoney"]`、`["c0ffeebabe.eth"]`）会收成 `tags`，`name` 取第一个标签。`pnl_30d`、`win_rate` 是这个地址近 30 天的已实现盈亏和胜率，算法同 `GET /trader/summary`。没有档案时 `name` 为空字符串，`tags` 为 `[]`。
翻页看 `has_more`。带了 `trader_address` 时 `total` 是该地址在这条链上的真实条数。不带时不对全表计数：`total` 在还有下一页时是已返回条数再加 1，只留给旧客户端判断还有没有下一页。新客户端用 `has_more`。
**Query**
- `chain` — 链
- `trader_address` — 交易员地址，可空；EVM 传小写，和 chain 一起筛选
- `offset` — 页码
- `limit` — 每页
**响应 `data`**
分页 `{ total, has_more, list }`。list 元素：
- `chain` — 链
- `dex` — DEX
- `protocol` — 协议
- `pool_address` — 池子
- `tx_hash` — 哈希
- `tx_type` — Buy | Sell
- `trader_address` — 聪明钱地址
- `trader_avatar` — 交易者头像；没有真实头像时按地址哈希分配默认头像
- `metadata` — 交易员档案，恒为对象
  - `name` — 名称，取标签第一个；没有档案时为空字符串
  - `tags` — 标签；没有档案时为 []
  - `pnl_30d` — 近 30 天已实现盈亏 USD
  - `win_rate` — 近 30 天胜率，百分比数字，不带 %；与 win_rate_30d 相同
- `base_token_address` — Base
- `quote_token_address` — Quote
- `base_token_amount` — Base 数量
- `quote_token_amount` — Quote 数量
- `usd_amount` — 成交额 USD
- `base_token_usd_price` — Base 单价
- `quote_token_usd_price` — Quote 单价
- `created_at` — 时间
- `market_cap` — 当时市值 = 成交价 × 总供应；成交价缺失时与当前市值相同。供应量为 0 时按排行的方式补供应后再算
- `current_market_cap` — 当前市值 = 最新价 × 总供应
- `unrealized_pnl` — 该地址在这个代币上的未实现盈亏 USD = 剩余持仓 × (当前价 - 买入均价)；没有买入汇总时省略
- `base_token` — Base 代币对象
  - `chain`
  - `address`
  - `symbol`
  - `name`
  - `decimals`
  - `logo_url` — 图标；为空时按代币地址哈希分配默认头像
- `quote_token` — Quote 代币对象
  - `chain`
  - `address`
  - `symbol`
  - `name`
  - `decimals`
  - `logo_url` — 图标；为空时按代币地址哈希分配默认头像

### 聪明钱交易详情
**`GET /token/:chain/:address/smart-transactions`** · auth: public · anchor `#get-token-chain-address-smart-transactions`

无需登录。详情页「聪明钱交易详情」弹窗用这一条。一个地址一行，当前持仓为 0 的地址不返回。按最近一笔成交时间从新到旧。HTTP 缓存约 5 秒，key 带 tok 版本戳。
`buy_amount` / `buy_usd` 是这个地址在这枚币上的累计买入，`sell_amount` / `sell_usd` 是累计卖出，两边都有数。`holding_amount` 是还拿着的数量，`total_pnl` 是总利润（已实现 + 未实现）。统计用这个地址的全部买卖，不限 30 天。没有当前价时 `total_pnl` 只含已实现盈亏。`total_pnl_percent` 是百分数，不带 `%`。`created_at`、`tx_hash`、`tx_type` 取最近一笔成交。
**路径参数**
- `chain` — 链：solana | bsc | base | anubis | robinhood
- `address` — 代币地址；EVM 小写
**Query**
- `offset` — 页码，从 0 开始
- `limit` — 每页条数 1~100，缺省 10
**响应 `data`**
- `total` — 是否还有下一页：满页时为已跳过条数 + 本页条数 + 1，不足一页时为已跳过条数 + 本页条数。已跳过条数 = offset × limit。不是精确总数
- `list`
  - `trader_address` — 地址。一个地址只出现一次。弹窗「地址/时间」上半行
  - `created_at` — 最近一笔成交时间。弹窗「地址/时间」下半行。没有块时间时省略
  - `tx_timestamp` — 最近一笔成交时间 Unix 秒。没有块时间时省略
  - `tx_hash` — 最近一笔交易哈希
  - `explorer_url` — 最近一笔在区块浏览器上的地址。Robinhood 为 https://robinhoodchain.blockscout.com/tx/{tx_hash}
  - `tx_type` — 最近一笔是 Buy 还是 Sell
  - `buy_amount` — 这个地址累计买入数量。弹窗「买入/卖出」上半行用金额时读 buy_usd
  - `buy_usd` — 这个地址累计买入金额 USD
  - `sell_amount` — 这个地址累计卖出数量
  - `sell_usd` — 这个地址累计卖出金额 USD。弹窗「买入/卖出」下半行
  - `holding_amount` — 当前持仓数量。为 0 的地址不会出现在 list。弹窗「持仓/总利润」上半行
  - `total_pnl` — 总利润 USD。弹窗「持仓/总利润」下半行
  - `total_pnl_percent` — 总利润百分比，不带 %。正数是赚

### 交易员概览
**`GET /trader/summary`** · auth: public · anchor `#get-trader-summary`

无需登录。聪明钱详情页头部、关注列表补头像和盈亏用。地址不在聪明钱名单里也返回 200，标签为空，盈亏为 `"0.00"`。
盈亏只算窗口内对得上的买卖：同一代币先有买入额，再按卖出数量对齐买入成本，卖出额减去这段成本。窗口内只有买入或只有卖出的代币不进盈亏，也不进胜率。胜率 = 已实现盈亏大于 0 的代币数 / 有完整买卖的代币数 × 100。`pnl_24h_percent` = 24 小时已实现盈亏 / 对应买入成本 × 100。百分比是数字字符串，不带 `%`。`token_count` 是近 30 天交易过的代币数。`trade_count_7d` 是近 7 天成交笔数。
**Query**
- `chain` — 链
- `trader_address` — 交易员地址；EVM 传小写
**响应 `data`**
- `name` — 名称，取标签第一个；没有档案时为空字符串
- `avatar` — 头像；没有真实头像时按地址哈希分配默认头像
- `tags` — 标签；没有档案时为 []
- `pnl_24h` — 近 24 小时已实现盈亏 USD
- `pnl_24h_percent` — 近 24 小时已实现盈亏 / 对应买入成本 × 100
- `pnl_30d` — 近 30 天已实现盈亏 USD
- `win_rate` — 近 30 天胜率，与 win_rate_30d 相同
- `win_rate_30d` — 近 30 天胜率
- `win_rate_7d` — 近 7 天胜率
- `trade_count_7d` — 近 7 天成交笔数
- `token_count` — 近 30 天交易过的代币数

### 聪明钱持仓分析
**`GET /trader/smart`** · auth: login · anchor `#get-trader-smart`

**需登录**。地址须在聪明钱名单。详情页点某一个聪明钱地址的持仓、AI 跟单详情用。代币详情弹窗要一次列出多笔成交时用 `GET /token/:chain/:address/smart-transactions`。
**Query**
- `chain` — 链
- `trader_address` — 聪明钱地址
- `token_address` — 代币
**响应 `data`**
字段同 `GET /trader`：
- `token_address` — 代币地址
- `token_symbol` — 代币符号
- `holding_amount` — 当前持仓数量
- `average_cost` — 持仓均价 USD
- `total_invested` — 累计投入 USD
- `realized_pnl` — 已实现盈亏 USD
- `total_buy` — 累计买入数量
- `total_sell` — 累计卖出数量
- `total_buy_usd` — 累计买入额 USD
- `total_sell_usd` — 累计卖出额 USD
- `buy_count` — 买入笔数
- `sell_count` — 卖出笔数
- `avg_buy` — 买入均价
- `pnl`
  - `current_price` — 当前价
  - `current_value` — 当前持仓市值
  - `unrealized_pnl` — 未实现盈亏
  - `realized_pnl` — 已实现盈亏
  - `total_pnl` — 总盈亏
  - `total_pnl_percent` — 总盈亏百分比
  - `roi` — 投资回报率 %

### 交易者在该代币上的持仓分析
**`GET /trader`** · auth: login · anchor `#get-trader`

**需登录**。`trader_address` 必须是当前用户在该链的托管钱包（详情页「我的持仓」）。
**Query**
- `chain` — 链
- `trader_address` — 当前用户钱包地址
- `token_address` — 代币地址
**响应 `data`**
- `token_address` — 代币地址
- `token_symbol` — 代币符号
- `holding_amount` — 当前持仓数量
- `average_cost` — 持仓均价 USD
- `total_invested` — 累计投入 USD
- `realized_pnl` — 已实现盈亏 USD
- `total_buy` — 累计买入数量
- `total_sell` — 累计卖出数量
- `total_buy_usd` — 累计买入额 USD
- `total_sell_usd` — 累计卖出额 USD
- `buy_count` — 买入笔数
- `sell_count` — 卖出笔数
- `avg_buy` — 买入均价
- `pnl`
  - `current_price` — 当前价
  - `current_value` — 当前持仓市值
  - `unrealized_pnl` — 未实现盈亏
  - `realized_pnl` — 已实现盈亏
  - `total_pnl` — 总盈亏
  - `total_pnl_percent` — 总盈亏百分比
  - `roi` — 投资回报率 %
聪明钱地址请用 `GET /trader/smart`，Query 字段相同，无需钱包归属当前用户，但地址须在聪明钱名单内。

### 关注的聪明钱
**`GET /user/smart-money/follows`** · auth: login · anchor `#get-user-smart-money-follows`

**需登录**。持仓 Tab「关注」。
**响应 `data`**
每条自带头像和盈亏，不用再从 `GET /tools/signal` 里对。盈亏字段和 `GET /trader/summary` 同一套：`win_rate` 等于 `win_rate_30d`。没有成交时金额和胜率是 `"0.00"`，笔数是 `0`。
- `list`
  - `id` — 记录 ID
  - `user_id` — 用户
  - `chain` — 链
  - `address` — 地址
  - `note` — 备注，与地址簿 mark 是同一条；写入任一侧都会同步
  - `avatar` — 头像；地址没有真实头像时按地址哈希分配默认头像
  - `trader_avatar` — 交易员头像，与 avatar 相同
  - `name` — 名称，取标签第一个；没有档案时用备注，备注也没有则为空字符串
  - `tags` — 标签；没有档案时为 []
  - `pnl_24h` — 近 24 小时已实现盈亏 USD
  - `pnl_24h_percent` — 近 24 小时盈亏百分比
  - `pnl_30d` — 近 30 天已实现盈亏 USD
  - `win_rate` — 近 30 天胜率，与 win_rate_30d 相同
  - `win_rate_30d` — 近 30 天胜率
  - `win_rate_7d` — 近 7 天胜率
  - `trade_count_7d` — 近 7 天成交笔数
  - `token_count` — 近 30 天交易过的代币数
  - `created_at` — 时间

### 关注地址
**`POST /user/smart-money/follows`** · auth: login · anchor `#post-user-smart-money-follows`

**需登录**。
- `chain` — 链
- `address` — 地址
- `note` — 备注，可空

### 取消关注
**`DELETE /user/smart-money/follows`** · auth: login · anchor `#delete-user-smart-money-follows`

**需登录**。
**Body**
- `chain` — 链
- `address` — 地址
**响应 `data`**
成功即可，载荷可空。

### 地址簿备注
**`GET /user/address-book`** · auth: login · anchor `#get-user-address-book`

**需登录**。详情页给聪明钱写备注。
**Query**
- `chain` — 链
- `smart_wallet_address` — 地址
**响应 `data`**
无记录时仍返回空对象，不是 null。
- `chain` — 链
- `address` — 地址
- `mark` — 备注，可空

### 写入地址簿
**`POST /user/address-book`** · auth: login · anchor `#post-user-address-book`

**需登录**。
**Body**
- `chain` — 链
- `smart_wallet_address` — 地址
- `mark` — 备注
**响应 `data`**
对象，字段同「地址簿备注」。

### 删除地址簿
**`DELETE /user/address-book`** · auth: login · anchor `#delete-user-address-book`

**需登录**。
**Body**
- `chain` — 链
- `smart_wallet_address` — 地址
**响应 `data`**
成功即可，载荷可空。

---

## 8. 交易 {#8-trade}

Source: `docs/api-raw/trade.html` · 13 endpoints, 13 sections

### 交易预设
**`GET /trade/setting`** · auth: login · anchor `#get-trade-setting`

**需登录**。
**Query**
- `address` — 钱包地址，可空则返回该用户全部
- `offset` — 页码
- `limit` — 每页
**响应 `data`**
分页 `{ total, list }`。list 元素：
- `id` — 设置 ID
- `user_id` — 用户 ID
- `name` — 预设名
- `chain` — 链
- `address` — 钱包
- `trade_type` — 返回名字。BUY_LIMIT 限价买 / SELL_LIMIT 限价卖 / BUY_MARKET 市价买 / SELL_MARKET 市价卖。对应数字 0 / 1 / 2 / 3，不是 0 市价买
- `slippage_bps` — 滑点 bps，500=5%
- `auto_slippage_bps` — 自动滑点
- `mev` — 是否开 MEV 保护
- `priority_fee` — 优先费档位
- `jito_tip` — Jito tip 档位，可空
- `priority_fee_value` — 自定义优先费。EVM 填 Gwei，与订单 priority_fee_quote 相同；Solana 按 9 位精度换成每个 CU 的 micro-lamports
- `jito_tip_value` — 自定义 jito，可空
- `slots` — 快捷金额四档

### 更新交易预设
**`PUT /trade/setting/:chain/:address`** · auth: login · anchor `#put-trade-setting-chain-address`

**需登录**。路径 `chain` / `address` 为钱包。
**路径参数**
- `chain` — 链
- `address` — 钱包地址
**Body**
- `name` — 预设名
- `trade_type` — 0 限价买 BUY_LIMIT，1 限价卖 SELL_LIMIT，2 市价买 BUY_MARKET，3 市价卖 SELL_MARKET。数字或名字都行
- `slippage_bps` — 滑点 bps
- `auto_slippage_bps` — 自动滑点
- `mev` — MEV 保护。anubis 不支持，传 true 时按 false 保存
- `priority_fee` — 优先费档位
- `jito_tip` — Jito tip 档位，可空
- `priority_fee_value` — 自定义优先费。EVM 填 Gwei，与订单 priority_fee_quote 相同；Solana 按 9 位精度换成每个 CU 的 micro-lamports
- `jito_tip_value` — 自定义 jito，可空
- `slots` — 快捷金额，必须 4 档
**响应 `data`**
更新后的预设对象，字段同「交易预设」list 元素。

### 按 ID 更新交易预设
**`PATCH /trade/setting/:id`** · auth: login · anchor `#patch-trade-setting-id`

**需登录**。路径 `id` 为预设 ID。Body 同「更新交易预设」，无 `trade_type`。
**响应 `data`**
成功即可，载荷可空。

### 询价
**`GET /trade/quote/order`** · auth: login · anchor `#get-trade-quote-order`

**需登录**。下单前预览。
**Query**
- `chain` — 链：solana 以及 base bsc xone xlayer monad anubis arbitrum robinhood。solana 按两边单价估算，不走链上报价合约
- `type` — 与下单同一个 type：0 限价买、1 限价卖、2 市价买、3 市价卖。询价只分买卖，0 和 2 都是买，1 和 3 都是卖
- `payer` — 付款钱包
- `token_in` — 支付代币
- `token_out` — 得到代币
- `amount_in` — 支付数量（最小单位）
- `slippage_bps` — 滑点，可空默认 500
- `priority_fee` — 优先费，可空
**响应 `data`**
金额字段为最小单位整数（序列化成字符串/数字视网关而定），客户端按 `token_*_decimals` 换算。
- `id` — 报价 ID
- `chain` — 链
- `type` — 返回名字。BUY_LIMIT / SELL_LIMIT / BUY_MARKET / SELL_MARKET，对应请求里的 0 / 1 / 2 / 3
- `protocol` — 协议
- `payer` — 付款钱包
- `token_in` — 支付代币
- `token_out` — 得到代币
- `token_in_decimals` — 支付代币精度
- `token_out_decimals` — 得到代币精度
- `amount_in` — 支付数量（最小单位）
- `estimated_amount_out` — 预计得到
- `amount_out_min` — 滑点后最少得到
- `mev` — 是否走 MEV
- `slippage_bps` — 滑点
- `priority_fee` — 优先费
- `deadline` — 报价截止 Unix 秒
- `usd_amount` — 支付额 USD
- `token_in_price` — 支付代币单价
- `token_out_price` — 得到代币单价
- `router` — 路由合约
- `platform_fee_bps` — 平台手续费 bps。Meme 交易按链：Anubis 默认 50（0.5%），其他链默认 100（1%）。特殊代币命中后替换这一链的默认，不和池费相加。配置成 0 就是不另扣
- `platform_fee_str` — 确认页「手续费」读这个。没有配置时 Anubis 是 0.5%，其他链是 1%。兑换不走这个接口
- `routes`
  - `hop_count` — 跳数
  - `path_type` — 路径类型
  - `from_token` — 起点
  - `to_token` — 终点
  - `score` — 路径分
  - `paths`
    - `fee` — 池手续费，百万分之一。100 = 0.01%，2500 = 0.25%，10000 = 1%
    - `fee_str` — 池手续费文案。确认页不读这个，池费已经体现在预计到账里
    - `input` — 本跳输入
    - `output` — 本跳输出
    - `dex_name` — DEX
    - `liquidity` — 流动性
    - `pool_address` — 池子

### 下单
**`POST /v2/trade/order`** · auth: login · anchor `#post-v2-trade-order`

**需登录**。`POST /trade/order` 同样按交易场景校验 `security_password` 或 `security_ticket`。场景开关见账户文档「查询生物识别」。
`type` 以代码为准，不是「0 市价买」：`0` 限价买 `BUY_LIMIT`，`1` 限价卖 `SELL_LIMIT`，`2` 市价买 `BUY_MARKET`，`3` 市价卖 `SELL_MARKET`。请求传数字或这四个名字都行。市价不要传 `condition`。限价必须同时带正数 `trigger_price` 和 `condition`，缺了返回 400 `general.bad_request`。
**Body**
- `chain` — 链
- `type` — 本例是限价买。0 限价买 1 限价卖 2 市价买 3 市价卖。也可写 BUY_LIMIT / SELL_LIMIT / BUY_MARKET / SELL_MARKET
- `condition` — 限价必填，市价不传这个字段。0 EQ 等于，1 GT 大于，2 LT 小于，3 GTE 大于等于，4 LTE 小于等于
- `from` — 钱包
- `input_mint` — 支付代币
- `output_mint` — 得到代币
- `input_amount` — 支付数量（可读单位）
- `trigger_price` — 限价触发价；市价也需传
- `preset` — 预设名，可空
- `disable_balance_check` — 跳过余额检查
- `sell_all` — 卖出全部
- `mark` — 备注
- `security_password` — 交易场景开着时，与 security_ticket 二选一；场景关着不传
- `security_ticket` — trade 场景票据，60 秒一次性。见账户文档「生物识别」
- `follow_up_orders` — 止盈止损，可空。只跟在买单后面，买单成交后按每档挂一张限价卖单
  - `price_multiplier` — 价格倍数，相对买入成交价。止盈大于 1，止损在 0 和 1 之间
  - `sell_percent` — 卖出比例，0 到 1 的小数。基数是这笔买单实际到账数量，不是剩余仓位；止盈各档合计、止损各档合计都不能超过 1
  - `condition` — 1 GT 大于，2 LT 小于，3 GTE 大于等于，4 LTE 小于等于。止盈用 1 或 3，止损用 2 或 4
  - `sell_all` — 是否全卖
**响应 `data`**
订单对象，字段同「订单列表」元素，至少含 `id`。

### 订单列表
**`GET /trade/order`** · auth: login · anchor `#get-trade-order`

**需登录**。
**Query**
- `chain` — 链，可空
- `type` — 只要数字，逗号分隔，可空。0 限价买 1 限价卖 2 市价买 3 市价卖。不认 BUY_MARKET 这种名字
- `status` — 只要数字，逗号分隔，可空。0 待处理 1 已触发 2 已成交 3 已取消 4 失败 5 已过期 6 执行中
- `protocol` — 协议，可空
- `token` — 代币，可空
- `begin` — 起始时间，可空
- `end` — 结束时间，可空
- `offset` — 页码
- `limit` — 每页
**响应 `data`**
分页 `{ total, list }`。list 元素：
展示优先费用 `priority_fee_quote`，后面接 `priority_fee_unit`。EVM 单位是 `gwei`，和设置里的 `priority_fee_value` 相同；Solana 单位是 `micro-lamports`，表示每个 compute unit 的出价。展示这笔实际 Gas 用 `gas_fee`，后面接 `gas_fee_symbol`。这两个数都已经换算好，不要再除 1e9 或 1e18。`priority_fee` 和 `metadata.priority_fee` 保留给旧客户端，不要用来展示。列表没有链上回执，`gas_fee` 为 `"0"`。交易通知的 `payload.raw` 是同一订单对象，读取时会补上 `priority_fee_quote`、`priority_fee_unit`、`gas_fee_symbol`；已成交且有交易哈希时，`gas_fee` 改成实际烧…
- `id` — 订单 UUID
- `type` — 名字，不是数字。BUY_LIMIT 限价买 / SELL_LIMIT 限价卖 / BUY_MARKET 市价买 / SELL_MARKET 市价卖
- `status` — 名字，不是数字。PENDING 待处理 / TRIGGERED 已触发 / EXECUTED 已成交 / CANCELED 已取消 / FAILED 失败 / EXPIRED 已过期 / EXECUTING 执行中
- `condition` — 名字，不是数字。EQ 等于 / GT 大于 / LT 小于 / GTE 大于等于 / LTE 小于等于。市价单落库后这里仍会有值
- `chain` — 链
- `protocol` — 协议
- `user_id` — 用户
- `from` — 钱包
- `amount_in` — 支付数量
- `amount_out` — 预计得到；已成交时改成实际到账，和 actual_amount_out 相同
- `trigger_price` — 触发价
- `actual_amount_out` — 实际得到，未成交可空
- `amount_out_min` — 最少得到
- `pool_address` — 池子，可空
- `transaction_id` — 链上哈希，可空
- `metadata`
  - `mev` — MEV
  - `slippage` — 滑点 bps
  - `priority_fee` — 优先费原值。EVM 为 Wei，Solana 为每个 CU 的 micro-lamports。展示用 priority_fee_quote
  - `max_retry` — 重试
  - `deadline` — 截止
  - `follow_up_orders` — 止盈止损
- `usd_total` — USD 金额
- `slippage_bps` — 展示用滑点
- `slippage_percent` — 滑点 %
- `priority_fee` — 旧字段。每个 gas 折合的主链币，不要用来展示
- `priority_fee_quote` — 优先费出价。EVM 为 Gwei，Solana 为每个 CU 的 micro-lamports。直接显示
- `priority_fee_unit` — 优先费单位：gwei | micro-lamports
- `gas_fee` — 实际烧掉的主链币数量。列表为 "0"；详情在已成交且有哈希时填实际值。直接显示
- `gas_fee_symbol` — gas_fee 的主链币符号，如 BNB、ETH、gasDAI、SOL
- `executed_quantity` — 成交数量
- `executed_amount_out` — 成交得到
- `executed_price` — 成交均价
- `executed_market_cap` — 成交当时市值。成交标的 token.market_cap 也是这个数，不是当前市值
- `executed_value` — 成交额
- `executed_value_usd` — 成交额 USD。未成交为 "0"，不要拿来当约值
- `amount_in_value_usd` — 付出数量的美元估值。已成交为成交额；未成交按支付币现价折算；拿不到价为 "0"（显示 --）
- `token_in` — 支付代币对象
  - `chain` — 链
  - `address` — 地址
- … (+21 more lines, see raw HTML)

### 订单详情
**`GET /trade/order/:id`** · auth: login · anchor `#get-trade-order-id`

**需登录**。路径 `id` 为订单 UUID。
**响应 `data`**
订单对象，字段同「订单列表」元素。已成交且有交易哈希时，`gas_fee` 是回执里的 `gasUsed × 成交 gas 价` 换算后的主链币数量，后面接 `gas_fee_symbol`。

### 取消订单
**`DELETE /trade/order/:id`** · auth: login · anchor `#delete-trade-order-id`

**需登录**。路径 `id` 为订单 UUID。只有 `PENDING` 待处理和 `TRIGGERED` 已触发可以取消。`EXECUTING` 执行中（市价单提交后就是这个状态，交易已广播）、已成交、已取消、已失败、已过期都不能取消，返回 HTTP 409 `trade.order_cancel`。客户端对 `EXECUTING` 不要显示取消按钮。交易代理不可用时返回 HTTP 500 `trade.order_cancel`。
**响应 `data`**
成功即可，载荷可空。

### 按代币取消
**`DELETE /trade/order`** · auth: login · anchor `#delete-trade-order`

**需登录**。取消该代币未完成订单，包含待处理和处理中。交易代理不可用时返回 `trade.order_cancel`。
**Query**
- `address` — 代币地址，匹配 token_in 或 token_out
**响应 `data`**
已取消的订单 ID 数组。
- `"0190f7c8-1234-7000-8000-000000000001",` — 订单 UUID
- `"0190f7c8-1234-7000-8000-000000000002"`

### Gas 估价
**`GET /trade/gas/:type`** · auth: public · anchor `#get-trade-gas-type`

无需登录，仍要带公共请求头。`value` 是最小单位的单价，不是整笔要花的原生币。
- `bsc`、`base`、`monad`、`xone`、`xlayer`、`anubis`、`robinhood`：Wei，每个 gas 的单价。1 Gwei = 1e9 Wei。整笔原生币 = `value × gasLimit / 1e18`。`xone`、`xlayer`、`anubis`、`robinhood` 是固定估价，单位同样是 Wei。`low`、`medium`、`recommended` 是优先费；`high` 是含 base fee 的 max fee；`very_high` 是这份 max fee 的 2 倍。单位都是 Wei。
- `solana`：每个 compute unit 的 micro-lamports。1 lamport = 1e6 micro-lamports。整笔 lamports = `value × CU上限 / 1e6`。
- `jito`：整笔小费的 lamports。1 SOL = 1e9 lamports。SOL = `value / 1e9`。
**路径参数**
- `type` — solana | bsc | base | monad | xone | xlayer | anubis | robinhood | jito
**响应 `data`**
五档结构相同。下面是 `bsc` 的示例，`value` 为 Wei。
- `low` — 慢档
  - `value` — 最小单位，见上文按链区分
  - `min_wait_time_estimate` — 预计最短等待，毫秒。solana、jito 为 0
  - `max_wait_time_estimate` — 预计最长等待，毫秒。solana、jito 为 0
- `medium` — 标准档
  - `value` — 最小单位，见上文按链区分
  - `min_wait_time_estimate` — 预计最短等待，毫秒
  - `max_wait_time_estimate` — 预计最长等待，毫秒
- `high` — 快档。EVM 为含 base fee 的 max fee
  - `value` — 最小单位，见上文按链区分
  - `min_wait_time_estimate` — 预计最短等待，毫秒
  - `max_wait_time_estimate` — 预计最长等待，毫秒
- `very_high` — 极速档。EVM 为 high 的 2 倍
  - `value` — 最小单位，见上文按链区分
  - `min_wait_time_estimate` — 预计最短等待，毫秒
  - `max_wait_time_estimate` — 预计最长等待，毫秒
- `recommended` — 推荐档，与 medium 相同
  - `value` — 最小单位，见上文按链区分
  - `min_wait_time_estimate` — 预计最短等待，毫秒
  - `max_wait_time_estimate` — 预计最长等待，毫秒

### 交易签名
**`POST /trade/signature`** · auth: login · anchor `#post-trade-signature`

**需登录**。EVM 合约调用签名。
**Body**
- `chain` — 链
- `app_id` — 业务标识
- `calldata` — 十六进制 calldata，可带或不带 0x
**响应 `data`**
- `app_id` — 原业务标识
- `chain` — 链
- `from` — 签名钱包
- `to` — 目标合约
- `calldata` — 签名后的 calldata

### 原生币信息
**`GET /native-coin-info`** · auth: public · anchor `#get-native-coin-info`

无需登录。各链原生币与稳定币，闪兑与交易选币用。优先读管理后台「原生币/稳定币」`cms_native_coins`；表为空时才走代码默认（solana / bsc / ethereum / base）。每行 `extra.stables` 会作为 `type=stable` 一并返回，改 Logo / 稳定币 **App 不用发版**。
**响应 `data`**
对象数组。
- `chain` — 链
- `coin_address` — 合约；EVM 原生币为 wrapped 地址
- `coin_symbol` — 符号
- `coin_logo` — Logo
- `coin_price` — 参考价；稳定币为 1
- `type` — native 原生币 | stable 稳定币

### 原生币价格
**`GET /token/:chain/native`** · auth: public · anchor `#get-token-chain-native`

无需登录。`:chain` 可为单链或 `all`。
**Query**
- `price_change` — true 返回涨跌结构；false 只返回价格
**单链 + `price_change=false`**
`data` 为价格字符串，例如 `"580.12"`。
**单链 + `price_change=true`**
- `price` — 当前 USD 价
- `price_1h_ago` — 1 小时前价格
- `price_change_1h` — 1 小时涨跌幅（小数，非百分比）
- `price_24h_ago` — 24 小时前价格
- `price_24h_change` — 24 小时涨跌幅（小数，非百分比）
- `updated_at` — 更新时间 Unix 秒，可省略
**`chain=all` + `price_change=false`**
- `solana` — SOL USD 价
- `bsc` — BNB USD 价
- `base` — ETH（Base 原生）USD 价
**`chain=all` + `price_change=true`**
- `bsc`
  - `price` — 当前 USD 价
  - `price_1h_ago` — 1 小时前价格
  - `price_change_1h` — 1 小时涨跌幅
  - `price_24h_ago` — 24 小时前价格
  - `price_24h_change` — 24 小时涨跌幅
  - `updated_at` — 更新时间 Unix 秒
  - `weight` — 报价权重

---

## 9. 闪兑 {#9-flash}

Source: `docs/api-raw/flash.html` · 11 endpoints, 11 sections

### 闪兑支持的链
**`GET /swap/chains`** · auth: public · anchor `#get-swap-chains`

无需登录。含链、代币列表及参考价。
**响应 `data`**
- `chains`
  - `chain_name` — 链名：solana | bsc | base | anubis 等
  - `whitelist` — true 时 tokens 就是这条链能兑换的全部代币，客户端不要再列出钱包里的其他币
  - `tokens`
    - `symbol` — 符号
    - `address` — 合约；原生币按链约定
    - `decimals` — 精度
    - `price_usd` — 参考价，拉价失败可空
`whitelist` 表示这条链的代币是否以 `GET /swap/tokens` 为全部可兑换范围。Anubis 为 true。

### 闪兑预览
**`GET /swap/preview`** · auth: login · anchor `#get-swap-preview`

**需登录**。预览缓存 30 秒，执行时带 `preview_id`。同链按站内现货池报价并下市价单，不要求代币在兑换短名单里；没有可交易池时返回 `swap.no_route_available`。
下面八对同币跨入走 Anubis 官方桥，页面不返回桥名，这条失败不会改走别的桥：
- BSC → Anubis：USDT、DAI、BNB、USDC
- Polygon → Anubis：USDT、USDC、DAI、POL
到账按两边共享精度截断后 1:1。手续费是源链主链币上的 Mailbox gas，`fee_rate` 为 0，不再加平台费和三方 0.3%。`formatted_fee` 带 BNB 或 POL。数量超出官方名单的人类可读上下限时返回 `swap.amount_out_of_range`。执行时重新报价，到账变了或 gas 高于预览锁定的费用时返回 `swap.quote_expired`，不会发出旧交易。其余跨入（不同币种、Ethereum、A）和全部跨出仍走 GaleBridge。源链交易没广播或回执失败时订单失败，余额不变；已经广播则保持进行中，直到 Anubis 到账。
**Query**
- `from_chain` — 源链
- `to_chain` — 目标链
- `from_token` — 源代币；原生币按链约定
- `to_token` — 目标代币
- `amount` — 输入数量（最小单位）
- `from_decimals` — 源代币精度
- `to_decimals` — 目标代币精度
**响应 `data`**
- `preview_id` — 预览 ID，执行时回传
- `swap_type` — same_chain | cross_chain
- `expires_at` — 过期 Unix 秒
- `is_two_bridge_swap` — 是否两步桥
- `quote`
  - `amount_in` — 输入（最小单位）
  - `amount_out` — 预计输出
  - `amount_out_min` — 含滑点最少输出
  - `formatted_amount_out` — 可读输出
  - `price_impact` — 价格影响 %
  - `fee_amount` — 实际扣的平台手续费，付出代币的最小单位。默认 30 bps。官方跨入是源链 Mailbox gas 的 wei
  - `fee_rate` — 实际扣费费率。默认 0.003（0.3%）。官方跨入是 0
  - `formatted_fee` — 手续费的美元价值，确认页「手续费」读这个。官方跨入仍是带主链币符号的 gas，例如 "0.000123 BNB"
  - `exchange_rate` — 兑换比
- `route`
  - `path` — 路径，不含桥或池子的名字
  - `bridges`
    - `bridge_name` — 不返回提供商名称
    - `estimated_time` — 预计耗时
    - `output_amount` — 该桥输出
    - `fee` — 桥费
    - `fee_currency` — 桥费币种
    - `recommended` — 是否推荐
- `gas_estimate`
  - `gas_limit` — gas limit
  - `gas_price` — Wei
  - `gas_cost_native` — 原生币
  - `gas_cost_usd` — USD
- `contract_info`
  - `approve_contract` — 授权合约
  - `aggregator_contract` — 聚合合约
  - `needs_approval` — 是否需要授权
- `total_cost`
  - `swap_fee_usd` — 兑换费 USD
  - `gas_fee_usd` — Gas USD
  - `bridge_fee_usd` — 桥费 USD
  - `total_usd` — 合计
  - `bridge_fee_formatted` — 可读桥费
  - `gas_fee_formatted` — 可读 Gas
报价失败时看 `error.reason`，不要解析桥返回的英文：
- `reason` — swap.token_unsupported 代币不在列表；swap.no_bridge_available / swap.no_route_available 没有路线
- `metadata`
  - `min_amount` — 付出币的人类可读下限，amount_out_of_range 才有
  - `max_amount` — 付出币的人类可读上限

### 闪兑执行
**`POST /swap/execute`** · auth: login · anchor `#post-swap-execute`

**需登录**。交易场景开着时，和现货下单一样要带 `security_password` 或 `security_ticket`（场景 `trade`）。场景关着时两个都不要。Google 验证器不参与闪兑。
**Body**
- `preview_id` — 预览 ID
- `bridge_selection` — 桥名，跨链可选，默认推荐桥
- `max_slippage` — 最大滑点 %
- `security_password` — 交易场景开着时与 security_ticket 二选一；场景关着不传
- `security_ticket` — trade 场景票据。见账户文档「生物识别」
**响应 `data`**
- `swap_id` — 兑换 ID
- `status` — pending | submitted | confirming
- `tx_hash` — 源链哈希，可空
- `from_chain_id` — 源链 ID
- `to_chain_id` — 目标链 ID
- `estimated_completion` — 预计完成
- `tracking_url` — 追踪页
- `is_two_bridge_swap` — 是否两步桥
- `relay_task_id` — 中转任务，可空
- `step_one_status` — 第一步状态，可空
- `step_two_status` — 第二步状态，可空

### 闪兑记录
**`GET /swap/records`** · auth: login · anchor `#get-swap-records`

**需登录**。本接口分页用 `page`（从 1 起），不是 `offset`。
**Query**
- `status` — pending,success,failed，逗号分隔，可空
- `swap_type` — same_chain | cross_chain，可空
- `from_chain_id` — 源链 ID，可空
- `page` — 页码，从 1 起
- `page_size` — 每页 1~100
- `sort_by` — created_at | amount
- `order` — desc | asc
**响应 `data`**
- `total` — 总条数
- `page` — 当前页
- `page_size` — 每页
- `records`
  - `swap_id` — 兑换 ID
  - `swap_type` — 类型
  - `status` — 状态
  - `from_chain_id` — 源链 ID
  - `from_chain_name` — 源链名
  - `to_chain_id` — 目标链 ID
  - `to_chain_name` — 目标链名
  - `from_token`
    - `address` — 源代币
    - `symbol` — 符号
    - `amount` — 数量
    - `amount_usd` — USD
  - `to_token`
    - `address` — 目标代币
    - `symbol`
    - `amount`
    - `amount_usd`
  - `fee_total_usd` — 总费用 USD
  - `tx_hash` — 哈希
  - `bridge_name` — 不返回提供商名称
  - `created_at` — 创建
  - `completed_at` — 完成，可空
  - `duration_seconds` — 耗时秒，可空

### 闪兑详情
**`GET /swap/:swap_id`** · auth: login · anchor `#get-swap-swap-id`

**需登录**。路径 `swap_id` 为兑换 UUID。
**响应 `data`**
- `swap_id` — 兑换 ID
- `user_id` — 用户
- `swap_type` — same_chain | cross_chain
- `status` — pending | success | failed 等
- `from_chain`
  - `chain_id` — 源链 ID
  - `name` — 源链名
  - `token_address` — 源代币
  - `token_symbol` — 符号
  - `token_decimals` — 精度
  - `amount` — 原始数量
  - `formatted_amount` — 可读数量
  - `amount_usd` — USD
  - `token_price` — 单价 USD
  - `token_market_cap` — 市值，可空
- `to_chain`
  - `chain_id` — 目标链 ID
  - `name` — 目标链名
  - `token_address` — 目标代币
  - `token_symbol` — 符号
  - `token_decimals` — 精度
  - `amount` — 原始数量
  - `formatted_amount` — 可读数量
  - `amount_usd` — USD
  - `token_price` — 单价
  - `token_market_cap` — 市值，可空
- `transactions` — 链上交易信息，字段随实现
- `fees`
  - `swap_fee`
    - `amount` — 实际扣的平台手续费，付出代币的最小单位。默认 30 bps
    - `formatted` — 可读手续费数量。成交页优先读 usd
    - `usd` — 手续费美元。成交页「手续费」读这个，是实际扣费费率乘付出数量再乘付出币单价
    - `tx_hash` — 单独划转时的哈希；合成在兑换交易里时为空
  - `gas_fee`
    - `amount` — Gas，主链币最小单位
    - `formatted` — 可读 Gas
    - `usd` — Gas USD
  - `bridge_fee`
    - `amount` — 桥费，同链为 0
    - `formatted` — 可读桥费
- … (+6 more lines, see raw HTML)

### 跨链兑换配置
**`GET /biz/bridge/infos`** · auth: login · anchor `#get-biz-bridge-infos`

**需登录**。按交易对询价。
**Query**
- `source_chain` — 源链
- `destination_chain` — 目标链
- `source_token` — 源代币
- `destination_token` — 目标代币
**响应 `data`**
- `source_min_amount` — 源链最小数量
- `source_usd_price` — 源代币价格
- `destination_usd_price` — 目标代币价格
- `exchange_rate` — 兑换比

### 创建跨链兑换
**`POST /biz/bridge/create`** · auth: login · anchor `#post-biz-bridge-create`

**需登录**。不要 Google 验证器，也不受冷却限制。提现场景开着时带 `security_password` 或 `security_ticket`（场景 `withdraw`）。场景关着时这两个都不要。
`POST /trade/bridge` 是另一条跨链（Kafka）。字段为 `from`、`recipient`、`source_chain`、`source_token`、`dest_chain`、`dest_token`、`amount_in`。跨链兑换不要 `two_factor`，也不受改密码、换邮箱、重置或解绑验证器之后的冷却限制。提现场景开着时带 `security_password` 或 `security_ticket`。
**Body**
- `wallet_address` — 付款钱包
- `source_chain` — 源链
- `destination_chain` — 目标链
- `source_token` — 源代币
- `destination_token` — 目标代币
- `amount` — 数量
- `security_password` — 提现场景开着时与 security_ticket 二选一；场景关着不传
- `security_ticket` — withdraw 场景票据。见账户文档「生物识别」
**响应 `data`**
创建结果对象，字段同「跨链兑换详情」。

### 跨链兑换记录
**`GET /biz/bridge/create-logs`** · auth: login · anchor `#get-biz-bridge-create-logs`

**需登录**。
**Query**
- `offset` — 页码
- `limit` — 每页
**响应 `data`**
分页 `{ total, list }`。list 元素：
- `id` — 记录 ID
- `category` — bridge | transfer_in | transfer_out
- `source_chain` — 源链
- `destination_chain` — 目标链
- `source_symbol` — 源符号
- `destination_symbol` — 目标符号
- `source_logo` — 源 Logo
- `destination_logo` — 目标 Logo
- `source_amount` — 源数量
- `destination_amount` — 目标数量
- `source_usd_price` — 源价格
- `destination_usd_price` — 目标价格
- `status` — 状态
- `type` — 类型
- `from` — 用户源地址
- `to` — 用户目标地址
- `source_bridge` — 源链系统收款
- `destination_bridge` — 目标链系统出款
- `tx_hash` — 链上哈希
- `create_at` — 创建

### 跨链兑换详情
**`GET /biz/bridge/create-detail`** · auth: login · anchor `#get-biz-bridge-create-detail`

**需登录**。
**Query**
- `id` — 记录 ID
**响应 `data`**
- `id` — 记录 ID
- `source_chain` — 源链
- `destination_chain` — 目标链
- `source_symbol` — 源符号
- `destination_symbol` — 目标符号
- `source_logo` — 源 Logo
- `destination_logo` — 目标 Logo
- `source_amount` — 源数量
- `destination_amount` — 目标数量
- `source_usd_price` — 源价格
- `destination_usd_price` — 目标价格
- `status` — 状态
- `info` — 说明，可空
- `gas` — Gas
- `rate` — 汇率
- `chain` — 当前相关链
- `hash` — 哈希
- `from` — 用户源地址
- `to` — 用户目标地址
- `source_bridge` — 源链系统地址
- `destination_bridge` — 目标链系统地址
- `type` — 类型
- `create_at` — 创建

### 跨链询价
**`GET /trade/quote/bridge`** · auth: login · anchor `#get-trade-quote-bridge`

**需登录**。旧桥询价；稿面闪兑主路径仍是 `/swap/preview` 与 `/biz/bridge/infos`。
**Query**
- `from` — 源钱包
- `recipient` — 收款地址
- `source_chain` — 源链
- `source_token` — 源代币；原生币也可传链上 native 地址
- `dest_chain` — 目标链
- `dest_token` — 目标代币
- `amount_in` — 可读数量
**响应 `data`**
Agent 桥报价对象，字段随路由变化。

### 原生币信息
**`GET /native-coin-info`** · auth: public · anchor `#get-native-coin-info`

无需登录。各链原生币与稳定币，闪兑与交易选币用。优先读管理后台「原生币/稳定币」`cms_native_coins`；表为空时才走代码默认（solana / bsc / ethereum / base）。每行 `extra.stables` 会作为 `type=stable` 一并返回，改 Logo / 稳定币 **App 不用发版**。
**响应 `data`**
对象数组。
- `chain` — 链
- `coin_address` — 合约；EVM 原生币为 wrapped 地址
- `coin_symbol` — 符号
- `coin_logo` — Logo
- `coin_price` — 参考价；稳定币为 1
- `type` — native 原生币 | stable 稳定币

---

## 10. 划转 {#10-transfer}

Source: `docs/api-raw/transfer.html` · 11 endpoints, 11 sections

### 划转列表
**`GET /trade/transfer`** · auth: login · anchor `#get-trade-transfer`

**需登录**。打到平台手续费地址的转出不在这个列表里，那笔费用记在对应闪兑详情的 `fees.swap_fee`，发送和兑换不再各显示一条。
**Query**
- `chain` — 链，可空
- `type` — 0 转入 1 转出，可空
- `status` — 0 待处理 1 执行中 2 失败 3 已完成，可空；不传只返回已完成
- `from` — 转出地址，可空
- `to` — 转入地址，可空
- `token` — 代币，可空
- `begin` — 起始，可空
- `end` — 结束，可空
- `include_invisible` — 是否含隐藏
- `not_include_failed` — 是否排除失败
- `offset` — 页码
- `limit` — 每页
**响应 `data`**
分页 `{ total, list }`。list 元素：
- `id` — 划转 UUID
- `type` — transfer_in 接收 / transfer_out 发送
- `type_display` — 中文展示：接收 / 发送
- `status` — PENDING 待处理 / EXECUTING 执行中 / FAILED 失败 / EXECUTED 已完成
- `chain` — 链
- `user_id` — 用户
- `from` — 发送地址
- `to` — 接收地址
- `amount` — 数量（可读单位）
- `value` — 数量（链上最小单位，wei / lamports），可能为 "0"
- `price` — 代币美元单价，可能为 "0"
- `transaction_id` — 链上哈希，未上链时不返回
- `gas_fee` — 链上实付网络费（主链币可读单位），只有已上链的发送记录才有，接收记录或读不到回执时不返回
- `gas_fee_symbol` — 网络费单位，随 gas_fee 一起返回
- `executing_at` — 开始执行时间，可空
- `executed_at` — 完成时间，未完成时不返回
- `failed_at` — 失败时间，未失败时不返回
- `reasons` — 失败原因，键是状态名，例如 {"FAILED": {"payer": "", "action": "", "type": "", "error": "..."}}；没有时不返回
- `Invisible` — 是否隐藏记录（字段名首字母大写），列表默认不返回隐藏行
- `token` — 代币对象；主链币也会返回
  - `chain` — 链
  - `address` — 地址，主链币为链上约定的主链币地址
  - `symbol` — 符号
  - `name` — 名称
  - `decimals` — 精度
  - `logo_url` — Logo
- `created_at` — 创建时间
- `updated_at` — 更新时间

### 划转详情
**`GET /trade/transfer/:id`** · auth: login · anchor `#get-trade-transfer-id`

**需登录**。只能查自己的记录。发送详情页的「Gas 费」读 `gas_fee` + `gas_fee_symbol`，没有这两个字段时不显示这一行。纯转账没有滑点，不返回 `slippage_percent`。
**Path**
- `id` — 划转 UUID，取自划转列表的 id
**响应 `data`**
单条对象，字段和划转列表元素相同。示例是一笔已完成的 SOL 发送：
- `id` — 划转 UUID
- `type` — transfer_in 接收 / transfer_out 发送
- `type_display` — 中文展示：接收 / 发送
- `status` — PENDING 待处理 / EXECUTING 执行中 / FAILED 失败 / EXECUTED 已完成
- `chain` — 链
- `user_id` — 用户
- `from` — 发送地址
- `to` — 接收地址
- `amount` — 数量（可读单位）
- `value` — 数量（链上最小单位，这里是 lamports），可能为 "0"
- `price` — 代币美元单价，可能为 "0"
- `transaction_id` — 链上哈希，未上链时不返回
- `gas_fee` — 链上实付网络费（主链币可读单位），接收记录或读不到回执时不返回
- `gas_fee_symbol` — 网络费单位，随 gas_fee 一起返回
- `executing_at` — 开始执行时间，可空
- `executed_at` — 完成时间，未完成时不返回
- `Invisible` — 是否隐藏记录（字段名首字母大写）
- `token` — 代币对象；主链币也会返回
  - `chain` — 链
  - `address` — 地址，主链币为链上约定的主链币地址
  - `symbol` — 符号
  - `name` — 名称
  - `decimals` — 精度
  - `logo_url` — Logo
- `created_at` — 创建时间
- `updated_at` — 更新时间

### 发起划转
**`POST /trade/transfer`** · auth: login · anchor `#post-trade-transfer`

**需登录**。提现 / 转账前必须绑定 Google 验证器，每次强制验证 `totp`，和生物识别开关无关。提现场景开着时再带 `security_password` 或 `security_ticket`（场景 `withdraw`）里的一个。场景关着时这两个都不要。
**Body**
- `chain` — 链
- `from` — 转出钱包（须属于当前用户）
- `to` — 转入地址
- `token` — 代币；原生币可空
- `amount` — 数量
- `two_factor_method` — 仅 totp（Google 验证器）
- `two_factor` — 6 位 Google 验证码，必填
- `security_password` — 提现场景开着时与 security_ticket 二选一；场景关着不传
- `security_ticket` — withdraw 场景票据。见账户文档「生物识别」
**响应 `data`**
划转对象，字段同「划转列表」元素。

### 合约划转参数
**`GET /trade/perp/transfer`** · auth: login · anchor `#get-trade-perp-transfer`

**需登录**。不缓存。划转页和「开通合约账户」弹层都先打这一条，再决定按钮文案。不划转资金，也不要 Google 验证器。
链和币种固定：Arbitrum 上的 USDC。稿面的链、币种下拉只展示，不要改成别的链或别的币，也不要为此再打询价。百分比 25 / 50 / 70 / 100 用 `spot_available` 或 `perp_available` 在客户端乘，服务端不另给一份比例。
钱包是该用户最早的一组 EVM 托管钱包（`chain=base` 那一行）。Arbitrum 上是同一个地址。合约账户也是这个地址。没有钱包时 `wallet.address` 为空，两个可用都是 `"0"`，不要发划转。
`activated` 为 false 时弹出开通层：钱包名、地址、开通条件 `deposit.min_amount`、手续费 `deposit.fee`。点「启用交易」只是进入划转页，没有单独的开通接口。第一笔划入在链上成功后，`users.perpetual` 变为 true，之后 `GET /user/bootstrap` 的 `perpetual.activated` 才是 true。
可用余额：
- `spot_available` = Arbitrum 原生 USDC + 桥接 USDC.e。优先读链上。节点失败时改读库里的余额。两边都失败时 `spot_ready` 为 false，三个现货数量是 `"0"`，这时不要把按钮当成「真的没有钱」。
- `perp_available` 是合约账户当前能划回或转出的 USDC，和发送页是同一个数。统一账户优先用 Hyperliquid `tokenToAvailableAfterMaintenance` 里的 USDC，这是维持保证金之后还能提走的数量。没有这份数时：没有现货余额用全仓 `totalRawUsd`；没有占用保证金用现货 USDC 总额；有占用时用现货总额减去全仓占用，再加上永续可提，小于 0 则为 `"0"`。现货状态没读到时才用永续 `withdrawable`。查询失败时 `perp_available_ready` 为 false。
**响应 `data`**
- `activated` — 合约账户是否已开通。第一笔划入链上成功后变为 true
- `wallet`
  - `id` — 钱包 ID。没有钱包时为 "0"
  - `name` — 钱包名称，开通弹层和划转页「从 / 到」展示
  - `address` — EVM 地址，小写。开通弹层的地址、划出和划回都是它
- `chain` — 固定 Arbitrum，下拉不要切换
- `token` — 固定 USDC，下拉不要切换
- `token_address` — Arbitrum 原生 USDC
- `bridged_token_address` — Arbitrum 桥接 USDC.e，和原生加在一起当可用
- `spot_available` — 钱包可划入合约的 USDC，原生加桥接
- `spot_native` — 其中原生 USDC
- `spot_bridged` — 其中 USDC.e。划入时不够的原生会先换成原生再进桥
- `spot_ready` — false 表示余额没读到，spot_* 的 0 不能当成真的没钱
- `perp_available` — 合约可划回钱包的 USDC
- `perp_available_ready` — false 表示合约余额没读到
- `deposit_in_progress` — true 时上一笔划入还没结束，约 3 分钟内不能再划入
- `deposit`
  - `min_amount` — 划入最少数量，含手续费。开通弹层「需最低充值」
  - `fee` — 划入总手续费。开通弹层「手续费」
  - `bridge_fee` — 其中 Hyperliquid 桥扣除
  - `service_fee` — 其中代付地址扣除，用来付 Arbitrum gas
- `withdrawal`
  - `min_amount` — 划回必须大于这笔手续费。等于 1 会被拒
  - `fee` — 划回手续费，从划出数量里扣
  - `eta` — 到账时间，划回方向展示

### 钱包划入合约
**`POST /trade/perp/deposit`** · auth: login · anchor `#post-trade-perp-deposit`

**需登录**。成功 HTTP `201`。把指定数量的 Arbitrum USDC 从当前 EVM 钱包划进 Hyperliquid 合约账户。只划 `amount` 这一笔，不会把钱包里剩下的 USDC 一起划走。
未开通也可以划。这一笔在链上成功后才会开通，开通前下单、划回都会被拒绝。
`amount` 是从钱包划出的数量，含手续费。最少 `5.2`。总手续费 `1.2`：`0.2` 给代付地址，其余进 Hyperliquid 桥，桥再扣 `1`。进合约的数量是 `amount - 1.2`。例如 `5.2` 进合约 `4`，`120` 进合约 `118.8`。
原生 USDC 不够时，会把 USDC.e 换成原生再划。可用按两种加总。换不出来时这一笔记成失败。
划转不要 Google 验证器，`two_factor` 不用传，也不受绑定、改密码、换邮箱、重置或解绑验证器之后的冷却限制。提现场景开着时带 `security_password` 或 `security_ticket`（场景 `withdraw`），场景关着时这两个都不要，见账户文档「生物识别」。
链上当场失败时这个接口直接返回错误，不再先回 201。对方收下后才是 HTTP `201`，状态 `EXECUTING`。用返回的 `id` 轮询「合约划转详情」，或看「合约划转记录」。`EXECUTING` / 「处理中」时钱包余额可能还没减完。`EXECUTED` / 「已完成」后这笔才从钱包划出，合约侧还要等桥入账。`FAILED` / 「失败」不会开通账户。
上一笔划入还在处理时返回 400，`message` 为 `deposit in progress`，大约 3 分钟。不要连点。
**Body**
- `amount` — 从钱包划出的 USDC，含 1.2 手续费，最少 5.2
- `security_password` — 提现场景开着时与 security_ticket 二选一；场景关着不传
- `security_ticket` — withdraw 场景票据。见账户文档「生物识别」
**响应 `data`**
- `id` — 划转记录 ID，用来查详情
- `direction` — 固定 deposit，钱包划入合约
- `status` — 提交时为 EXECUTING。之后以详情为准
- `status_display` — 给界面的状态文案
- `chain` — 固定 arbitrum
- `token` — 固定 USDC
- `amount` — 从钱包划出的数量，含手续费
- `fee` — 总手续费
- `bridge_fee` — Hyperliquid 桥扣除
- `service_fee` — 代付地址扣除
- `net_amount` — 进入合约账户的数量，等于 amount - fee
- `depositor` — 划出的 EVM 钱包，小写
**错误**

### 合约划回钱包
**`POST /trade/perp/withdrawal`** · auth: login · anchor `#post-trade-perp-withdrawal`

**需登录**。成功 HTTP `201`。把合约账户里的 USDC 划回 Arbitrum 钱包。必须已经开通，否则 403 `trade.perp_account_unactivated`。
`amount` 是从合约账户划出的数量，含手续费。必须大于手续费 `1`，没有另外的 2 USDC 下限。手续费由 Hyperliquid 从这笔数量里扣。钱包到账是 `amount - 1`。例如划回 `1.5`，钱包到账 `0.5`；划回 `100`，钱包到账 `99`。
Hyperliquid 当场拒绝时，这个接口直接返回错误，不再先回 201。常见是超过可提：406 `trade.insufficient_balance`，`metadata.withdrawable` 是维持保证金之后还能提的数量。对方接受后状态仍是 `EXECUTING`，大约 1～5 分钟到账。
`to` 可以不传，不传就划回当前这组钱包的 EVM 地址，也就是划转页上的 My Wallet。传了就必须是合法 EVM 地址，可以是自己的钱包，也可以是别的 EVM 地址。地址大小写不限。
到账大约 1～5 分钟。提交成功时状态是 `EXECUTING`，文案「到账中」。Hyperliquid 账本出现这笔提现后改为 `EXECUTED` / 「已完成」，并把当时的账本哈希写进 `transaction_id`。这不是 Arbitrum 到账交易的哈希。超过约 30 分钟仍没有账本记录时，状态会停在「到账中」，需要再查详情，不要当成失败。
划转不要 Google 验证器，也不受冷却限制，划回自己的钱包和划到其它地址都一样。提现场景开着时带安全密码或 `withdraw` 票据。
**Body**
- `to` — 收款 EVM 地址。空则划回当前钱包，可以填自己的地址
- `amount` — 从合约划出的数量，含 1 USDC 手续费，必须大于 1
- `security_password` — 提现场景开着时与 security_ticket 二选一；场景关着不传
- `security_ticket` — withdraw 场景票据。见账户文档「生物识别」
**响应 `data`**
- `id` — 划转记录 ID
- `direction` — 固定 withdrawal，合约划回钱包
- `status` — 提交时为到账中
- `status_display` — 给界面的状态文案
- `chain` — 到账链，固定 arbitrum
- `token` — 固定 USDC
- `address` — 收款钱包
- `counterparty` — 划出方，合约账户
- `amount` — 从合约划出的数量，含手续费
- `fee` — 手续费
- `bridge_fee` — 出金没有再拆，和 fee 相同
- `service_fee` — 出金不另收代付费
- `net_amount` — 钱包到账数量，等于 amount - fee
- `eta` — 未完成时返回。已完成或失败后详情里不再带
- `transaction_id` — 到账后才有 Hyperliquid 账本哈希
- `created_at` — 提交时间
**错误**

### 合约划转记录
**`GET /trade/perp/transfers`** · auth: login · anchor `#get-trade-perp-transfers`

**需登录**。不缓存。合约账户页的「资产记录」，以及划转页提交后的列表。只含钱包和合约账户之间的 USDC 划转，不含 `GET /trade/transfer` 的钱包互转，也不含合约下单。
默认含处理中、到账中、成功、失败。分页方式和别的列表一样：`offset` 是页码，从 0 开始，跳过 `offset × limit` 条。`limit` 默认 10，最大 100。按创建时间倒序。
`direction=deposit` 只看划入，`withdrawal` 只看划回。`status` 可传 `0` / `PENDING`、`1` / `EXECUTING`、`2` / `FAILED`、`3` / `EXECUTED`。
手续费按当前规则回填，不另存在记录上：划入总是 1.2（桥 1 + 代付 0.2），划回总是 1。`net_amount` 用这个手续费从 `amount` 里减，减完小于 0 则为 `"0"`。
**Query**
- `direction` — 可空。deposit 划入 | withdrawal 划回。空则两种都返回
- `status` — 可空。0 PENDING | 1 EXECUTING | 2 FAILED | 3 EXECUTED，也可用这四个单词
- `offset` — 页码，从 0 开始
- `limit` — 每页，默认 10，最大 100
**响应 `data`**
分页 `{ total, list }`。`list` 元素：
- `id` — 记录 ID
- `direction` — deposit 钱包划入合约 | withdrawal 合约划回钱包
- `status` — PENDING | EXECUTING | FAILED | EXECUTED
- `status_display` — 处理中 | 到账中 | 已完成 | 失败。划回的 EXECUTING 是「到账中」，划入的 EXECUTING 是「处理中」
- `chain` — 固定 arbitrum
- `token` — 固定 USDC
- `address` — 钱包地址。划入是划出钱包，划回是收款钱包
- `counterparty` — 另一侧，合约账户
- `amount` — 从划出方扣掉的数量，含手续费
- `fee` — 总手续费。划入 1.2，划回 1
- `bridge_fee` — 划入是桥的 1；划回等于 fee
- `service_fee` — 划入是代付 0.2；划回是 0
- `net_amount` — 划入是进合约的数量；划回是钱包到账数量
- `eta` — 只有未完成的划回才有。划入、已完成、失败都省略
- `transaction_id` — 划入完成后是 Arbitrum 交易哈希。划回完成后是 Hyperliquid 账本哈希。处理中为空则省略
- `created_at` — 提交时间
- `executing_at` — 开始处理时间，可空
- `executed_at` — 完成时间。划回是账本确认时间，不是钱包余额变掉的同一秒。可空
- `failed_at` — 失败时间。未失败时省略
`total` 是符合筛选的条数。没有记录时 `list` 为空数组，`total` 为 0。

### 合约划转详情
**`GET /trade/perp/transfers/:id`** · auth: login · anchor `#get-trade-perp-transfers-id`

**需登录**。不缓存。路径 `id` 是划入或划回返回的记录 ID。响应 `data` 为单条，字段同「合约划转记录」元素。
划入提交后隔一小段才会出现链上结果：先是 `EXECUTING`，链上划出成功变为 `EXECUTED` 并带上 `transaction_id`，失败变为 `FAILED`。划回在到账前一直是 `EXECUTING` / 「到账中」，并带 `eta`。建议每几秒拉一次，直到 `EXECUTED` 或 `FAILED`。
记录不存在，或不属于当前用户：404，`trade.perp_transfer_not_found`。`)

### 钱包列表
**`GET /wallet`** · auth: login · anchor `#get-wallet`

**需登录**。托管钱包，按组返回。
**响应 `data`**
对象数组。
- `id` — 钱包 ID
- `group_id` — 钱包组，同一组多链共用
- `name` — 名称
- `chain` — 链
- `address` — 地址
- `created_at` — 创建
- `updated_at` — 更新

### 改钱包名
**`PATCH /wallet/:id`** · auth: login · anchor `#patch-wallet-id`

**需登录**。路径 `id` 可以是钱包组 `group_id`，也可以是 `GET /wallet` 或余额里某一条链的钱包行 `id`。两种都会改该组下所有链的名称。对不上返回 `wallet.not_found`。
**Body**
- `name` — 新名称，最长 64
**响应 `data`**
成功即可，载荷可空。

### 余额
**`GET /user/balances`** · auth: login · anchor `#get-user-balances`

**需登录**。资产页和交易页持仓都读这份数据。按钱包组索引。
交易页「已买入」「已卖出」读资产上的 `total_buy`、`total_buy_usd`、`total_sell`、`total_sell_usd`，`position` 里的同名字段是同一组数。`amount` 是当前持仓，不是累计买入。已买入不扣已卖出；没有成交记录时这四个字段为 `"0"`。
**响应 `data`**
- `222` — key 为 group_id
  - `id` — 钱包 ID
  - `group_id` — 钱包组
  - `name` — 名称
  - `chain` — 链
  - `address` — 地址
  - `total` — 该链资产合计 USD
  - `hidden_count` — 已隐藏代币个数
  - `hidden_usd_amount` — 已隐藏代币 USD
  - `assets`
    - `address` — 代币地址；原生币为链配置地址
    - `symbol` — 符号
    - `name` — 名称
    - `decimals` — 精度
    - `logo_url` — Logo，可空
    - `total_supply` — 总供应
    - `last_price_usd` — 最新价
    - `price_change_24h` — 24h 涨跌 %，截断到小数点后 2 位
    - `amount` — 持仓数量
    - `usd_amount` — 持仓 USD
    - `avg_buy_cost` — 买入均价，可空
    - `unrealized_pnl` — 未实现盈亏 USD
    - `unrealized_pnl_percent` — 未实现盈亏 %
    - `total_buy` — 累计买入数量，不扣已卖出
    - `total_buy_usd` — 累计买入价值 USD
    - `total_sell` — 累计卖出数量
    - `total_sell_usd` — 累计卖出价值 USD
    - `is_hidden` — 是否隐藏
    - `risk_tags` — 风险标签，可空
    - `position` — 该代币盈亏，可空
      - `holding_amount` — 持仓数量
      - `holding_amount_usd` — 持仓 USD
      - `total_cost_basis` — 成本
      - `average_cost` — 均价
      - `realized_pnl` — 已实现盈亏
      - `total_buy` — 累计买入数量，不扣已卖出
      - `total_sell` — 累计卖出数量
      - `total_buy_usd` — 累计买入价值 USD
      - `total_sell_usd` — 累计卖出价值 USD
      - `buy_count` — 买入笔数
- … (+2 more lines, see raw HTML)

---

## 11. 资产 {#11-assets}

Source: `docs/api-raw/assets.html` · 12 endpoints, 12 sections

### 钱包列表
**`GET /wallet`** · auth: login · anchor `#get-wallet`

**需登录**。托管钱包，按组返回。
**响应 `data`**
对象数组。
- `id` — 钱包 ID
- `group_id` — 钱包组，同一组多链共用
- `name` — 名称
- `chain` — 链
- `address` — 地址
- `created_at` — 创建
- `updated_at` — 更新

### 创建钱包
**`POST /wallet`** · auth: login · anchor `#post-wallet`

**需登录**。按名称创建一组多链托管钱包。当前限制 1 组。
**Body**
- `name` — 钱包名，最长 64
**响应 `data`**
钱包对象数组，字段同「钱包列表」。

### 导出助记词
**`POST /wallet/:id/mnemonic`** · auth: login · anchor `#post-wallet-id-mnemonic`

**需登录**。`:id` 是 `GET /wallet` 里的 `group_id`。导出这一组托管钱包的 12 个英文助记词。EVM 地址由 `m/44'/60'/0'/0/0` 推出，Solana 地址由 `m/44'/501'/0'/0'` 推出。
可以反复导出，服务端保留这串助记词。私钥也留在服务端用来签名。这次改动之前创建的钱包没有助记词，返回 `wallet.mnemonic_unavailable`。不要求已绑定邮箱。创建钱包后第一次读取不做校验，请求体只要 `public_key`。已经导出过再请求，不要谷歌验证器，提现场景开着时再带 `security_password` 或 `security_ticket`（场景 `withdraw`）。
本机清掉助记词明文之后，Thumb 登录和 Anubis 发币交易不要在本地签。改调「代签个人消息」和「代签交易」。
助记词不出现在 JSON 明文里。客户端每次请求临时生成一对 P-256 密钥，私钥留在设备上，公钥放进 `public_key`。服务端另生成一对临时密钥，用 ECDH 共享秘密加密助记词。这套临时密钥用完即丢，下次导出重新生成。
`public_key` 和 `ephemeral_public_key` 的编码同生物识别「公钥怎么编码」：标准 Base64，65 字节未压缩点 `0x04 || X || Y`，或 X.509 SubjectPublicKeyInfo 的 DER。响应里的 `ephemeral_public_key` 固定是 65 字节未压缩点的 Base64。
解密：
1. 用客户端私钥和服务端 `ephemeral_public_key` 做 P-256 ECDH，得到共享秘密
**Body**
- `public_key` — 本次临时 P-256 公钥。65 字节点或 SPKI DER，标准 Base64。不要传私钥
**响应 `data`**
- `ephemeral_public_key` — 服务端临时公钥，65 字节未压缩点的 Base64
- `nonce` — AES-GCM 的 12 字节 nonce
- `ciphertext` — 密文加 16 字节 tag。解开后是同一串助记词

### 代签个人消息
**`POST /wallet/:group_id/sign/personal`** · auth: login · anchor `#post-wallet-group-id-sign-personal`

**需登录**。`:group_id` 是 `GET /wallet` 里的 `group_id`，调用方必须是这组钱包的主人。给 Thumb 登录原文做 EIP-191 `personal_sign`。
客户端先向 Thumb `POST /auth/wallet/challenge` 拿到 `message`，原文交给本接口，再把返回的 `signature` 原样提交给 Thumb `POST /auth/wallet/verify`。服务端用这一组已保管的密钥签名，不请求 Thumb，不返回助记词、种子或私钥。`message` 按 UTF-8 原文签名，换行保持原来的 `\n`。
有助记词时派生路径是 `m/44'/60'/0'/0/0`。没有助记词时用这组已经保管的 secp256k1 私钥。签出的地址必须和这组 `chain=anubis` 的地址一致（忽略大小写）。两种密钥都没有时不能代签。
签名步骤：
1. `payload = "\x19Ethereum Signed Message:\n" || UTF-8 字节长度的十进制 || UTF-8(message)`
2. `digest = keccak256(payload)`
3. secp256k1 签名，`s` 取低半区
4. `signature` 为 `0x` + `r(32) || s(32) || v(1)`，共 65 字节。`v` 是 `27` 或 `28`
**Body**
- `message` — 必填。按 UTF-8 原文签名，不要先做 hex 解码，不要改空格或换行
**响应 `data`**
- `signature` — personal_sign，65 字节。用它对 digest 做 ecrecover，结果等于该组 Anubis 地址
**错误 `error.reason`**
- `wallet.not_found`：组不存在，或不属于当前用户
- `wallet.sign_unavailable`：这组钱包没有助记词，也没有已保管的私钥

### 代签交易
**`POST /wallet/:group_id/sign/transaction`** · auth: login · anchor `#post-wallet-group-id-sign-transaction`

**需登录**。`:group_id` 同「代签个人消息」。签 Anubis（chain id `6714`）的 EIP-155 传统交易，不是 EIP-1559。用于两笔由客户端自己编码的交易：预购报价币的 ERC-20 `approve`，以及创建代币的 `createToken`。`nonce`、`gas_price`、`gas_limit`、`data` 都用请求里的值。服务端不查 nonce，不估算 gas，不请求 Anubis RPC，不广播。
Thumb 创建授权（`POST /token-creation-intents/{id}/authorization` 的 `signature`）由 Thumb 的 `creation.signer` 签发，本接口不签 `createArgs`。
待签哈希是 `keccak256(RLP([nonce, gasPrice, gasLimit, to, value, data, chainId, 0, 0]))`。`v = chainId * 2 + 35 + recoveryId`（`recoveryId` 为 0 或 1）。已签名交易是 `RLP([nonce, gasPrice, gasLimit, to, value, data, v, r, s])`。`tx_hash` 是这份 RLP 的 keccak256。客户端核对哈希后再自己 `eth_sendRawTransaction`。
**Body**
- `chain_id` — 必填。只接受 6714
- `nonce` — 必填。客户端用 eth_getTransactionCount(address, "pending") 取得
- `gas_price` — 必填。十进制 wei，不要 0x，不要小数
- `gas_limit` — 必填。十进制 gas，不要 0x
- `to` — 必填。0x + 40 位十六进制
- `value` — 必填。十进制 wei
- `data` — 必填。0x 开头、长度为偶数的十六进制。无 calldata 时为 0x
**响应 `data`**
- `raw_transaction` — 已签名的传统交易 RLP
- `tx_hash` — keccak256(raw_transaction)，0x + 32 字节
**错误 `error.reason`**
- `wallet.not_found`：组不存在，或不属于当前用户
- `wallet.sign_unavailable`：这组钱包没有助记词，也没有已保管的私钥

### 改钱包名
**`PATCH /wallet/:id`** · auth: login · anchor `#patch-wallet-id`

**需登录**。路径 `id` 可以是钱包组 `group_id`，也可以是 `GET /wallet` 或余额里某一条链的钱包行 `id`。两种都会改该组下所有链的名称。对不上返回 `wallet.not_found`。
**Body**
- `name` — 新名称，最长 64
**响应 `data`**
成功即可，载荷可空。

### 更新资料
**`PUT /user/profile`** · auth: login · anchor `#put-user-profile`

**需登录**。改昵称或头像，字段均可空。
**Body**
- `nickname` — 昵称，最长 15，可空
- `avatar` — 头像 URL，可空
**响应 `data`**
成功即可，载荷可空。

### 上传头像预签名
**`POST /assets/avatar`** · auth: login · anchor `#post-assets-avatar`

**需登录**。拿 S3 预签名后由客户端 PUT 文件，再 `PUT /user/profile` 把 `avatar` 写成 `access_url`。
**Body**
- `content_length` — 字节数
- `content_md5` — 32 位 hex MD5
- `content_type` — 图片 MIME
**响应 `data`**
HTTP 多为 `201`。
- `key` — 对象 key
- `access_url` — 最终访问 URL
- `presigned_url` — 上传地址
- `method` — 上传方法
- `signed_headers` — 上传时要带的头

### 余额
**`GET /user/balances`** · auth: login · anchor `#get-user-balances`

**需登录**。资产页和交易页持仓都读这份数据。按钱包组索引。
交易页「已买入」「已卖出」读资产上的 `total_buy`、`total_buy_usd`、`total_sell`、`total_sell_usd`，`position` 里的同名字段是同一组数。`amount` 是当前持仓，不是累计买入。已买入不扣已卖出；没有成交记录时这四个字段为 `"0"`。
**响应 `data`**
- `222` — key 为 group_id
  - `id` — 钱包 ID
  - `group_id` — 钱包组
  - `name` — 名称
  - `chain` — 链
  - `address` — 地址
  - `total` — 该链资产合计 USD
  - `hidden_count` — 已隐藏代币个数
  - `hidden_usd_amount` — 已隐藏代币 USD
  - `assets`
    - `address` — 代币地址；原生币为链配置地址
    - `symbol` — 符号
    - `name` — 名称
    - `decimals` — 精度
    - `logo_url` — Logo，可空
    - `total_supply` — 总供应
    - `last_price_usd` — 最新价
    - `price_change_24h` — 24h 涨跌 %，截断到小数点后 2 位
    - `amount` — 持仓数量
    - `usd_amount` — 持仓 USD
    - `avg_buy_cost` — 买入均价，可空
    - `unrealized_pnl` — 未实现盈亏 USD
    - `unrealized_pnl_percent` — 未实现盈亏 %
    - `total_buy` — 累计买入数量，不扣已卖出
    - `total_buy_usd` — 累计买入价值 USD
    - `total_sell` — 累计卖出数量
    - `total_sell_usd` — 累计卖出价值 USD
    - `is_hidden` — 是否隐藏
    - `risk_tags` — 风险标签，可空
    - `position` — 该代币盈亏，可空
      - `holding_amount` — 持仓数量
      - `holding_amount_usd` — 持仓 USD
      - `total_cost_basis` — 成本
      - `average_cost` — 均价
      - `realized_pnl` — 已实现盈亏
      - `total_buy` — 累计买入数量，不扣已卖出
      - `total_sell` — 累计卖出数量
      - `total_buy_usd` — 累计买入价值 USD
      - `total_sell_usd` — 累计卖出价值 USD
      - `buy_count` — 买入笔数
- … (+2 more lines, see raw HTML)

### 仓位
**`GET /user/positions`** · auth: login · anchor `#get-user-positions`

**需登录**。结构同余额（按 `group_id` 分组的钱包 + `assets`）。无仓位返回空对象。交易页持仓的已买入、已卖出读资产上的 `total_buy`、`total_sell` 和对应的 `*_usd`，和 `position` 里的同名字段一致。已买入是累计买入，不扣已卖出。
稳定币不在这份列表里。已经成交、余额大于 0 的代币会留下，不因美元价值低于 `0.01`、还没有美元价，或还没写入交易白名单而省略。没成交过、美元价值低于 `0.01` 的灰尘不返回。

### 资产曲线
**`GET /user/assets/curve/records`** · auth: login · anchor `#get-user-assets-curve-records`

**需登录**。资产走势点。时间戳为毫秒。
**Query**
- `startTime` — 开始，毫秒
- `endTime` — 结束，毫秒
- `points` — 期望点数，10~500，缺省 200
- `interval` — 聚合：minute | hour | day | week | month；可空则按跨度自动选
**响应 `data`**
对象数组。
- `time_bucket` — 桶起始
- `amount` — 该桶平均资产 USD
- `created_at` — 桶内最早
- `updated_at` — 桶内最晚，可空

### 用户开关
**`GET /biz/uc`** · auth: login · anchor `#get-biz-uc`

**需登录**。`block_trade` 为 true 时前端隐藏交易。
**响应 `data`**
- `block_trade` — 是否禁止交易

---

## 12. 邀请 {#12-invite}

Source: `docs/api-raw/invite.html` · 14 endpoints, 14 sections

### 返佣首页
**`GET /biz/rebate`** · auth: login · anchor `#get-biz-rebate`

**需登录**。新邀请返佣首页。金额是字符串。比例也是字符串，`15` 表示 15%。美元估值按各币现价相加，只用于展示。今日从上海时间 0 点起算。
注册时写入返佣档案，并按当时的绑定时限冻结截止时间。之后改时限只影响新注册用户。普通用户自带一条比例为 0 的系统邀请码，不能新建、修改或停用邀请码。成为代理商后，这条系统码计入同时启用的个数。
**响应 `data`**
- `role` — user 普通用户 | agent_root 总代 | agent_sub 总代下级
- `canManageCodes` — 代理商为 true，才能管理邀请码
- `inviteCode` — 主邀请码。普通用户是系统码
- `inviteUrl` — 生产邀请链接。invite_page_host 加邀请码
- `claimableUsd` — 可提现的美元估值
- `todayUsd` — 今日到账的美元估值
- `totalUsd` — 可提现、冻结中、已提现的合计估值
- `withdrawnUsd` — 已到账的美元估值
- `frozenUsd` — 审核中、发放中和失败未解冻的美元估值
- `rights`
  - `direct` — 基础直推 %
  - `self` — 当前实际自返 %。未绑定或已过期的普通用户为 0
  - `selfConfig` — 配置里的自返 %
  - `node` — 自己的节点额度 %。普通用户为 0
- `binding`
  - `status` — unbound 未绑定 | bound 已绑定 | expired 已过绑定时限
  - `deadline` — 绑定时限，注册时冻结
  - `showPrompt` — 未绑定时为 true。先不绑定只存在客户端本地
- `inviter` — 没有上级时为 null。有上级时见下方用户摘要
- `levelLimit` — 是否只结算最近若干级邀请人
- `maxLevels` — 限制开启时向上结算的邀请人数
- `shareSlogan` — 分享卡文案，后台返佣规则配置
- `shareLogo` — 分享卡图片地址
- `stats`
  - `bound` — 直推且仍有效的人数
  - `traders` — 直推里产生过平台手续费的人数
  - `activeCodes` — 启用中的邀请码个数
  - `maxCodes` — 同时启用的上限
  - `allocMin` — 自定义比例最小值 %
  - `allocMax` — 自己能分出去的上限 %，等于当前节点额度
有上级时 `inviter`：
- `userId` — 用户 ID
- `name` — 昵称
- `avatar` — 头像
- `address` — 展示地址

### 绑定邀请人
**`POST /biz/rebate/bindings`** · auth: login · anchor `#post-biz-rebate-bindings`

**需登录**。一个账号只能绑一次。不能绑自己、不能绑已停用的码、不能把邀请关系绕成环。绑定时的比例是邀请码比例和邀请人当时节点额度里较小的那个，之后调比不改这条绑定。已过绑定时限的普通用户会被拒绝。代理商不受时限限制，但同样不能重复绑定。
**Body**
- `code` — 邀请码，必填。字母不区分大小写
成功后响应与「返佣首页」相同。
**错误 `error.reason`**
- `rebate.bind_expired`：普通用户已过绑定时限
- `rebate.bind_repeat`：已经绑定过
- `rebate.bind_invalid`：邀请码不存在
- `rebate.code_disabled`：邀请码已停用
- `rebate.bind_self`：不能绑自己
- `rebate.bind_cycle`：邀请关系成环

### 直推用户
**`GET /biz/rebate/referrals?offset=0&limit=20&q=`** · auth: login · anchor `#get-biz-rebate-referrals-offset-0-limit-20-q`

**需登录**。只列自己的直接邀请人，不含更上层。`offset` 是页码，从 0 开始，跳过 `offset × limit` 条。`limit` 默认 20，最大 100。`q` 按昵称、用户 ID、账户地址或钱包地址搜索，可空。
**响应 `data`**
- `total` — 符合条件的总条数
- `list`
  - `userId` — 被邀请人
  - `name` — 昵称
  - `avatar` — 头像
  - `address` — 展示地址
  - `boundAt` — 绑定时间
  - `rate` — 绑定时分到的节点额度 %
  - `fee` — 这个人成交贡献的平台手续费，按各币现价折成美元
  - `reward` — 自己从这笔关系拿到的直推、节点和冲正，按各币现价折成美元

### 邀请码选项
**`GET /biz/rebate/codes/options`** · auth: login · anchor `#get-biz-rebate-codes-options`

**需登录**。创建或调整邀请码前读取。普通用户返回 HTTP 403，`error.reason` 为 `rebate.forbidden`。`options` 是保留字，不能当邀请码。
**响应 `data`**
- `presets`
  - `{ "rate": "20", "enabled": true }` — rate 为 %。超过自己的额度或低于自定义最小值时 enabled 为 false
- `allowCustom` — 是否允许自定义比例
- `min` — 自定义最小值 %
- `max` — 自己当前节点额度 %
- `decimals` — 自定义比例最多几位小数
- `codeMinLen` — 邀请码最短
- `codeMaxLen` — 邀请码最长
- `charset` — 字符集，当前为英文字母和数字
- `slotsLeft` — 还能再启用几条
- `channelMax` — 渠道名最大长度
- `remarkMax` — 备注最大长度

### 邀请码列表
**`GET /biz/rebate/codes`** · auth: login · anchor `#get-biz-rebate-codes`

**需登录**。普通用户只有系统码。代理商包含系统码和自己创建的码。
**响应 `data`**
数组，字段同「邀请码详情」，不含 `inviteUrl` 和 `users`。
- `code` — 邀请码
- `channel` — 渠道名
- `remark` — 备注
- `status` — active 启用 | disabled 停用。停用后不能再被新用户绑定
- `rate` — 分给新绑定用户的节点额度 %
- `system` — true 为注册时的系统码
- `bound` — 用这条码绑定且仍有效的人数
- `traders` — 其中产生过平台手续费的人数
- `reward` — 这条码带给自己的直推、节点和冲正合计
- `volume` — 这些用户成交的支付额
- `platform` — 这些用户成交的平台手续费

### 新建邀请码
**`POST /biz/rebate/codes`** · auth: login · anchor `#post-biz-rebate-codes`

**需登录**。仅代理商。比例不能超过自己的节点额度，也不能超过节点上限。不允许自定义时只能用预设。启用中的邀请码达到上限时拒绝。
**Body**
- `channel` — 渠道名，必填
- `code` — 邀请码，必填。字母不区分大小写，存库保留原样
- `rate` — 比例 %，必填。20 表示 20%
- `remark` — 备注，可空
**响应 `data`**
与列表中的单条相同。
**错误 `error.reason`**
- `rebate.forbidden`：普通用户
- `rebate.code_invalid`：长度、字符、渠道名或备注不合法，或使用了保留字 `options`
- `rebate.code_taken`：邀请码已被占用
- `rebate.code_limit`：启用中的邀请码已满
- `rebate.rate_invalid`：比例不在允许范围内

### 邀请码详情
**`GET /biz/rebate/codes/:code`** · auth: login · anchor `#get-biz-rebate-codes-code`

**需登录**。`:code` 不区分大小写。不是自己的码返回 `rebate.bind_invalid`。
**响应 `data`**
在列表字段之外增加：
- `inviteUrl` — 生产分享链接
- `users` — 最近 10 个直推，字段同「直推用户」的 list

### 修改邀请码
**`PATCH /biz/rebate/codes/:code`** · auth: login · anchor `#patch-biz-rebate-codes-code`

**需登录**。仅代理商，且只能改自己的码。只传要改的字段。调比只影响之后的新绑定。停用只阻止新绑定。重新启用时，启用中的个数不能超过上限。
**Body**
- `rate` — 新比例 %，可空
- `status` — active | disabled，可空
- `channel` — 渠道名，可空
- `remark` — 备注，可空
**响应 `data`**
与列表中的单条相同。
**错误 `error.reason`**
- `rebate.forbidden`：普通用户
- `rebate.bind_invalid`：邀请码不存在或不属于自己
- `rebate.code_invalid`：渠道名、备注或状态不合法
- `rebate.code_limit`：重新启用时名额已满
- `rebate.rate_invalid`：比例不在允许范围内

### 邀请码下的用户
**`GET /biz/rebate/codes/:code/users?offset=0&limit=20&q=`** · auth: login · anchor `#get-biz-rebate-codes-code-users-offset-0-limit-20-q`

**需登录**。分页和搜索同「直推用户」，范围限定在这条邀请码。
**响应 `data`**
- `total` — 总条数
- `list` — 字段同「直推用户」

### 返佣资产
**`GET /biz/rebate/assets`** · auth: login · anchor `#get-biz-rebate-assets`

**需登录**。领取页左侧用 `chains`，一条链一行。点「领取」后用该链的 `tokens` 做提现币种窗口。窗口里是这条链已开放的主链币和稳定币，各自有余额，不能把一条链的美元估值换成另一种币提走。
提现地址是用户在该链的托管钱包，不能另填。`gas` 暂不估算，固定空字符串。某个币的 `canWithdraw` 要同时满足：该币开放、有托管地址、可提现数量达到最低额且大于 0。
`feeRate` 是领取手续费，百分数。`0` 表示不扣。特殊配置按链和合约命中后替换默认，不和默认相加；主链币和包装币是同一份余额。申请时按当时的费率锁定。手续费从申请数量里扣，打到钱包的是扣完后的数量。申请数量整笔冻结，驳回时整笔解冻。
链的顺序固定为：Solana、BNB Chain、Anubis、Arbitrum、Base、Polygon、Robinhood。没有余额的链也返回。Anubis 没有主链币，`tokens` 里没有 `native: true`。
当前开放的提现币：
- `solana` — 不放 DAI
- `bsc` — DAI 合约未确认，不返回
- `anubis` — 没有主链币。USDC 未确认，不返回
- `arbitrum` — USDT、USDC、DAI 都未确认
- `base` — USDT、DAI 未确认
- `polygon` — USDT、USDC、DAI 都未确认
- `robinhood` — 只开放 USDG。USDT、USDC、DAI 未确认
合约确认后由后台加进返佣资产，接口会多一条。前端按返回渲染，不要把币种写死。已有余额、但暂时关闭提现的币仍在 `tokens` 里，`enabled` 为 false，`reason` 为 `closed`。
Anubis 的 DAI 提现地址是 `0x83fd06f0846d9d90b3016bf670efe2e0b11cde14`。零地址和这张合约是同一份余额，提交时用接口返回的 `token`。
**响应 `data`**
- `claimableUsd` — 全部链可提现的美元估值
- `todayUsd` — 今日到账的美元估值。从上海时间 0 点起算
- `totalUsd` — 可提现、冻结中、已提现的合计估值
- `withdrawnUsd` — 已到账的美元估值
- `frozenUsd` — 冻结中的美元估值
- `chains`
  - `chain` — 链。左侧一行
  - `network` — 网络名
  - `logo` — 链图标。Anubis 用 DAI 图标
  - `address` — 该链托管钱包。没有则为空
  - `claimableUsd` — 这条链可提现的美元估值。不是可提交的数量
  - `frozenUsd` — 这条链冻结中的美元估值
  - `claimedUsd` — 这条链已到账的美元估值
  - `todayUsd` — 这条链今日到账的美元估值
  - `canWithdraw` — 这条链里至少有一个币现在能提
  - `reason` — 都不能提时的原因。能提时为空。见下方 reason
  - `tokens`
    - `chain` — 链
    - `symbol` — 符号
    - `name` — 名称。弹窗副标题用
    - `token` — 代币地址。申请提现原样提交
    - `network` — 网络名
    - `logo` — 图标
    - `native` — 是否主链币。Anubis 全部为 false
    - `price` — 现价。稳定币为 1
    - `claimable` — 这个币自己的可提现数量
    - `claimableUsd` — 这个币可提现的美元估值
    - `frozen` — 冻结数量。待审核、待发放、发放中、失败都算冻结
    - `claimed` — 已到账数量
    - `min` — 最低提现数量
    - `feeRate` — 领取手续费，百分数。0 表示不扣。0.5 表示从申请数量里扣 0.5%
    - `enabled` — 后台是否开放
    - `address` — 该链托管钱包。与外层相同
    - `canWithdraw` — 当前能否提交这个币
    - `reason` — 不能提的原因。能提时为空
    - `gas` — 预估网络费。暂不估算
- `list` — chains 里的 tokens 按同样顺序摊平。字段与 tokens 的每一项相同。领取页不要拿它当左侧列表
`reason`：`closed` 未开放，`no_wallet` 这条链没有托管钱包，`zero` 可提现为 0，`below_min` 大于 0 但低于最低额。空字符串表示可以提。

### 返佣提现记录
**`GET /biz/rebate/withdrawals?offset=0&limit=20&status=`** · auth: login · anchor `#get-biz-rebate-withdrawals-offset-0-limit-20-status`

**需登录**。分页同「直推用户」。`status` 可空。状态：`pending` 待审核，`approved` 待发放，`sending` 发放中，`sent` 已到账，`failed` 发放失败仍冻结，`rejected` 已驳回并解冻。
**响应 `data`**
- `total` — 总条数
- `list`
  - `id` — 提现单 ID
  - `chain` — 链
  - `symbol` — 符号
  - `token` — 代币地址
  - `amount` — 申请数量。冻结和从可提现里扣掉的都是这个数
  - `fee` — 从申请数量里扣掉的手续费。旧记录是 0
  - `payout` — 打到钱包的数量。等于 amount - fee。旧记录等于 amount
  - `feeRate` — 申请时锁定的手续费百分数
  - `address` — 收款的托管钱包地址
  - `status` — 状态
  - `txHash` — 链上交易哈希，未发出时为空
  - `failReason` — 失败或驳回原因
  - `time` — 申请时间

### 申请返佣提现
**`POST /biz/rebate/withdrawals`** · auth: login · anchor `#post-biz-rebate-withdrawals`

**需登录**。`chain` 和 `token` 用「返佣资产」里选中的那一项，`amount` 用该币自己的 `claimable`，不要传链上的 `claimableUsd`。数量必须达到该币最低额，且不超过这个币的可提现余额。不同币不能加总后一次提走。收款地址取该链托管钱包。手续费按这个币当时的 `feeRate` 从 `amount` 里扣，钱包到账是 `payout`。后台开启审核时状态为 `pending`，关闭审核时直接为 `approved`，由业务服务发放。开启谷歌验证时，校验方式和旧的返佣提现相同。划转锁定期间不能提。
**Body**
- `chain` — 链，必填
- `token` — 代币地址，必填
- `amount` — 数量，必填，十进制字符串
- `verifyTCode` — 谷歌验证码。配置要求时必填
- `security_password` — 安全密码。配置要求时按旧提现规则填写
- `security_ticket` — 安全校验票据。配置要求时按旧提现规则填写
**响应 `data`**
- `id` — 提现单 ID
- `status` — pending 待审核 | approved 待发放
- `amount` — 申请数量
- `fee` — 扣掉的手续费数量
- `payout` — 审核通过后打到钱包的数量
- `feeRate` — 锁定的手续费百分数
**错误 `error.reason`**
- `rebate.asset_closed`：该链和币未开放
- `rebate.withdraw_min`：低于最低额。`error.metadata.min` 是最低数量
- `rebate.withdraw_fee`：扣完手续费后没有可打出的数量。`error.metadata.amount` 是申请数量，`fee` 是手续费，`payout` 是到账，`feeRate` 是百分数
- `rebate.withdraw_insufficient`：可提现余额不足
- `rebate.no_wallet`：这条链没有托管钱包
- `trade.transfer_lock`：划转被锁定。`error.metadata.lock_ttl` 是剩余时间

### 返佣流水
**`GET /biz/rebate/ledgers?offset=0&limit=20&kind=&chain=`** · auth: login · anchor `#get-biz-rebate-ledgers-offset-0-limit-20-kind-chain`

**需登录**。只返回自己收到的流水，不含平台留存。`kind` 可空：`self` 自返，`direct` 直推，`node` 节点级差，`reversal` 冲正。`chain` 可空。分页同「直推用户」。
同一笔成交里，同一个人可以同时有直推和节点两条。冲正是追加记录，不删原来的流水。成交按当时的手续费、邀请关系和配置版本记账，之后改配置或改绑不重算。
**响应 `data`**
- `total` — 总条数
- `list`
  - `id` — 流水 ID
  - `kind` — self | direct | node | reversal
  - `amount` — 数量。冲正为负
  - `rate` — 这一条使用的比例 %
  - `chain` — 链
  - `symbol` — 符号
  - `token` — 代币地址
  - `level` — 距离成交人的层数。自返为 0
  - `orderId` — 订单 ID
  - `time` — 入账时间
  - `trader`
    - `userId` — 成交人
    - `name` — 昵称
    - `avatar` — 头像
    - `address` — 展示地址

### App 配置
**`GET /app-configs`** · auth: public · anchor `#get-app-configs`

无需登录。邀请文案、开关等。
**响应 `data`**
- `withdraw_min_solana` — Solana 提现最小额
- `withdraw_min_base` — Base 提现最小额
- `withdraw_min_bsc` — BSC 提现最小额
- `withdraw_min_xone` — Xone 提现最小额
- `withdraw_min_xlayer` — Xlayer 提现最小额
- `point_invite_award` — 邀请积分分成比例，0.3 = 30%
- `usdt_trade_setting` — 快捷买入 USD 档位
- `rebate_self_bonus` — 自返，0.1 = 10%
- `rebate_direct_rate` — 基础直推，0.15 = 15%
- `rebate_platform_min` — 平台最低留存，0.3 = 30%
- `rebate_max_node_cap` — 节点上限，0.45 = 45%
- `rebate_bind_hours` — 普通用户绑定时限，小时。只影响之后注册的用户
- `rebate_level_limit` — 是否只结算最近若干级邀请人
- `rebate_max_levels` — 限制开启时向上结算的邀请人数
- `rebate_max_codes` — 同时启用的邀请码上限
- `withdraw_min_sol` — SOL 返佣最低提现
- `withdraw_min_bnb` — BNB 返佣最低提现
- `withdraw_min_eth` — Base ETH 返佣最低提现

---

## 13. 红包 {#13-redpacket}

Source: `docs/api-raw/redpacket.html` · 9 endpoints, 9 sections

### 发红包邀请码
**`GET /biz/envelop/invite-options`** · auth: login · anchor `#get-biz-envelop-invite-options`

**需登录**。打开发红包页时读取。只返回状态为有效的邀请码。系统码有效时它是默认；没有系统码时，列表里第一条有效码是默认。
**响应 `data`**
- `role` — user 普通用户 | agent_root 总代 | agent_sub 总代下级
- `canManageCodes` — 代理商为 true。为 false 时不展示邀请码，也不提供选择
- `fixedCode` — 当前默认的那一条。没有有效邀请码时为 null
  - `id` — 邀请码 ID
  - `code` — 邀请码
  - `name` — 名称，对应渠道名
  - `isDefault` — 是否默认展示
  - `status` — 这里只会是 active
- `codes` — 普通用户为空数组。代理商是本人全部有效邀请码，字段同 fixedCode
普通用户只用 `fixedCode`，页面不展示邀请码。代理商用 `codes` 展示默认码，点击后从列表里改选。`fixedCode` 为 null 且 `codes` 为空时，展示「尚未设置邀请码」和「去设置」，跳到邀请返佣页创建邀请码。这种状态下不要勾选绑定关系提交。

### 发红包 Gas 报价
**`GET /envelop-gas-quote`** · auth: public · anchor `#get-envelop-gas-quote`

不需要登录。选币或改人数后调用，结果缓存 10 秒。和「发红包」创建时实际转出的预付 Gas 是同一套算法，页面的 Gas 要用这里的数，不要自己算。
**Query**
- `chain` — 链，必填
- `num` — 领取人数，1 到 100，必填
- `coinAddress` — 红包代币地址，和「发红包」的 coinAddress 一致。主链币红包的领取按主链币转账估 gas
**响应 `data`**
- `chain` — 链
- `num` — 领取人数
- `symbol` — 主链币符号，下面金额都是这个币
- `decimals` — 主链币精度
- `claimGasBase` — 一笔领取的 Gas。EVM 是链上推荐 gas 价 × 65000（主链币转账 × 21000）。Anubis 的 gasDAI 和 DAI 按 ERC20 的 65000 估，节点不接受原生转账。Solana 至少 0.00225
- `claimGasPrepaid` — 领红包 Gas（预付）。claimGasBase × 人数 × 1.2，按最小单位向上取整。创建时实际转出的就是这个数
- `sendGas` — 发红包 Gas。本金和预付两笔创建转账按推荐 gas 价估的网络费，由链上收取，平台不收
- `total` — 页面展示的 Gas 合计 = claimGasPrepaid + sendGas
- `nativeRequired` — 除主链币本金外，钱包至少要有的主链币。按网络费上限留，比 total 大。余额低于它时创建返回 red_envelope.transfer_gas
`num` 缺失、为 0 或超过 100 时返回 HTTP 400 `general.bad_request`。gas 估价随链上变化，提交前再取一次。

### 发红包
**`POST /biz/envelop/create`** · auth: login · anchor `#post-biz-envelop-create`

**需登录**。参数走 Query（兼容现网）。默认不绑定邀请关系。
- `type` — 1 随机 2 定额
- `amount` — 总额。代币至少折合 1 USDT；没有价格时至少 1 个。积分红包缺省至少 1
- `num` — 个数，最多 100
- `title` — 文案
- `receiveType` — 0 不限 1 仅新用户
- `bind_invitation` — 是否绑定邀请关系。false 时不保存邀请码。也认 bindInvite：0 不绑定，1 绑定。两个都传时以 bind_invitation 为准
- `invite_code_id` — 绑定且发送人是代理商时必填，取「发红包邀请码」里的 id。也认 inviteCodeId。普通用户可不传，服务端写入其固定有效邀请码
- `chain` — 链
- `walletAddress` — 付款钱包
- `coinAddress` — 代币
- `tokenDecimal` — 精度。查询参数也认 coinDecimal
- `tokenSymbol` — 符号
**响应 `data`**
- `id` — 红包 ID
- `redPacketNo` — 口令
- `shareUrl` — 生产分享链接。未关联邀请时没有 inviteid，只留 envelop_id
- `inviteCode` — 本次绑定的邀请码快照。未绑定时为空字符串
- `num` — 个数
- `amount` — 总额
- `gasAmount` — 预付 Gas。单人基础 Gas × 人数 × 1.2，按主链币最小单位向上取整，和「发红包 Gas 报价」的 claimGasPrepaid 一致。积分红包为 0
- `gasSymbol` — 预付 Gas 的主链币符号。积分红包为空
创建人冻住「红包本金 + 预付 Gas」。预付 Gas 用该链主链币，公式是单人基础 Gas × 人数 × 1.2，按最小单位向上取整，不从本金里扣。创建交易本身的网络费由付款钱包另付。领取人不用付 Gas。Anubis 的 gasDAI 和 DAI 按 ERC20 转账估价（推荐 gas 价 × 65000），不按主链币的 21000。未领完且满 48 小时后，未领本金和扣除退款 Gas 后的剩余预付 Gas 分别退回。领取和退款按链上回执的实付 Gas 从预付里扣；退款交易发出前，先按基础 Gas、当前估价、已发生领取实付里的较大者预扣。实付超过预付时不再把差额退回，由平台承担。全部领完后，剩余预付 Gas 留在平台 Gas 储备，不退回。
勾选绑定后，邀请码必须属于当前创建人且状态有效。普通用户写入其固定有效邀请码，请求里的 `invite_code_id` 会被忽略。代理商写入 `invite_code_id` 对应的码。校验通过后把邀请码 ID 和邀请码文案记在红包上；之后这条邀请码被改名、停用或删除，不改变这张红包的归因。请求里如果另带 `invite_code` 文案，服务端不采用。没有有效邀请码时返回 `red_envelope.invite_code_required`。代理商传了不存在、已停用或不属于自己的 ID 时返回 `red_envelope.invite_code_invalid`。这两种都是 HTTP 400，红包不会创建，也不会转出本金。
未勾选时不写邀请码，分享链接里也不带邀请码。新用户从这张红包完成注册并创建钱包时，若红包开启了绑定，用创建时保存的邀请码建立上下级。注册带 `envelop_no`（也认 `envelop_id`），或只带创建时记下的 `inviteid` / `referral_code`，邀请码之后停用也放行。已经注册的用户再领取，不绑定、也不改写已有邀请关系。红包有效期、领取资格、到账和 Gas 不随邀请码变化。

### 发出的红包
**`GET /biz/envelop/create-logs`** · auth: login · anchor `#get-biz-envelop-create-logs`

**需登录**。
**Query**
- `offset` — 页码
- `limit` — 每页
**响应 `data`**
分页 `{ total, list }`。list 元素：
- `id` — 红包 ID
- `userUuid` — 发送者
- `redPacketNo` — 口令
- `txHash` — 链上哈希
- `status` — 0 进行中 1 已领完 2 已结束
- `coinSymbol` — 币种
- `fromAddr` — 付款地址
- `totalNum` — 总个数
- `redPacketType` — 1 随机 2 定额
- `receiveType` — 0 不限 1 仅新用户
- `totalCoin` — 总额
- `minerFee` — 预付 Gas，主链币数量。不从红包本金扣。精确值在 ext.gasPrepaid
- `title` — 文案
- `leftCoin` — 剩余金额。退款后这里返回未领本金，已领不要用总额减剩余
- `receivedCoin` — 已有领取人的金额合计。空槽位不算
- `startTime` — 开始
- `endTime` — 结束，创建后 48 小时
- `shareUrl` — 生产分享链接，可空。未关联邀请时没有 inviteid，只留 envelop_id
- `createdAt` — 创建
- `updatedAt` — 更新
- `ext`
  - `senderName` — 发送者昵称
  - `senderAvatar` — 头像
  - `senderInviteCode` — 与 inviteCode 相同。未绑定为空字符串
  - `chain` — 链
  - `fromAddress` — 付款地址
  - `hash` — 浏览器链接
  - `tokenAddress` — 代币
  - `logo` — Logo
  - `tokenDecimal` — 精度
  - `receivedNum` — 已领个数
  - `bindInvite` — 0 不绑定 1 绑定
  - `inviteCodeId` — 创建时的邀请码 ID。未绑定为 0
  - `inviteCode` — 创建时的邀请码快照。未绑定为空字符串
  - `gasPrepaid` — 创建时冻住的预付 Gas
  - `gasBase` — 创建时的单人基础 Gas。结算改按回执实付扣，这个数只作预估
  - `gasLeft` — 还没扣掉的预付 Gas
  - `gasUsed` — 已用于领取和退款的预付 Gas
  - `gasReserve` — 全部领完后留在平台 Gas 储备的数量。未领完到期时为 0
  - `gasSymbol` — 预付 Gas 的主链币
- … (+4 more lines, see raw HTML)

### 发出详情
**`GET /biz/envelop/create-detail`** · auth: login · anchor `#get-biz-envelop-create-detail`

**需登录**。
**Query**
- `id` — 红包 ID
**响应 `data`**
红包对象同「发出的红包」，并带 `redPacketRecords` 领取列表：
- `id` — 领取记录 ID
- `userUuid` — 领取用户
- `redPacketId` — 红包 ID
- `receiveAmount` — 领取金额
- `createdAt` — 领取时间
- `ext`
  - `chain` — 链
  - `coinSymbol` — 币种
  - `tokenAddress` — 代币
  - `logo` — Logo
  - `fromAddress` — 发送者地址
  - `toAddress` — 领取地址
  - `txHash` — 哈希
  - `hash` — 浏览器链接

### 领红包
**`GET /biz/envelop/receive`** · auth: login · anchor `#get-biz-envelop-receive`

**需登录**。这是写操作，不缓存。
**Query**
- `no` — 口令
**响应 `data`**
- `amount` — 领到金额
- `chain` — 链
- `coinSymbol` — 币种
- `coinToken` — 代币
- `receiveId` — 领取记录 ID
- `receiveTime` — 领取时间 Unix 秒
- `fromAddress` — 发送者地址
- `title` — 祝福语。发红包时填的 title，领取页大字用这个。没填是空字符串
已经注册的用户领取不会绑定邀请关系，也不会改写已有上下级。新用户要在注册时带 `envelop_no`，见「注册」「钱包登录 / 注册」「快速创建钱包」。

### 领到的红包
**`GET /biz/envelop/receive-logs`** · auth: login · anchor `#get-biz-envelop-receive-logs`

**需登录**。
**Query**
- `offset` — 页码
- `limit` — 每页
**响应 `data`**
分页 `{ total, list }`。list 元素：
- `amount` — 金额
- `chain` — 链
- `coinSymbol` — 币种
- `coinToken` — 代币
- `receiveId` — 领取记录 ID
- `receiveTime` — Unix 秒
- `fromAddress` — 发送者
- `logo` — Logo
- `hash` — 哈希

### 领取详情
**`GET /biz/envelop/receive-detail`** · auth: login · anchor `#get-biz-envelop-receive-detail`

**需登录**。
**Query**
- `id` — 领取记录 ID
**响应 `data`**
- `receiveDetail` — 领取记录，字段同上一节 list 元素 + ext
- `redPacketDetail` — 红包本身，字段同「发出的红包」

### 按口令查红包
**`GET /envelop-detail-by-no`** · auth: public · anchor `#get-envelop-detail-by-no`

无需登录。领之前预览。
**Query**
- `no` — 口令
**响应 `data`**
- `no` — 口令
- `sender` — 发送者昵称
- `senderAddress` — 发送者地址
- `senderAvatar` — 头像
- `title` — 祝福语。发红包时填的 title。开之前的领取页大字用这个，没填是空字符串
- `status` — 0 可领 1 已领完 2 已结束
- `redPacketType` — 红包类型。1 随机 2 定额
- `receiveType` — 0 不限 1 仅新用户。领取页角标「新用户红包」看这个
- `tokenChainLogo` — 链图标
- `tokenLogo` — 代币图标
- `tokenSymbol` — 币种

---

## 14. 消息 {#14-message}

Source: `docs/api-raw/message.html` · 11 endpoints, 11 sections

### 通知列表
**`GET /user/notifications`** · auth: login · anchor `#get-user-notifications`

**需登录**。
**Query**
- `offset` — 页码
- `limit` — 每页
- `category` — 分类，可空：trade 订单 | transfer 划转 | bridge 跨链
**响应 `data`**
- `total` — 总数
- `list`
  - `id` — ID
  - `user_id` — 用户
  - `category` — 分类
  - `title` — 标题
  - `body` — 正文
  - `payload` — 附加 JSON。trade 的 raw 为订单对象，优先费和 Gas 的展示字段见交易文档「订单列表」
  - `read_at` — 已读时间，未读为 null
  - `created_at` — 时间

### 通知详情
**`GET /user/notifications/:id`** · auth: login · anchor `#get-user-notifications-id`

**需登录**。路径 `id` 为通知 ID。
**响应 `data`**
- `id` — ID
- `user_id` — 用户
- `category` — 分类，如 trade
- `title` — 标题
- `body` — 正文
- `payload` — 附加 JSON。trade 的 raw 为订单对象，优先费和 Gas 的展示字段见交易文档「订单列表」
- `read_at` — 已读时间，未读为 null
- `created_at` — 创建

### 未读数
**`GET /user/notifications/unread-count`** · auth: login · anchor `#get-user-notifications-unread-count`

**需登录**。
**响应 `data`**
- `count` — 未读条数

### 标记已读
**`POST /user/notifications/read`** · auth: login · anchor `#post-user-notifications-read`

**需登录**。
**Body**
- `ids` — 要标已读的通知 ID；all=true 时可空
- `all` — true 时全部已读
**响应 `data`**
- `updated` — 本次标已读条数；all=false 且 ids 空时为 0

### 公告列表
**`GET /content/announcements`** · auth: public · anchor `#get-content-announcements`

无需登录。只返回 `status=published`。
**响应 `data`**
- `list`
  - `id` — ID
  - `title` — 中文标题
  - `title_en` — 英文标题
  - `summary` — 中文摘要
  - `summary_en` — 英文摘要
  - `body` — 中文正文
  - `body_en` — 英文正文
  - `cover_url` — 封面
  - `link_url` — 外链，可空
  - `status` — published 才出现
  - `popup` — 打开 App 弹窗 on | off
  - `pinned` — 置顶 on | off；列表置顶在前
  - `published_at` — 发布时间
  - `sort` — 排序，大的在前
  - `created_at` — 创建
  - `updated_at` — 更新

### 公告详情
**`GET /content/announcements/:id`** · auth: public · anchor `#get-content-announcements-id`

无需登录。路径 `id` 为公告 ID。
**响应 `data`**
对象，字段同公告列表元素。

### 活动列表
**`GET /content/activities`** · auth: public · anchor `#get-content-activities`

无需登录。只返回 `status=published`。
**响应 `data`**
- `list`
  - `id` — ID
  - `title` — 中文标题
  - `title_en` — 英文标题
  - `summary` — 中文摘要
  - `summary_en` — 英文摘要
  - `body` — 中文正文
  - `body_en` — 英文正文
  - `cover_url` — 封面
  - `link_url` — 外链，可空
  - `status` — published 才出现
  - `popup_style` — irregular 异形弹窗 | card 正常卡片
  - `display_position` — 展示位置
  - `jump_type` — page | perp | token | invite | dapp | link | none
  - `display_cycle` — permanent 永久 | scheduled 按时间窗
  - `start_at` — 开始
  - `end_at` — 结束
  - `published_at` — 发布时间
  - `sort` — 排序
  - `created_at` — 创建
  - `updated_at` — 更新

### 活动详情
**`GET /content/activities/:id`** · auth: public · anchor `#get-content-activities-id`

无需登录。路径 `id` 为活动 ID。
**响应 `data`**
对象，字段同活动列表元素。

### 文章 / 系统通知
**`GET /content/articles`** · auth: public · anchor `#get-content-articles`

无需登录。只返回 `status=ON`。
**Query**
- `category` — activity 活动；其它值走 notice_system
- `language` — cn | en | vn
- `offset` — 页码
- `limit` — 每页
**响应 `data`**
对象数组。
- `id` — ID
- `category` — 分类
- `language` — 本次选用的语言
- `status` — ON 才出现
- `image` — 封面
- `title` — 标题
- `description` — 摘要
- `content` — 正文
- `link` — 外链，可空
- `link_type` — 外链类型，可空
- `pop_type` — 弹窗类型，可空
- `sortValue` — 排序，小的在前
- `createdAt` — 创建
- `updatedAt` — 更新

### 文章详情
**`GET /content/info`** · auth: public · anchor `#get-content-info`

无需登录。管理后台文章 `z_articles`，`status=ON`。
**Query**
- `id` — 文章 ID
- `language` — cn 中文 | en 英文
**响应 `data`**
- `title` — 标题
- `content` — 正文
- `link` — 外链，可空
- `createdAt` — 创建（注意驼峰）

### 站内信（运营群发）
**`GET /content/inbox`** · auth: public · anchor `#get-content-inbox`

无需登录。未登录只返回 `audience=all`；登录后额外返回指定用户信件。只返回 `status=published` 且已到 `send_at`。后台「站内信」配置，完整字段见 管理后台。
**响应 `data`**
- `list`
  - `id` — ID
  - `title` — 标题
  - `body` — 正文
  - `audience` — all 全部用户 | users 指定用户
  - `user_ids` — 指定用户 ID，逗号分隔
  - `send_at` — 发送时间
  - `status` — published 才下发

---

## 15. 合约 {#15-perp}

Source: `docs/api-raw/perp.html` · 14 endpoints, 14 sections

### 合约下单
**`POST /trade/perp`** · auth: login · anchor `#post-trade-perp`

**需登录**。金刚区 `targetUrl=perp`。成功 HTTP 多为 `201`。`order_type` 为限价或触发单二选一。
**Body**
- `grouping` — na | normalTpsl | positionTpsl
- `orders`
  - `coin` — 交易对
  - `is_buy` — true 买 false 卖
  - `price` — 价格
  - `size` — 数量
  - `reduce_only` — 只减仓
  - `client_order_id` — 客户端单号，可空
  - `order_type`
    - `limit` — 限价：Alo | Ioc | Gtc；与 trigger 二选一
- `security_password` — 交易场景开着时与 security_ticket 二选一；场景关着不传
- `security_ticket` — trade 场景票据。见账户文档「生物识别」
触发单示例：`"order_type": { "trigger": { "triggerPx": 60000, "isMarket": true, "tpsl": "sl" } }`，`tpsl` 为 `tp` 止盈或 `sl` 止损。
**响应 `data`**
Agent 下单结果，常见：
- `resting` — 挂单，可空
- `filled` — 成交，可空
- `error` — 失败文案，可空
- `waiting_for_trigger` — 是否等触发

### 修改合约单
**`PUT /trade/perp`** · auth: login · anchor `#put-trade-perp`

**需登录**。Body 为 **数组**。
- `order_id` — 原订单 ID
- `order`
  - `coin` — 交易对
  - `is_buy` — 买/卖
  - `price` — 新价格
  - `size` — 数量
  - `reduce_only` — 只减仓
  - `order_type` — 同下单
**响应 `data`**
同「合约下单」的 Agent 状态对象。

### 取消合约单
**`DELETE /trade/perp`** · auth: login · anchor `#delete-trade-perp`

**需登录**。Body 为 **数组**。
- `coin` — 交易对
- `order_id` — 订单 ID
**响应 `data`**
Agent 取消结果数组。

### 调整杠杆
**`PUT /trade/perp/leverage`** · auth: login · anchor `#put-trade-perp-leverage`

**需登录**。
**Body**
- `coin` — 交易对
- `leverage` — 杠杆倍数，>=0
- `is_cross` — true 全仓 false 逐仓
**响应 `data`**
成功即可，载荷可空。

### 追加逐仓保证金
**`PUT /trade/perp/margin/isolated`** · auth: login · anchor `#put-trade-perp-margin-isolated`

**需登录**。
**Body**
- `coin` — 交易对
- `amount` — 追加金额
**响应 `data`**
成功即可，载荷可空。

### 仅追加逐仓保证金
**`PUT /trade/perp/margin/top-up-isolated-only`** · auth: login · anchor `#put-trade-perp-margin-top-up-isolated-only`

**需登录**。
**Body**
- `coin` — 交易对
- `leverage` — 杠杆，字符串
**响应 `data`**
成功即可，载荷可空。

### 合约划转参数
**`GET /trade/perp/transfer`** · auth: login · anchor `#get-trade-perp-transfer`

**需登录**。不缓存。划转页和「开通合约账户」弹层都先打这一条，再决定按钮文案。不划转资金，也不要 Google 验证器。
链和币种固定：Arbitrum 上的 USDC。稿面的链、币种下拉只展示，不要改成别的链或别的币，也不要为此再打询价。百分比 25 / 50 / 70 / 100 用 `spot_available` 或 `perp_available` 在客户端乘，服务端不另给一份比例。
钱包是该用户最早的一组 EVM 托管钱包（`chain=base` 那一行）。Arbitrum 上是同一个地址。合约账户也是这个地址。没有钱包时 `wallet.address` 为空，两个可用都是 `"0"`，不要发划转。
`activated` 为 false 时弹出开通层：钱包名、地址、开通条件 `deposit.min_amount`、手续费 `deposit.fee`。点「启用交易」只是进入划转页，没有单独的开通接口。第一笔划入在链上成功后，`users.perpetual` 变为 true，之后 `GET /user/bootstrap` 的 `perpetual.activated` 才是 true。
可用余额：
- `spot_available` = Arbitrum 原生 USDC + 桥接 USDC.e。优先读链上。节点失败时改读库里的余额。两边都失败时 `spot_ready` 为 false，三个现货数量是 `"0"`，这时不要把按钮当成「真的没有钱」。
- `perp_available` 是合约账户当前能划回或转出的 USDC，和发送页是同一个数。统一账户优先用 Hyperliquid `tokenToAvailableAfterMaintenance` 里的 USDC，这是维持保证金之后还能提走的数量。没有这份数时：没有现货余额用全仓 `totalRawUsd`；没有占用保证金用现货 USDC 总额；有占用时用现货总额减去全仓占用，再加上永续可提，小于 0 则为 `"0"`。现货状态没读到时才用永续 `withdrawable`。查询失败时 `perp_available_ready` 为 false。
**响应 `data`**
- `activated` — 合约账户是否已开通。第一笔划入链上成功后变为 true
- `wallet`
  - `id` — 钱包 ID。没有钱包时为 "0"
  - `name` — 钱包名称，开通弹层和划转页「从 / 到」展示
  - `address` — EVM 地址，小写。开通弹层的地址、划出和划回都是它
- `chain` — 固定 Arbitrum，下拉不要切换
- `token` — 固定 USDC，下拉不要切换
- `token_address` — Arbitrum 原生 USDC
- `bridged_token_address` — Arbitrum 桥接 USDC.e，和原生加在一起当可用
- `spot_available` — 钱包可划入合约的 USDC，原生加桥接
- `spot_native` — 其中原生 USDC
- `spot_bridged` — 其中 USDC.e。划入时不够的原生会先换成原生再进桥
- `spot_ready` — false 表示余额没读到，spot_* 的 0 不能当成真的没钱
- `perp_available` — 合约可划回钱包的 USDC
- `perp_available_ready` — false 表示合约余额没读到
- `deposit_in_progress` — true 时上一笔划入还没结束，约 3 分钟内不能再划入
- `deposit`
  - `min_amount` — 划入最少数量，含手续费。开通弹层「需最低充值」
  - `fee` — 划入总手续费。开通弹层「手续费」
  - `bridge_fee` — 其中 Hyperliquid 桥扣除
  - `service_fee` — 其中代付地址扣除，用来付 Arbitrum gas
- `withdrawal`
  - `min_amount` — 划回必须大于这笔手续费。等于 1 会被拒
  - `fee` — 划回手续费，从划出数量里扣
  - `eta` — 到账时间，划回方向展示

### 钱包划入合约
**`POST /trade/perp/deposit`** · auth: login · anchor `#post-trade-perp-deposit`

**需登录**。成功 HTTP `201`。把指定数量的 Arbitrum USDC 从当前 EVM 钱包划进 Hyperliquid 合约账户。只划 `amount` 这一笔，不会把钱包里剩下的 USDC 一起划走。
未开通也可以划。这一笔在链上成功后才会开通，开通前下单、划回都会被拒绝。
`amount` 是从钱包划出的数量，含手续费。最少 `5.2`。总手续费 `1.2`：`0.2` 给代付地址，其余进 Hyperliquid 桥，桥再扣 `1`。进合约的数量是 `amount - 1.2`。例如 `5.2` 进合约 `4`，`120` 进合约 `118.8`。
原生 USDC 不够时，会把 USDC.e 换成原生再划。可用按两种加总。换不出来时这一笔记成失败。
划转不要 Google 验证器，`two_factor` 不用传，也不受绑定、改密码、换邮箱、重置或解绑验证器之后的冷却限制。提现场景开着时带 `security_password` 或 `security_ticket`（场景 `withdraw`），场景关着时这两个都不要，见账户文档「生物识别」。
链上当场失败时这个接口直接返回错误，不再先回 201。对方收下后才是 HTTP `201`，状态 `EXECUTING`。用返回的 `id` 轮询「合约划转详情」，或看「合约划转记录」。`EXECUTING` / 「处理中」时钱包余额可能还没减完。`EXECUTED` / 「已完成」后这笔才从钱包划出，合约侧还要等桥入账。`FAILED` / 「失败」不会开通账户。
上一笔划入还在处理时返回 400，`message` 为 `deposit in progress`，大约 3 分钟。不要连点。
**Body**
- `amount` — 从钱包划出的 USDC，含 1.2 手续费，最少 5.2
- `security_password` — 提现场景开着时与 security_ticket 二选一；场景关着不传
- `security_ticket` — withdraw 场景票据。见账户文档「生物识别」
**响应 `data`**
- `id` — 划转记录 ID，用来查详情
- `direction` — 固定 deposit，钱包划入合约
- `status` — 提交时为 EXECUTING。之后以详情为准
- `status_display` — 给界面的状态文案
- `chain` — 固定 arbitrum
- `token` — 固定 USDC
- `amount` — 从钱包划出的数量，含手续费
- `fee` — 总手续费
- `bridge_fee` — Hyperliquid 桥扣除
- `service_fee` — 代付地址扣除
- `net_amount` — 进入合约账户的数量，等于 amount - fee
- `depositor` — 划出的 EVM 钱包，小写
**错误**

### 合约划回钱包
**`POST /trade/perp/withdrawal`** · auth: login · anchor `#post-trade-perp-withdrawal`

**需登录**。成功 HTTP `201`。把合约账户里的 USDC 划回 Arbitrum 钱包。必须已经开通，否则 403 `trade.perp_account_unactivated`。
`amount` 是从合约账户划出的数量，含手续费。必须大于手续费 `1`，没有另外的 2 USDC 下限。手续费由 Hyperliquid 从这笔数量里扣。钱包到账是 `amount - 1`。例如划回 `1.5`，钱包到账 `0.5`；划回 `100`，钱包到账 `99`。
Hyperliquid 当场拒绝时，这个接口直接返回错误，不再先回 201。常见是超过可提：406 `trade.insufficient_balance`，`metadata.withdrawable` 是维持保证金之后还能提的数量。对方接受后状态仍是 `EXECUTING`，大约 1～5 分钟到账。
`to` 可以不传，不传就划回当前这组钱包的 EVM 地址，也就是划转页上的 My Wallet。传了就必须是合法 EVM 地址，可以是自己的钱包，也可以是别的 EVM 地址。地址大小写不限。
到账大约 1～5 分钟。提交成功时状态是 `EXECUTING`，文案「到账中」。Hyperliquid 账本出现这笔提现后改为 `EXECUTED` / 「已完成」，并把当时的账本哈希写进 `transaction_id`。这不是 Arbitrum 到账交易的哈希。超过约 30 分钟仍没有账本记录时，状态会停在「到账中」，需要再查详情，不要当成失败。
划转不要 Google 验证器，也不受冷却限制，划回自己的钱包和划到其它地址都一样。提现场景开着时带安全密码或 `withdraw` 票据。
**Body**
- `to` — 收款 EVM 地址。空则划回当前钱包，可以填自己的地址
- `amount` — 从合约划出的数量，含 1 USDC 手续费，必须大于 1
- `security_password` — 提现场景开着时与 security_ticket 二选一；场景关着不传
- `security_ticket` — withdraw 场景票据。见账户文档「生物识别」
**响应 `data`**
- `id` — 划转记录 ID
- `direction` — 固定 withdrawal，合约划回钱包
- `status` — 提交时为到账中
- `status_display` — 给界面的状态文案
- `chain` — 到账链，固定 arbitrum
- `token` — 固定 USDC
- `address` — 收款钱包
- `counterparty` — 划出方，合约账户
- `amount` — 从合约划出的数量，含手续费
- `fee` — 手续费
- `bridge_fee` — 出金没有再拆，和 fee 相同
- `service_fee` — 出金不另收代付费
- `net_amount` — 钱包到账数量，等于 amount - fee
- `eta` — 未完成时返回。已完成或失败后详情里不再带
- `transaction_id` — 到账后才有 Hyperliquid 账本哈希
- `created_at` — 提交时间
**错误**

### 合约划转记录
**`GET /trade/perp/transfers`** · auth: login · anchor `#get-trade-perp-transfers`

**需登录**。不缓存。合约账户页的「资产记录」，以及划转页提交后的列表。只含钱包和合约账户之间的 USDC 划转，不含 `GET /trade/transfer` 的钱包互转，也不含合约下单。
默认含处理中、到账中、成功、失败。分页方式和别的列表一样：`offset` 是页码，从 0 开始，跳过 `offset × limit` 条。`limit` 默认 10，最大 100。按创建时间倒序。
`direction=deposit` 只看划入，`withdrawal` 只看划回。`status` 可传 `0` / `PENDING`、`1` / `EXECUTING`、`2` / `FAILED`、`3` / `EXECUTED`。
手续费按当前规则回填，不另存在记录上：划入总是 1.2（桥 1 + 代付 0.2），划回总是 1。`net_amount` 用这个手续费从 `amount` 里减，减完小于 0 则为 `"0"`。
**Query**
- `direction` — 可空。deposit 划入 | withdrawal 划回。空则两种都返回
- `status` — 可空。0 PENDING | 1 EXECUTING | 2 FAILED | 3 EXECUTED，也可用这四个单词
- `offset` — 页码，从 0 开始
- `limit` — 每页，默认 10，最大 100
**响应 `data`**
分页 `{ total, list }`。`list` 元素：
- `id` — 记录 ID
- `direction` — deposit 钱包划入合约 | withdrawal 合约划回钱包
- `status` — PENDING | EXECUTING | FAILED | EXECUTED
- `status_display` — 处理中 | 到账中 | 已完成 | 失败。划回的 EXECUTING 是「到账中」，划入的 EXECUTING 是「处理中」
- `chain` — 固定 arbitrum
- `token` — 固定 USDC
- `address` — 钱包地址。划入是划出钱包，划回是收款钱包
- `counterparty` — 另一侧，合约账户
- `amount` — 从划出方扣掉的数量，含手续费
- `fee` — 总手续费。划入 1.2，划回 1
- `bridge_fee` — 划入是桥的 1；划回等于 fee
- `service_fee` — 划入是代付 0.2；划回是 0
- `net_amount` — 划入是进合约的数量；划回是钱包到账数量
- `eta` — 只有未完成的划回才有。划入、已完成、失败都省略
- `transaction_id` — 划入完成后是 Arbitrum 交易哈希。划回完成后是 Hyperliquid 账本哈希。处理中为空则省略
- `created_at` — 提交时间
- `executing_at` — 开始处理时间，可空
- `executed_at` — 完成时间。划回是账本确认时间，不是钱包余额变掉的同一秒。可空
- `failed_at` — 失败时间。未失败时省略
`total` 是符合筛选的条数。没有记录时 `list` 为空数组，`total` 为 0。

### 合约划转详情
**`GET /trade/perp/transfers/:id`** · auth: login · anchor `#get-trade-perp-transfers-id`

**需登录**。不缓存。路径 `id` 是划入或划回返回的记录 ID。响应 `data` 为单条，字段同「合约划转记录」元素。
划入提交后隔一小段才会出现链上结果：先是 `EXECUTING`，链上划出成功变为 `EXECUTED` 并带上 `transaction_id`，失败变为 `FAILED`。划回在到账前一直是 `EXECUTING` / 「到账中」，并带 `eta`。建议每几秒拉一次，直到 `EXECUTED` 或 `FAILED`。
记录不存在，或不属于当前用户：404，`trade.perp_transfer_not_found`。`)

### 收藏合约交易对
**`POST /user/token-favorite/perp/:pair`** · auth: login · anchor `#post-user-token-favorite-perp-pair`

**需登录**。路径 `pair` 为合约交易对，如 `BTC`。
**响应 `data`**
成功即可，HTTP 多为 `201`。

### 取消收藏合约交易对
**`DELETE /user/token-favorite/perp/:pair`** · auth: login · anchor `#delete-user-token-favorite-perp-pair`

**需登录**。路径同收藏。
**响应 `data`**
成功即可，载荷可空。

### 仓位
**`GET /user/positions`** · auth: login · anchor `#get-user-positions`

**需登录**。结构同余额（按 `group_id` 分组的钱包 + `assets`）。无仓位返回空对象。交易页持仓的已买入、已卖出读资产上的 `total_buy`、`total_sell` 和对应的 `*_usd`，和 `position` 里的同名字段一致。已买入是累计买入，不扣已卖出。
稳定币不在这份列表里。已经成交、余额大于 0 的代币会留下，不因美元价值低于 `0.01`、还没有美元价，或还没写入交易白名单而省略。没成交过、美元价值低于 `0.01` 的灰尘不返回。

---

## 16. 交易大赛 {#16-competition}

Source: `docs/api-raw/competition.html` · 5 endpoints, 6 sections

### 接入说明
_(non-endpoint section, anchor `#section`)_

所有路径都在 `/activity` 下。列表和详情不用登录；「我的状态」「报名」「任务验证」「社交绑定」需要 `Authorization: Bearer `。不带这个头返回 HTTP 400（`general.bad_request`，`can not resolve header 'Authorization'`），token 失效和其他需登录接口一样返回 HTTP 401。
- `base_test` — 测试环境
- `base_prod` — 生产环境
约定：
- 金额都是字符串，单位见各字段注释；交易额按美元（USD）计。
- 时间是 RFC3339，UTC，例如 `2026-12-01T08:00:00Z`，展示时转本地时区。
- 只有已上线（`online`）和暂停中（`paused`）、并且已到开始时间的活动才对外；草稿、已下线、未开始的活动列表里没有，详情返回 HTTP 404。
- 交易量只算用户在 App 里下单并已成交的订单（`orders.status=2`），按订单美元额计。买入算买到的币，卖出算卖掉的币。外部钱包直接上链的交易不算。
- 榜单里别人的地址已由服务端打码（前 4 位 + `…` + 后 4 位，例如 `0x12…abcd`），前端直接展示。
- 列表、详情有 30 秒缓存，榜单有 60 秒缓存；榜单本身每 10 分钟重算一次。
- 文案只有中文和英文两份：`name` / `name_en`、`intro` / `intro_en`、`summary` / `summary_en`、`rules` / `rules_en`，任务的 `title` / `title_en`、`description` / `description_en`。简体、繁体中文用中文字段，其他语言用 `_en`；`_en` 为空时退回中文。
**错误 `error.reason`**
- `ok` — 失败
- `error`
  - `reason` — 错误码
  - `message` — 说明，给开发看，不建议直接展示

### 交易大赛列表
**`GET /activity/competitions`** · auth: public · anchor `#get-activity-competitions`

不用登录。按开始时间倒序，最多 50 条，不分页。
**Query**
- `position` — 已废弃：展示位置现在都是空，传 banner / home 会得到空列表；不要传
**响应 `data`**
- `list`
  - `id` — 大赛 ID
  - `name` — 名称（中文）
  - `name_en` — 名称（英文），可能为空
  - `background_url` — 背景图，可能为空
  - `intro` — 简介（中文）
  - `intro_en` — 简介（英文），可能为空
  - `display_position` — 已废弃，固定空字符串；入口由运营在 Banner / 活动管理里配链接
  - `scope_type` — 范围：token 指定代币 / network 指定网络（网络下全部代币）
  - `networks` — scope_type=network 时的网络列表；token 时可能为空，以 tokens 里的链为准
  - `tokens` — scope_type=token 时参赛代币；已隐藏或不在展示时间内的不返回
    - `chain` — 链
    - `address` — 代币地址，EVM 小写
    - `name` — 名称，后台保存时从代币库取，可能为空
    - `symbol` — 符号，同上
    - `logo_url` — 图标，同上
    - `sort` — 排序，小的在前
    - `visible` — 是否展示，返回的都是 true
    - `online_at` — 代币展示开始时间，null 不限
    - `offline_at` — 代币展示结束时间，null 不限
  - `prize_total` — 奖池总额
  - `prize_unit` — 奖励币种
  - `start_at` — 开始时间
  - `end_at` — 结束时间，交易统计截止
  - `settle_at` — 预计结算时间，可能为 null
  - `claim_end_at` — 领奖截止时间，可能为 null
  - `phase` — 阶段，见下方说明
  - `paused` — 是否被运营暂停
  - `participants` — 已报名人数
`phase` 取值：
- `upcoming`：未开始。当前未开始的大赛不对外，列表里不会出现
- `live`：进行中，可以报名，交易计入榜单
- `settling`：已结束、运营还没结算，榜单是截止时的实时结果，名次可能还会调整
- `settled`：已结算，榜单冻结为最终结果，等待发奖
- `finished`：已过领奖截止时间
`paused=true` 时页面显示「已暂停」，报名接口会拒绝；暂停期间的交易仍会计入。

### 交易大赛详情
**`GET /activity/competitions/:id`** · auth: public · anchor `#get-activity-competitions-id`

不用登录。字段在列表的基础上多出规则、奖励档位和门槛。
**响应 `data`**
- `id` — 大赛 ID
- `name` — 名称（中文）
- `name_en` — 名称（英文），可能为空
- `background_url` — 背景图
- `intro` — 简介（中文）
- `intro_en` — 简介（英文），可能为空
- `rules` — 规则正文（中文），纯文本，可能带换行
- `rules_en` — 规则正文（英文），可能为空
- `display_position` — 已废弃，固定空字符串
- `scope_type` — token 指定代币 / network 指定网络
- `networks` — 网络范围
- `tokens` — 参赛代币，字段同列表
- `prize_total` — 奖池总额
- `prize_unit` — 奖励币种
- `prize_tiers` — 奖励档位，按名次区间
  - `{ "from": 1, "to": 1, "amount": "300" },` — 第 1 名 300
  - `{ "from": 2, "to": 3, "amount": "150" },` — 第 2～3 名每人 150
  - `{ "from": 4, "to": 10, "amount": "57.14" }` — 第 4～10 名每人 57.14
- `thresholds` — 上榜门槛，全部「必选」门槛都满足才进榜、才有名次
  - `{ "type": "sum", "value": "100", "required": true },` — 累计交易额 ≥ 100 USD
  - `{ "type": "single", "value": "10", "required": true },` — 至少一笔 ≥ 10 USD
  - `{ "type": "count", "value": "3", "required": false },` — 交易笔数 ≥ 3；required=false 只做展示，不卡上榜
  - `{ "type": "min", "value": "50", "required": null }` — 最低交易额 ≥ 50 USD；required 缺省或 null 视为必选
- `rank_limit` — 最多发奖到第几名；超过的有名次但没奖励
- `start_at` — 开始时间
- `end_at` — 结束时间
- `settle_at` — 预计结算时间
- `claim_end_at` — 领奖截止时间
- `phase` — 阶段，同列表
- `paused` — 是否暂停
- `participants` — 已报名人数
门槛 `type`：
- `sum`：累计交易额（买入 + 卖出）≥ `value` USD
- `single`：单笔最大交易额 ≥ `value` USD
- `count`：成交笔数 ≥ `value`
- `min`：最低交易额，口径和 `sum` 一样，按累计交易额判断
排名规则：只统计已报名的用户。交易从大赛开始时间算起，晚报名的用户在开始后、报名前的交易也计入。满足门槛的按累计交易额从高到低排，交易额相同的，最后一笔成交时间早的在前。

### 交易大赛榜单
**`GET /activity/competitions/:id/leaderboard`** · auth: public · anchor `#get-activity-competitions-id-leaderboard`

不用登录。累计榜（大赛范围内所有代币合计），只返回满足门槛的前 100 名。进行中每 10 分钟重算一次；结算后返回冻结的最终榜，`final=true`。单币榜（指定代币时每个参赛币一张，指定网络时成交额前 50 个币各一张）只在管理后台看，不对外。
**响应 `data`**
- `list`
  - `rank` — 名次，从 1 开始
  - `address` — 用户交易地址（大赛内交易额最大的那个钱包），展示时请打码
  - `volume_usd` — 累计交易额 USD，展示时自行保留小数
  - `reward` — 按当前名次可得奖励，单位 prize_unit；没进奖励档位为 "0"
- `participants` — 已报名人数
- `updated_at` — 本次榜单计算时间
- `final` — true 为结算后的最终榜
- `prize_unit` — 奖励币种
- `next_update_at` — 下次更新时间，final=true 时没有这个字段
页面可以用 `next_update_at` 显示「每 10 分钟更新，下次更新 xx:xx」。

### 我的大赛状态
**`GET /activity/competitions/:id/me`** · auth: login · anchor `#get-activity-competitions-id-me`

**需登录**。决定详情页底部按钮和「我的成绩」卡片。没报名时只返回 `joined`、`phase`、`prize_unit`、`button`。
**响应 `data`**
- `joined` — 是否已报名
- `phase` — 大赛阶段，同列表
- `prize_unit` — 奖励币种
- `button` — 底部按钮状态，见下方说明
- `address` — 报名时记录的钱包地址，发奖打到这里
- `joined_at` — 报名时间
- `rank` — 当前名次；0 表示还没上榜（没交易或没满足门槛）
- `buy_usd` — 买入额 USD
- `sell_usd` — 卖出额 USD
- `volume_usd` — 累计交易额 USD = 买入 + 卖出
- `trade_count` — 成交笔数
- `qualified` — 是否满足全部必选门槛
- `updated_at` — 成绩计算时间，和榜单同一批
- `estimated_reward` — 按当前名次的预计奖励；final=true 后改为 final_reward
- `final_reward` — 结算后的最终奖励，只在结算后出现
- `payout_status` — 发奖状态，运营建了发放批次后才有，见下方说明
- `payout_tx_hash` — 发奖交易哈希，可跳区块浏览器；未发出时为空
`button` 取值：
- `not_started`：未开始（当前不会出现，未开始的大赛不对外）
- `join`：进行中、未报名，按钮「立即报名」，点击调报名接口
- `paused`：运营暂停，按钮置灰「已暂停」
- `ended`：已结束且没报名，按钮置灰「已结束」
- `joined`：进行中、已报名，按钮「已报名」或「去交易」
- `pending_draw`：已结束、等待结算，「待开奖」
- `won`：已结算、有奖励、还没发出，「已获奖，待发放」
- `rewarded`：奖励已到账，「奖励已发放」
- `lost`：已结算、没有奖励，「未获奖」
`payout_status` 取值：`pending` 待发、`submitted` 已发出待确认、`success` 已到账、`failed` 发送失败（运营会重发）、`check` 链上暂时查不到、人工核对中。

### 报名交易大赛
**`POST /activity/competitions/:id/join`** · auth: login · anchor `#post-activity-competitions-id-join`

**需登录**。不用 Body。只有进行中、未暂停时可以报名，重复报名直接返回成功。报名时按大赛的链从用户钱包里取一个地址记下来，发奖打到这个地址。
**响应 `data`**
- `joined` — 已报名
- `address` — 记录的钱包地址
报名后再调「我的大赛状态」刷新按钮。

---

## 17. 奖励活动 {#17-campaign}

Source: `docs/api-raw/campaign.html` · 8 endpoints, 9 sections

### 接入说明
_(non-endpoint section, anchor `#section`)_

所有路径都在 `/activity` 下。列表和详情不用登录；「我的状态」「报名」「任务验证」「社交绑定」需要 `Authorization: Bearer `。不带这个头返回 HTTP 400（`general.bad_request`，`can not resolve header 'Authorization'`），token 失效和其他需登录接口一样返回 HTTP 401。
- `base_test` — 测试环境
- `base_prod` — 生产环境
约定：
- 金额都是字符串，单位见各字段注释；交易额按美元（USD）计。
- 时间是 RFC3339，UTC，例如 `2026-12-01T08:00:00Z`，展示时转本地时区。
- 只有已上线（`online`）和暂停中（`paused`）、并且已到开始时间的活动才对外；草稿、已下线、未开始的活动列表里没有，详情返回 HTTP 404。
- 交易量只算用户在 App 里下单并已成交的订单（`orders.status=2`），按订单美元额计。买入算买到的币，卖出算卖掉的币。外部钱包直接上链的交易不算。
- 榜单里别人的地址已由服务端打码（前 4 位 + `…` + 后 4 位，例如 `0x12…abcd`），前端直接展示。
- 列表、详情有 30 秒缓存，榜单有 60 秒缓存；榜单本身每 10 分钟重算一次。
- 文案只有中文和英文两份：`name` / `name_en`、`intro` / `intro_en`、`summary` / `summary_en`、`rules` / `rules_en`，任务的 `title` / `title_en`、`description` / `description_en`。简体、繁体中文用中文字段，其他语言用 `_en`；`_en` 为空时退回中文。
**错误 `error.reason`**
- `ok` — 失败
- `error`
  - `reason` — 错误码
  - `message` — 说明，给开发看，不建议直接展示

### 奖励活动列表
**`GET /activity/campaigns`** · auth: public · anchor `#get-activity-campaigns`

不用登录。按开始时间倒序，最多 50 条，不分页。
**Query**
- `position` — 已废弃：展示位置现在都是空，传 banner / home 会得到空列表；不要传
**响应 `data`**
- `list`
  - `id` — 活动 ID
  - `name` — 名称（中文）
  - `name_en` — 名称（英文），可能为空
  - `cover_url` — 封面图
  - `summary` — 简介（中文）
  - `summary_en` — 简介（英文），可能为空
  - `start_at` — 开始时间
  - `end_at` — 结束时间
  - `display_position` — 已废弃，固定空字符串；入口由运营在 Banner / 活动管理里配链接
  - `phase` — upcoming 未开始（不会出现）/ live 进行中 / ended 已结束
  - `paused` — 是否被运营暂停
  - `verify_enabled` — 是否有社媒任务
  - `trade_enabled` — 是否有交易任务
  - `prize_total` — 奖池金额，"0" 表示没配，页面不显示
  - `prize_unit` — 奖池单位

### 奖励活动详情
**`GET /activity/campaigns/:id`** · auth: public · anchor `#get-activity-campaigns-id`

不用登录。社媒任务和交易任务的配置；用户的完成情况看「我的活动状态」。
**响应 `data`**
- `id` — 活动 ID
- `name` — 名称（中文）
- `name_en` — 名称（英文），可能为空
- `cover_url` — 封面图
- `summary` — 简介（中文）
- `summary_en` — 简介（英文），可能为空
- `rules` — 规则正文（中文），纯文本
- `rules_en` — 规则正文（英文），可能为空
- `start_at` — 开始时间
- `end_at` — 结束时间
- `display_position` — 已废弃，固定空字符串
- `phase` — 阶段
- `paused` — 是否暂停
- `verify_enabled` — 是否有社媒任务
- `trade_enabled` — 是否有交易任务
- `prize_total` — 奖池金额，"0" 表示没配，页面不显示
- `prize_unit` — 奖池单位
- `participants` — 已参与人数（有 30 秒缓存）
- `tasks` — 社媒任务，verify_enabled=false 时没有这个字段
  - `id` — 任务 ID，验证时用
  - `kind` — 任务类型，见下方说明
  - `title` — 标题（中文）
  - `title_en` — 标题（英文），可能为空
  - `description` — 副标题（中文）
  - `description_en` — 副标题（英文），可能为空
  - `link_url` — 去完成时打开的链接
  - `image_url` — 图标或配图，可能为空
  - `sort` — 排序，小的在前
- `trade` — 交易任务，trade_enabled=false 时没有这个字段
  - `networks` — 计入的网络；空数组表示不限网络
  - `token_mode` — all 网络内全部代币 / specific 只算 tokens 里的代币
  - `tokens` — token_mode=specific 时的代币
    - `chain` — 链
    - `address` — 代币地址
    - `symbol` — 符号
    - `name` — 名称，后台保存时从代币库取，可能为空
    - `logo_url` — 图标，同上
  - `threshold_type` — sum 累计交易额 ≥ threshold / single 单笔交易额 ≥ threshold
  - `threshold` — 门槛金额
  - `unit` — 门槛单位，固定 USD
`kind` 取值：
- `tg`：加入 Telegram 群组或频道。要先绑定 `telegram`
- `x`：关注 X 账号。要先绑定 `x`
- `x_repost`：转发 X 帖子。要先绑定 `x`
- `debox`：加入 DeBox 群。要先绑定 `debox`
- `tiktok`：关注 TikTok。不需要绑定
交互：点「去完成」用系统浏览器或对应 App 打开 `link_url`，用户回到 App 后点「验证」调任务验证接口。

### 我的活动状态
**`GET /activity/campaigns/:id/me`** · auth: login · anchor `#get-activity-campaigns-id-me`

**需登录**。返回每个任务的完成情况、交易任务进度、绑定情况和按钮状态。
**响应 `data`**
- `joined` — 是否已参与。验证任意一个任务也会自动参与
- `phase` — 活动阶段
- `button` — 按钮状态，见下方说明
- `completed` — 已参与且完成全部任务（社媒任务全部通过 + 交易任务达标）
- `bindings` — 已绑定的社交账号，key 是平台；没绑定的平台不出现
  - `telegram`
    - `platform` — 平台
    - `account_id` — 平台账号 ID
    - `username` — 用户名，不带 @
    - `verified` — 预留，目前都是 false
- `tasks` — 社媒任务进度，verify_enabled=false 时没有
  - `id` — 任务 ID
  - `kind` — 任务类型
  - `title` — 标题（中文）
  - `title_en` — 标题（英文），可能为空
  - `status` — todo 未做 / pending 待验证 / passed 已通过 / failed 未通过
  - `reason` — 旧记录里 pending、failed 的原因；现在验证都直接通过，一般为空
- `trade` — 交易任务进度，trade_enabled=false 时没有
  - `buy_usd` — 活动期内、范围内的买入额 USD
  - `sell_usd` — 卖出额 USD
  - `total_usd` — 累计交易额 USD
  - `max_usd` — 单笔最大交易额 USD
  - `trade_count` — 成交笔数
  - `completed` — 是否达到门槛（按 threshold_type 判断）
- `address` — 参与时记录的钱包地址，发奖打到这里；未参与时没有
- `joined_at` — 参与时间；未参与时没有
- `draw_status` — 开奖结果：空 未开奖 / won 中奖 / lost 未中奖；未参与时没有
- `reward` — 奖励数量，运营建了发放批次后才有
- `payout_status` — 发奖状态，取值同大赛
- `payout_tx_hash` — 发奖交易哈希
交易任务从活动开始时间算起，统计到现在或活动结束；不需要先参与。
`button` 取值：
- `join`：进行中、未参与，「立即参与」
- `paused`：运营暂停，置灰「已暂停」
- `ended`：已结束（未参与，或参与了但没完成任务），置灰「已结束」
- `in_progress`：已参与、任务没做完，「进行中」
- `pending_draw`：任务全部完成、等待开奖，「待开奖」
- `won`：中奖、奖励还没到账，「已中奖，待发放」
- `rewarded`：奖励已到账，「奖励已发放」
- `lost`：未中奖

### 参与奖励活动
**`POST /activity/campaigns/:id/join`** · auth: login · anchor `#post-activity-campaigns-id-join`

**需登录**。不用 Body。进行中、未暂停才能参与，重复参与直接返回成功。只有交易任务的活动用它报名；有社媒任务时直接验证任务也会自动参与。
**响应 `data`**
- `joined` — 已参与
- `address` — 记录的钱包地址

### 验证任务
**`POST /activity/campaigns/:id/tasks/:task/verify`** · auth: login · anchor `#post-activity-campaigns-id-tasks-task-verify`

**需登录**。不用 Body。`:task` 是任务 ID。用户还没参与时会自动参与。
规则：
- `tg` / `x` / `x_repost` / `debox` 要先绑定对应平台，没绑定返回 HTTP 400，`error.message` 为 `bind telegram first` 这类，前端引导去绑定
- 都不真查是否完成：`tg`、`x`、`x_repost`、`debox` 绑定后点验证即通过；`tiktok` 不需要绑定，点验证即通过。开奖前运营按绑定账号人工核对
- 已通过的任务再验证仍返回 `passed`；`pending`、`failed` 的可以重复验证
**响应 `data`**
- `task_id` — 任务 ID
- `status` — passed 已通过 / pending 待验证 / failed 未通过
- `reason` — 旧记录里 pending、failed 的原因；现在验证都直接通过，一般为空
验证后调「我的活动状态」刷新整页。

### 我的社交账号
**`GET /activity/social`** · auth: login · anchor `#get-activity-social`

**需登录**。只返回已绑定的平台，顺序固定为 telegram、x、debox、tiktok。
**响应 `data`**
- `list`
  - `platform` — 平台：telegram / x / debox / tiktok
  - `account_id` — 平台账号 ID
  - `username` — 用户名，不带 @
  - `verified` — 预留，目前都是 false

### 绑定社交账号
**`POST /activity/social/:platform`** · auth: login · anchor `#post-activity-social-platform`

**需登录**。`:platform` 为 `telegram`、`x`、`debox`、`tiktok`。同一平台再绑一次就是换绑，换绑后 `verified` 重置为 false。同一个社交号（账号 ID 或用户名）只能被一个账户绑定，已被别人绑定返回 HTTP 400 `account already bound by another user`。
**Body**
- `account_id` — 平台账号 ID，最长 64
- `username` — 用户名，最长 64，开头的 @ 会去掉。account_id 和 username 至少填一个
**响应 `data`**
- `platform` — 平台
- `account_id` — 账号 ID
- `username` — 用户名，已去掉 @
- `verified` — 预留，目前都是 false

### 解绑社交账号
**`DELETE /activity/social/:platform`** · auth: login · anchor `#delete-activity-social-platform`

**需登录**。`:platform` 同绑定。没绑定也返回成功。解绑不影响已经通过的任务。
**响应 `data`**
- `platform` — 平台
- `unbound` — 已解绑

---

## 18. 三方邀请 {#18-open-invite}

Source: `docs/api-raw/open-invite.html` · 9 endpoints, 14 sections

### 环境与约定
_(non-endpoint section, anchor `#section`)_

测试环境已经开通下面这一套 App ID 和秘钥，直接用于联调。生产 HTTP 是 `https://api.ququ.bid`。生产 AK、SK 按三方在生产后台单独生成，见第 11 节。不要把测试这套拿去打生产，也不要把生产秘钥写进本文。
- `http_test` — 测试 HTTP，后面直接拼 /open/invite/...
- `http_prod` — 生产 HTTP，后面直接拼 /open/invite/...
- `app_id_test` — 测试 App ID，即测试 AK，请求头 X-App-Id
- `app_secret_test` — 测试秘钥，即测试 SK。只放在三方服务端，用来计算 X-Signature
- `app_id_prod` — 生产 App ID，即 AK。每个三方一条，不共用
- `app_secret_prod` — 生产秘钥，即 SK。只放在对方服务端
有请求体的接口使用 `Content-Type: application/json`。这组接口不要求 App 的 `X-Source` 和 `X-Device-ID`。成功和失败都是下面这层外壳，HTTP 状态码和 `ok` 一起看。
- `ok` — 业务是否成功
- `data` — 成功载荷。下面各接口的响应都指这一层
- `error` — 失败时为 { "reason": "open.xxx", "message": "..." }
- 金额和比例用字符串。邀请码 `rate` 是小数，`"0.1"` 表示 10%，这组接口新建的码目前都是 `"0"`。
- 时间 `expires_at`、`created_at` 是 UTC，RFC3339。签名用的 `X-Timestamp` 是 Unix **秒**。
- EVM 地址在验签和落库时按小写比较。Solana 地址区分大小写。
- 支持的 `chain`：`solana`、`ethereum`、`bsc`、`base`、`anubis`、`arbitrum`、`robinhood`、`polygon`。
- 查用户、查邀请码、注册都先匹配登录钱包 `users.address`，没有再匹配托管钱包。托管钱包只要能签过，就回到原来的用户 ID，不另开账号。两种都没有时，创建邀请码、`POST /open/invite/identity` 或 `POST /open/invite/identity/import` 才会开户。

### 鉴权
_(non-endpoint section, anchor `#section`)_

每个请求带四个头：
- `X-App-Id` — 管理后台生成的 App ID
- `X-Timestamp` — Unix 秒。与服务器相差超过 5 分钟拒绝
- `X-Nonce` — 8 到 64 字符，5 分钟内不可重复
- `X-Signature` — hex(HMAC_SHA256(app_secret, canonical))，可带 0x
待签名字符串 `canonical` 是 6 行，用 `\n` 连接，不能多空格：
- `METHOD`
- `PATH`
- `RAW_QUERY`
- `TIMESTAMP`
- `NONCE`
- `SHA256_HEX(BODY)`
- `METHOD` 大写，例如 `GET`、`POST`。
- `PATH` 是路径，以 `/open/invite` 开头，不含域名、查询串。
- `RAW_QUERY` 是 `?` 后面的原始查询串。没有查询串时这一行是空行，换行仍然要留。
- `TIMESTAMP`、`NONCE` 与请求头逐字相同。
- `BODY` 是原始请求体字节。GET 没有请求体时，SHA256 固定为 `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`。POST 必须对真正发出去的 JSON 字节做哈希，改一个空格就要重签。
示例。秘钥 `test-secret`，请求 `POST /open/invite/code`，无查询串，时间戳 `1710000000`，nonce `nonce-12345678`，请求体为 `{"chain":"bsc","address":"0xabc"}`。canonical 为：
- `POST`
- `/open/invite/code`
- `1710000000`
- `nonce-12345678`
- `4c866aef710a329af4def5cbef6f2dc071d54ad93d977d6b03e59e12ecceaa4b`
`X-Signature` 为 `b55c8f965d91aa15e51593251c84d84639308a797091b579d180d165c7c2d6c1`。这是算法示例，秘钥 `test-secret` 不能用来调接口。联调使用第 1 节的 `app_id_test` 和 `app_secret_test`。生产 AK、SK 按第 11 节单独发放。
验签通过之后才记 nonce。同一 App 每分钟最多 120 次，超出返回 `open.rate_limit`。

### 接入顺序
_(non-endpoint section, anchor `#section`)_

1. 测试环境把第 1 节的 `app_id_test` 和 `app_secret_test` 配到三方服务端。秘钥不要放进网页或 App。生产用第 11 节给这个三方单独生成的 AK、SK，不要写死测试这套。
2. `GET /open/invite/user` 用 `user_id` 或钱包地址查用户。响应里有身份、全部邀请码、登录钱包和托管钱包。
3. `GET /open/invite/code` 按邀请码、用户或地址查码的状态。
4. 要发新码时，让用户钱包对一段原文做个人消息签名。这不是链上交易，不花 Gas。原文由上游自己准备，本接口不签发。
5. `POST /open/invite/code` 把原文 `message` 和钱包 `signature` 原样提交。签名必须由 `address` 签出，否则不创建。验签通过后，地址如果已是登录钱包或托管钱包，就使用原来的用户；两种都没有才开户。没有主邀请码就生成主码；已经有主码且没传自定义码，则原样返回主码；传了新的自定义码就再加一条比例为 0 的码。
6. 代币创建成功后，`POST /open/invite/token` 把代币地址和邀请码绑在一起。一个代币只能绑一个邀请码。`GET /open/invite/token` 按代币、用户或邀请码查这张表。
7. `GET /open/invite/records` 按用户查邀请记录。内容与 DEX 直推列表相同：被邀请人、绑定时间、节点额度、贡献的平台手续费、邀请人拿到的返佣。领取奖励暂不提供，页面可以先放按钮，到账接口以后再接。
提交的原文必须和用户签的那一段逐字相同，不能改空格或换行。

### 查用户
**`GET /open/invite/user`** · auth: — · anchor `#get-open-invite-user`

`user_id` 和 `address` 至少传一个。传了 `user_id` 就按用户查，不再看地址。只传地址时，先匹配登录钱包，没有再匹配托管钱包。EVM 不区分大小写。`chain` 可空；空着时 EVM 地址按 `0x` 判断，其余按原样匹配。`inviter_user_id` 是这个用户在 AC 邀请关系里的上级。返佣档案里有邀请人时用那一个，否则用用户表上的上级。两边都没有就是空字符串。
**Query**
- `user_id` — 用户 ID，可空。和 address 至少传一个。传了就优先使用
- `chain` — 链，可空。只在按地址查时使用
- `address` — 钱包地址，可空。登录钱包或托管钱包都可以
**响应 `data`**
- `user_id` — 用户 ID，字符串
- `address` — 按地址查时是命中的地址。按 user_id 查时是登录钱包，没有则为空字符串
- `chain` — 按地址查时是请求里的链。按 user_id 查时是登录钱包的链；还没记过时 EVM 为 evm，Solana 为 solana
- `nickname` — 昵称，可能为空
- `status` — ACTIVE 正常 | LOCKED 锁定 | BANNED 封禁
- `invite_code` — 主邀请码。还没有时为空字符串
- `inviter_user_id` — 上级用户 ID。AC 邀请关系里的邀请人。没有上级时为空字符串
- `role` — 身份：user 普通用户 | agent_root 总代 | agent_sub 总代下级
- `quota` — 当前节点额度，百分数字符串。45 表示 45%
- `wallet_type` — 按地址查时：login 命中登录钱包 | custodial 命中托管钱包。按 user_id 查时为空字符串
- `invite_codes` — 全部邀请码。没有时是空数组
  - `code` — 邀请码，大小写按创建时保留
  - `status` — active 可绑定 | disabled 不能再绑新人
  - `system` — true 是注册或本接口生成的主码
  - `channel` — 渠道名
  - `remark` — 备注
  - `rate` — 码比例，小数。0.1 = 10%。普通用户的默认码继承绑定时的比例，不是节点额度
  - `invite_url` — 邀请页。没配域名时为空字符串
  - `created_at` — 创建时间。补出来的主码可能为空字符串
- `wallets` — 登录钱包和托管钱包都返回。没有时是空数组
  - `type` — login 登录钱包 | custodial 托管钱包
  - `chain` — 链
  - `address` — 地址
  - `name` — 登录钱包是产品名，托管钱包是钱包组名称。可空
  - `group_id` — 托管钱包的组 ID。登录钱包为空字符串
  - `type` — 托管钱包
  - `chain` — 这条托管钱包所在的链
  - `address` — 托管地址
  - `name` — 托管钱包名
  - `group_id` — 钱包组 ID
未注册返回 HTTP 404，`error.reason` 为 `open.user_not_found`。

### 按用户修改身份
**`POST /open/invite/role`** · auth: — · anchor `#post-open-invite-role`

给三方改某个 AC 用户的身份。鉴权仍是第 2 节的 HMAC，不需要用户再签名。应用的 `platform` 必须是 `thumb`。只按 `user_id` 操作。
`role` 只接受三个字符串：`user`、`agent_root`、`agent_sub`。`user` 是撤销代理商资格：身份改回普通用户，并停用这个用户名下启用中的非主邀请码。已经绑上的用户不改。`agent_root` 是总代，不能已有 AC 上级。`agent_sub` 是总代下级，必须已有上级，上级本身是代理商。设成总代或总代下级时 `quota` 必填，百分数字符串，`"45"` 表示 45%。额度不能为负，不能超过节点上限。总代下级还不能超过上级额度，也不能超过绑定时邀请码分给它的比例。设成 `agent_root` 只改这个人自己：之后才绑上来的直推自动成为 `agent_sub`，之前就邀请的人仍是 `user`，要当代理商得单独设置。
成功响应与「查用户」相同，`role` 和 `quota` 是改完之后的值。
**Body**
- `platform` — 平台，可空。空按 thumb。应用本身的平台也必须是 thumb
- `user_id` — 用户 ID，必填
- `role` — user 普通用户 | agent_root 总代 | agent_sub 总代下级
- `quota` — 节点额度，百分数字符串。role 为 user 时忽略
- `remark` — 原因，可空，最长 255。记在额度流水上

### 按用户管理邀请码
**`POST /open/invite/admin/code`** · auth: — · anchor `#post-open-invite-admin-code`

对应后台「邀请码管理」的新增。启用和停用是 `POST /open/invite/admin/code/status`。鉴权仍是 HMAC，不需要用户签名，也不要求这个用户已经是代理商。应用的 `platform` 必须是 `thumb`。邀请码比例 `rate` 是百分数字符串，`"20"` 表示 20%。启用中的个数不能超过当前规则的上限。比例不能为负，不能超过节点上限。这个用户已经有节点额度时，比例也不能超过该额度。
停用只阻止新绑定。启用一个已停用的码时，同样受启用数量上限约束。
**新增**
- `platform` — 平台，可空。空按 thumb
- `user_id` — 码的所有人，必填
- `code` — 邀请码，必填。字母和数字，长度默认 6 到 16，不能使用 options
- `channel` — 渠道，可空
- `rate` — 节点分配比例，百分数字符串，必填。20 表示 20%
- `remark` — 备注，可空
**启用或停用**
`POST /open/invite/admin/code/status`
- `platform` — 平台，可空。空按 thumb
- `user_id` — 码的所有人，必填。码不属于这个用户时返回 open.code_not_found
- `code` — 邀请码，必填。字母不区分大小写
- `status` — active 启用 | disabled 停用
**响应 `data`**
两个接口都返回这一条邀请码。
- `code` — 邀请码，大小写按创建时保留
- `status` — active 可绑定 | disabled 不能再绑新人
- `system` — true 是主码
- `channel` — 渠道名
- `remark` — 备注
- `rate` — 比例小数。0.2 = 20%。请求里的 20 存在这里是 0.2
- `invite_url` — 邀请页。没配域名时为空字符串
- `created_at` — 创建时间，UTC

### 查询邀请码
**`GET /open/invite/code`** · auth: — · anchor `#get-open-invite-code`

`code`、`user_id`、`address` 三者至少传一个。同时传时优先 `code`，其次 `user_id`，再其次 `address`。按码查询时 `codes` 只留这一条；按用户或地址查询时返回该用户全部邀请码。主码如果还没写入邀请码表，仍会补在 `codes` 里，`system` 为 true。
**Query**
- `code` — 邀请码，可空。字母不区分大小写
- `user_id` — 用户 ID，可空
- `chain` — 和 address 一起用，可空
- `address` — 钱包地址，可空
**响应 `data`**
- `user_id` — 邀请码所属用户
- `invite_code` — 该用户的主邀请码
- `codes`
  - `code` — 邀请码，大小写按创建时保留
  - `status` — active 可绑定，disabled 不能再绑新人
  - `system` — true 是注册或本接口生成的主码
  - `channel` — 渠道名
  - `remark` — 备注
  - `rate` — 码比例，小数。0.1 = 10%。普通用户的默认码继承绑定时的比例，不是节点额度
  - `invite_url` — 邀请页。没配域名时为空字符串
  - `created_at` — 创建时间。补出来的主码可能为空字符串
码不存在返回 `open.code_not_found`。地址未注册返回 `open.user_not_found`。

### 创建邀请码
**`POST /open/invite/code`** · auth: — · anchor `#post-open-invite-code`

上游把用户签过的原文和签名一并提交。服务端用 `address` 验这笔个人消息签名，对不上就不创建，避免只凭地址随便发码。地址还没有账号时，验签通过会开户。没有单独的申请原文接口。验签通过后：
- 不传 `code`，用户还没有主邀请码：生成 6 位主码，写入用户和邀请码表，`created` 为 true。
- 不传 `code`，用户已有主邀请码：不新建，返回主码，`created` 为 false。
- 传 `code`，且就是该用户已有的码：不新建，`created` 为 false。
- 传 `code`，用户还没有主码：把这个码设成主码。
- 传 `code`，用户已有主码且这个码是新的：再加一条非主码，比例为 0，渠道默认「开放平台」。启用中的码达到上限时返回 `open.code_limit`。
- 码已被别人占用：`open.code_taken`。
自定义码只能是字母和数字，长度默认 6 到 16，和后台返佣规则里的最短、最长一致。不能使用 `options`。
**Body**
- `chain` — 链，必填
- `address` — 钱包地址，必填。验签用这个地址
- `message` — 用户签过的原文，必填，最长 2048，必须逐字相同
- `signature` — 该地址对 message 的签名。EVM 为 personal_sign，0x 加 65 字节 hex；Solana 为 signMessage 的 base58
- `code` — 自定义邀请码，可空。空则使用或生成主码
- `channel` — 渠道，可空。只在新增非主码时使用，默认「开放平台」
- `remark` — 备注，可空
**响应 `data`**
- `created` — 这次是否新写入。已有码重复提交为 false
- `user_id` — 用户 ID
- `code` — 邀请码
- `status` — active / disabled
- `system` — 是否主码
- `channel` — 主码渠道为「默认」
- `remark` — 备注
- `rate` — 比例小数
- `invite_url` — 测试邀请页。生产为 https://api.ququ.bid/h5/register?inviteid= 加邀请码。没配域名时为空字符串
EVM 用 `personal_sign`，也就是 EIP-191。前缀是 `\x19Ethereum Signed Message:\n` 加上原文的 **UTF-8 字节长度**（不是字符个数），再接原文，对这段做 Keccak-256。签名最后一字节 `v` 写成 0/1 或 27/28 都可以。恢复出的地址必须和请求里的 `address` 相同，大小写不限。Solana 对这段 UTF-8 原文签名，`address` 是签出该签名的公钥。两种都不是链上交易。原文内容由上游决定，建议把钱包地址写进原文，让用户知道在给哪个地址授权。
- `Address`
- `Action`
- `Domain`
- `Nonce`
- `Expires`

### 绑定代币邀请码
**`POST /open/invite/token`** · auth: — · anchor `#post-open-invite-token`

三方创建代币成功后调用。一个链上的代币地址只绑定一个邀请码。邀请码必须符合返佣规则：字母和数字，长度默认 6 到 16，不能使用 `options`，并且必须是已经存在、启用中的邀请码。`core_address`、`token_address`、`user_address` 都必须是 EVM 地址。`tx_hash` 是 `0x` 加 64 位 hex。
`user_address` 能在本系统查到用户时，写入 `user_id` 和 `nickname`。查不到也保存这条记录，这两个字段为空字符串。
同一 `chain_id` + `token_address` 再次提交同一个邀请码，返回已有记录，`created` 为 false。换成另一个邀请码返回 `open.token_bound`。
**Body**
- `chain_id` — 链 ID，必填。6714 是 Anubis
- `core_address` — 发币平台 Core 合约，必填，EVM 地址
- `token_address` — 创建成功的代币合约，必填，EVM 地址
- `user_address` — 创建者钱包，必填，EVM 地址
- `tx_hash` — 创建交易哈希，必填
- `invite_code` — 绑定的邀请码，必填
**响应 `data`**
- `created` — 这次是否新写入
- `record`
  - `id` — 记录 ID
  - `chain_id` — 链 ID
  - `chain` — 能识别时的链名。识别不了为空字符串
  - `core_address` — Core 合约，小写
  - `token_address` — 代币合约，小写
  - `user_address` — 创建者钱包，小写
  - `user_id` — 创建者用户 ID。查不到为空字符串
  - `nickname` — 创建者昵称。查不到为空字符串
  - `tx_hash` — 创建交易哈希，小写
  - `invite_code` — 绑定的邀请码
  - `created_at` — 写入时间，UTC

### 查询代币邀请码
**`GET /open/invite/token`** · auth: — · anchor `#get-open-invite-token`

按代币、用户或邀请码查询绑定记录。`token_address`、`user_id`、`user_address`、`invite_code` 至少填一个，可以同时填，条件是并且。`offset` 是页码，从 0 开始，跳过 `offset × limit` 条。`limit` 默认 20，最大 100。按记录 ID 从新到旧。
**Query**
- `token_address` — 代币合约，可空。有值时必须是 EVM 地址
- `user_id` — 创建者用户 ID，可空
- `user_address` — 创建者钱包，可空。有值时必须是 EVM 地址
- `invite_code` — 邀请码，可空，不区分大小写
- `offset` — 页码，从 0 开始
- `limit` — 每页条数，默认 20，最大 100
**响应 `data`**
- `total` — 符合条件的条数
- `list`
  - `id` — 记录 ID
  - `chain_id` — 链 ID
  - `chain` — 链名，识别不了为空字符串
  - `core_address` — Core 合约
  - `token_address` — 代币合约
  - `user_address` — 创建者钱包
  - `user_id` — 创建者用户 ID
  - `nickname` — 创建者昵称
  - `tx_hash` — 创建交易哈希
  - `invite_code` — 绑定的邀请码
  - `created_at` — 写入时间

### 邀请记录
**`GET /open/invite/records`** · auth: — · anchor `#get-open-invite-records`

只列这个用户的直接邀请，不含更上层。`user_id` 和 `address` 至少传一个。传了 `user_id` 就按用户查，不再看地址。只传地址时，匹配规则与「查用户」相同。`code` 可空，用来只看某一条邀请码。`q` 可空，按被邀请人的昵称、用户 ID、账户地址或钱包地址搜索。
`offset` 是页码，从 0 开始，跳过 `offset × limit` 条。`limit` 默认 20，最大 100。按绑定时间从新到旧。
金额是字符串，按各币现价折成美元，只用于展示。价格缺失的那一笔记 0。`rate` 是百分数，`"20"` 表示 20%，取被邀请人当前的节点额度。停用的绑定不出现在列表里。
领取奖励还不在这组接口里。
**Query**
- `user_id` — 邀请人用户 ID，可空。和 address 至少传一个
- `chain` — 和 address 一起用，可空
- `address` — 邀请人钱包地址，可空
- `code` — 邀请码，可空。字母不区分大小写
- `q` — 搜索被邀请人，可空
- `offset` — 页码，从 0 开始
- `limit` — 每页条数，默认 20，最大 100
**响应 `data`**
- `user_id` — 邀请人用户 ID
- `total` — 符合条件的条数
- `list`
  - `user_id` — 被邀请人
  - `nickname` — 昵称
  - `avatar` — 头像
  - `address` — 展示地址。登录钱包为空时用托管钱包
  - `invite_code` — 这次绑定使用的邀请码
  - `bound_at` — 绑定时间，UTC
  - `rate` — 被邀请人当前节点额度，百分数。20 表示 20%
  - `fee` — 这个人成交贡献的平台手续费，美元
  - `reward` — 邀请人从这笔关系拿到的直推、节点和冲正，美元
没有邀请记录时 `total` 为 0，`list` 为空数组。用户不存在返回 `open.user_not_found`。

### 补录历史身份
**`POST /open/invite/identity/import`** · auth: — · anchor `#post-open-invite-identity-import`

给三方把已经存在的历史钱包补进 AC。请求仍要第 2 节的 App ID 和 HMAC，请求体不要 `message`、`signature`，服务端不校验用户钱包签名。只给补历史数据。新用户开户仍走 `POST /open/invite/identity`，那条必须带钱包签名。
应用的 `platform` 必须是 `thumb`。地址先认登录钱包，再认托管钱包。已经是某个账号的登录钱包或托管钱包时，回到原来的用户 ID，`created` 为 false，不另开账号。两种都没有才注册，并生成主邀请码。已经有账号但还没有邀请码时，只补主邀请码。用户不是启用状态返回 `open.user_unavailable`。
历史数据里原来就有上下级。没有上级的人先补，不传 `inviter_user_id`，记下响应里的 `user_id`。下级再补时，`inviter_user_id` 填这位上级的用户 ID。上级必须已经在 AC 开户，否则返回 `open.user_not_found`。同一上级再提交算成功。换成另一个人返回 `open.already_bound`。不能填自己的用户 ID。写入的是 Thumb 邀请关系，不改 `pid`，也不开始 72 小时绑定期。上级是总代时，这个人写成下级代理，额度按上级当前主邀请码的比例。上级是总代下级或普通用户时，身份仍是普通用户。`POST /open/invite/identity` 也可以带同一个字段，那条仍要钱包签名。同一 App 每分钟仍是 120 次。
**Body**
- `platform` — 平台，可空。空按 thumb。应用本身的平台也必须是 thumb
- `chain` — 链，必填。solana、ethereum、bsc、base、anubis、arbitrum、robinhood、polygon
- `address` — 钱包地址，必填。登录钱包或托管钱包都可以。不校验该地址的签名
- `inviter_user_id` — 上级用户 ID，可空。先补录的人返回的 user_id。没有上级就不要传
**响应 `data`**
- `created` — 这次是否新开户。地址已经有账号时为 false
- `user_id` — 用户 ID
- `address` — 请求里的地址。EVM 按小写返回
- `chain` — 请求里的链
- `nickname` — 昵称。新开户是系统生成的
- `status` — ACTIVE 正常 | LOCKED 锁定 | BANNED 封禁
- `invite_code` — 主邀请码。没有时这次会生成
- `role` — user 普通用户 | agent_root 总代 | agent_sub 总代下级
- `can_manage_code` — 只有总代和总代下级为 true
- `quota` — 当前节点额度，百分数字符串。45 表示 45%
- `bound` — 带了上级，或原来已经绑过，为 true。没有上级时为 false
- `inviter_user_id` — 上级用户 ID。没有上级时为空字符串
- `bound_code` — 绑定时用的上级主邀请码。没有上级时为空字符串
- `bound_at` — 绑定时间，UTC RFC3339。没有上级时为空字符串
- `wallet_type` — login 命中登录钱包 | custodial 命中托管钱包。新开户是 login
- `invite_codes` — 全部邀请码。没有时是空数组
  - `code` — 邀请码，大小写按创建时保留
  - `status` — active 可绑定 | disabled 不能再绑新人
  - `system` — true 是主码
  - `channel` — 渠道名
  - `remark` — 备注
  - `rate` — 码比例，小数。0.1 = 10%。普通用户的默认码继承绑定时的比例，不是节点额度
  - `invite_url` — 邀请页。没配域名时为空字符串
  - `created_at` — 创建时间。补出来的主码可能为空字符串
- `wallets` — 登录钱包和托管钱包。没有时是空数组
  - `type` — login 登录钱包 | custodial 托管钱包
  - `chain` — 链
  - `address` — 地址
  - `name` — 登录钱包是产品名，托管钱包是钱包组名称。可空
  - `group_id` — 托管钱包的组 ID。登录钱包为空字符串

### 错误与限流
_(non-endpoint section, anchor `#section`)_

`error.reason` 用来分支，`message` 只供排查。
- `open.unauthorized`：缺头、时间戳超出 5 分钟、App ID 不存在、应用已停用、签名不对、nonce 重放。HTTP 401。
- `open.rate_limit`：该应用这一分钟超过 120 次。HTTP 429。
- `open.bad_request`：缺字段、链不支持、地址格式不对，或身份不合法。已有上级不能设成总代；总代下级必须已有上级，且上级本身是代理商。HTTP 400。
- `open.user_not_found`：地址或用户不存在。HTTP 404。
- `open.user_unavailable`：用户不是 ACTIVE，不能建码，也不能改身份或邀请码。HTTP 403。
- `open.signature_invalid`：钱包签名和地址、原文对不上，不创建邀请码。HTTP 400。
- `open.code_invalid`：自定义码长度、字符，或渠道、备注超长。HTTP 400。
- `open.code_taken`：邀请码属于别人。HTTP 409。
- `open.code_not_found`：按码查询没有这条。HTTP 404。
- `open.code_limit`：该用户启用中的邀请码已达上限。HTTP 409。
- `open.token_bound`：这个代币已经绑了另一个邀请码。HTTP 409。
- `open.forbidden`：普通用户不能再建非主码，应用平台不是 `thumb`，或这个用户还没有返佣档案。HTTP 403。
- `open.rate_invalid`：邀请码比例或身份额度不合法。不能为负，不能超过节点上限；总代下级还不能超过上级额度和绑定时分到的比例。已有额度的用户，新邀请码比例也不能超过自己的额度。HTTP 400。

### 发放三方 AK / SK
_(non-endpoint section, anchor `#post-v2-fx-pages-open-apps`)_

三方的 AK 是 App ID，放在请求头 `X-App-Id`。SK 是秘钥，只放在对方服务端，用来计算 `X-Signature`。每个三方单独一条。测试凭证打不了生产，生产凭证打不了测试。
测试后台：`http://test-alb-225776467.ap-northeast-1.elb.amazonaws.com:8889/`。生产后台与生产库同一套，地址随生产入口。菜单都是「邀请体系 / 三方应用」。第 1 节那套测试凭证的名称是「三方邀请」。
页面上新增，只填名称和备注。也可以调管理接口，需管理员 `x-token`。
`POST /v2/fx/pages/open-apps`
- `name` — 应用名称，必填，最长 64 个字
- `remark` — 备注，可空，最长 255 个字
成功时 `msg` 形如 `已创建。App ID：app_0123456789abcdef。秘钥：`。AK 是 `app_` 加 16 位 hex，SK 是 32 字节随机数的 64 位 hex。列表 `GET /v2/fx/pages/open-apps` 也能看到这两列。把 AK、SK 交给对方服务端，不要放进网页或 App。
停用、启用、重置走 `POST /v2/fx/pages/open-apps/action`。
- `action` — disable 停用 | enable 启用 | rotate 重置秘钥
- `id` — 列表里的行 ID
停用、启用立即影响 `/open/invite`。重置后 `msg` 带新秘钥，旧 SK 不能再签名，已发出的未过期请求也会失败。这里发的是三方调用本系统的凭证，不是用户钱包，也不是登录密码。

---

## 19. 实时推送 {#19-ws}

Source: `docs/api-raw/ws.html` · 0 endpoints, 5 sections

### 连接
_(non-endpoint section, anchor `#section`)_

- `prod` — 生产，路径带尾斜杠
- `test` — 测试，明文 ws，路径带 /
支持匿名。详情/扫链行情 **不要求登录**。鉴权任选其一：
- `header_authorization` — Header 鉴权
- `header_x_source` — Header：web | ios | android
- `query_auth` — 或 Query ?auth=
- `query_source` — 或 Query ?source=
心跳用标准 WebSocket Ping/Pong（服务端约 10s 发 ping，60s 无数据断开）。客户端发送队列满时新消息丢弃，不断连。断线后订阅全部清空，重连必须重新 `subscribe`。

### 消息外壳
_(non-endpoint section, anchor `#section`)_

所有上下行都是同一结构。
- `id` — UUID v7；客户端发出的 id 用于匹配 ack
- `type` — subscribe | unsubscribe | batch | event | ack | error
- `topic` — 频道名；batch 可空
- `timestamp` — RFC3339
- `payload` — 业务体；subscribe 可省略
**订阅**
- `id` — 本次请求 id
- `type` — 订阅
- `topic` — 频道，取自 topics.price_info
- `timestamp` — 客户端时间
**取消订阅**
- `id` — 本次请求 id
- `type` — 取消订阅
- `topic` — 频道，取自 topics.price_info
- `timestamp` — 客户端时间
**批量**
- `id` — 批次 id
- `type` — 批量
- `timestamp` — 客户端时间
- `payload`
  - `id` — 子消息 id
  - `type` — 订阅
  - `topic` — 成交频道
  - `id` — 子消息 id
  - `type` — 订阅
  - `topic` — K 线频道
  - `id` — 子消息 id
  - `type` — 取消
  - `topic` — 扫链更新频道
**服务端 ACK**
- `id` — 对应客户端原 id
- `type` — 确认
- `topic` — 原 topic，与订阅的 topics.price_info 相同
- `timestamp` — 服务端时间
**推送**
- `id` — 服务端生成
- `type` — 事件
- `topic` — 频道
- `timestamp` — 推送时间
- `payload` — 见各频道

### 代币详情页 Topic
_(non-endpoint section, anchor `#topic`)_

频道名由 `GET /token/:chain/:address` 的 `topics` 返回，客户端原样 `subscribe`，不要自己拼接。离开详情时退订。
BNB、SOL 与普通代币同一规则：订返回的 `topics.price_info`。服务端在 quote 为原生币时，会把同一条最新价发到包装地址和纯原生地址（WBNB / `0x000…0`，WSOL / SOL 系统地址），所以详情接口用哪个地址，`price_info` 就会对应哪条。
- `price_info` — topics.price_info，80ms 合并；BNB/SOL 同样走这条
- `price_change_{pool}` — 兼容：池维度价格，同一 payload，接口不返回
- `transaction` — topics.transaction，最新成交流
- `kline` — topics.kline[interval]，K 线增量
- `native_price` — topics.native_price，全链广播
`kline` 的第三段是 **代币地址**（不是池地址）。`topics.kline` 的键：`1s` / `30s` / `1m` / `5m` / `15m` / `30m` / `1h` / `4h` / `1d`。
**3.1 `topics.price_info` / `price_change_{pool}`**
同一 payload。详情页订 `topics.price_info`。`price_change_{pool}` 仅兼容旧客户端。
- `id` — 消息 id
- `type` — 事件
- `topic` — 或 price_change_0xpool...
- `timestamp` — 推送时间
- `payload`
  - `chain` — 链
  - `address` — 代币地址
  - `pool_address` — 价格来源池
  - `price` — USD 价
  - `timestamp` — 报价时间
**3.2 `transaction_{token}`**
- `id` — 消息 id
- `type` — 事件
- `topic` — 频道
- `timestamp` — 推送时间
- `payload`
  - `id` — 交易哈希
  - `explorer_url` — 这笔交易在区块浏览器上的地址
  - `type` — Buy | Sell | Swap
  - `protocol` — DEX 协议
  - `pool_address` — 池子
  - `trader_address` — 交易者
  - `trader_base_token_balance` — 成交后 Base 持仓
  - `trader_quote_token_balance` — 成交后 Quote 持仓
  - `base_token_address` — Base 代币
  - `quote_token_address` — Quote 代币
  - `base_token_amount` — Base 数量
  - `quote_token_amount` — Quote 数量
  - `base_token_reserves` — 成交后 Base 储备
  - `quote_token_reserves` — 成交后 Quote 储备
  - `usd_amount` — 成交额 USD
  - `base_token_usd_price` — Base USD 价
  - `quote_token_usd_price` — Quote USD 价
  - `dex_source` — DEX 来源
  - `has_native_token` — 是否含原生币
  - `timestamp` — 区块时间
Quote 为原生币时，会向 `native_price` 派生一条，并同时写入该币的 `price_{chain}_{address}`（包装地址和纯原生地址各一条，每链约 3 条/秒）。
**3.3 `kline_{interval}_{token}`**
- `id` — 消息 id
- `type` — 事件
- `topic` — 频道
- `timestamp` — 推送时间
- `payload`
  - `token_address` — 代币地址
  - `datetime` — 该根 K 线开盘 Unix 秒
  - `interval` — 周期
  - `open` — 开
  - `high` — 高
  - `low` — 低
  - `close` — 收
  - `vol` — 成交额 USD
  - `base_token_vol` — Base 成交量
  - `quote_token_vol` — Quote 成交量
同一根 K 线会被多次推送（盘中刷新 high/low/close/vol），客户端按 `datetime + interval` 覆盖。
**3.4 `topics.native_price`**
广播。需要原生币计价时订 `topics.native_price`（固定为 `native_price`）。某个 BNB / SOL 的价格条不要订这条，订该币详情返回的 `topics.price_info`。
- `id` — 消息 id
- `type` — 事件
- `topic` — 频道
- `timestamp` — 推送时间
- `payload`
  - `chain` — 链
  - `price` — 原生币 USD 价
  - `pool_address` — 来源池
  - `timestamp` — 报价时间

### 扫链 Topic
_(non-endpoint section, anchor `#topic`)_

`protocol` 必须与 `GET /global.json` 的 `meme_protocols[].protocol` 完全一致（含点号，如 `pump.fun`、`four.meme`）。
- `pair_create_{protocol}` — 新币创建，按协议
- `pair_update_{protocol}` — 进度/市值更新，按协议（兼容）
- `meme_board_{chain}_{protocol}` — 推荐：按链+协议，同一 payload
`pair_update` 与 `meme_board_*` 双发，约 30ms 按代币合并。列表页建议订 `meme_board_{chain}_{protocol}`，减少跨链串扰。
**4.1 `pair_create_{protocol}`**
仅推送「刚创建」的币：区块创建时间距现在超过约 **3 分钟** 会被丢掉，避免积压把旧币插到「新币」顶部。
- `id` — 消息 id
- `type` — 事件
- `topic` — 频道
- `timestamp` — 推送时间
- `payload`
  - `protocol` — 发射协议
  - `base_token_symbol` — 新币符号
  - `base_token_name` — 新币名称
  - `base_token_decimals` — 新币精度
  - `base_token_address` — 新币地址
  - `base_token_reserves` — Base 储备
  - `base_token_total_supply` — 总供应
  - `base_token_logo_url` — Logo，可能空
  - `quote_token_address` — Quote（多为 WSOL/WBNB）
  - `quote_token_symbol` — Quote 符号
  - `quote_token_name` — Quote 名称
  - `quote_token_decimals` — Quote 精度
  - `quote_token_reserves` — Quote 储备
  - `deployer_address` — 创建者
  - `created_timestamp` — 创建时间 Unix 秒
  - `created_at` — 创建时间 RFC3339
插入列表时 `bonding_curve` 视为 `0`，统计视为 0，等 update 补齐。链可由 `protocol` 映射，或等 `meme_board_*` 的 `chain` 字段。
**4.2 `pair_update_{protocol}` / `meme_board_{chain}_{protocol}`**
- `id` — 消息 id
- `type` — 事件
- `topic` — 或 pair_update_pump.fun
- `timestamp` — 推送时间
- `payload`
  - `chain` — 链；旧 pair_update 也可能带
  - `protocol` — 发射协议
  - `address` — 代币地址
  - `tx_count` — 成交笔数
  - `volume` — 累计成交量（币）
  - `volume_usd` — 累计成交额 USD
  - `holders` — 持有人数
  - `market_cap` — 市值 USD
  - `bonding_curve` — 内盘进度 0~100
客户端按 `address` 更新已有行：进度、持仓人数、市值、成交笔数/额。进度跨过 50 / 100 时应在三个 Tab 间搬迁条目。

### 页面订阅示例
_(non-endpoint section, anchor `#section`)_

**代币详情**
频道取自 `GET /token/:chain/:address` 的 `topics`。
- `price` — 价格条，含 BNB / SOL
- `kline` — 切周期时退订旧键、订新键
- `trades` — 最新成交
- `native` — 可选，原生币计价广播
**扫链**
频道取自 `GET /global.json` 里该协议的 `topics`。
- `create` — 新币插入
- `board` — 进度更新（推荐）
- `legacy` — 与 meme_board 同 payload
登录/登出若会重建 WS，必须重新订阅，否则扫链只剩 HTTP 首屏、不再滚动更新。
