# Token Detail 复核（vs Flutter `token_detail_page.dart`）

复核时间：2026-12-09 · 截图：`docs/screenshots/token-detail-h5.png`

## 已对齐 / 可用
- 路由 `/token/:chain/:address`，隐藏 TabBar；首页/搜索/扫链跳转正常
- 顶栏：返回 · logo+链角标 · 符号 · 短地址复制 · 收藏(需登录) · 分享
- 价格头 + 5m/1h/4h/24h 窗口涨跌（API 无 6h）
- 买卖压力条 + 成交额/笔数
- K 线：`lightweight-charts` 蜡烛+成交量，周期切换，约 10s 刷新最新根
- Tab：成交 / 持有人 / 池子（懒加载 + 列表分页）
- 底栏买入/卖出占位（交易开发中）

## API 注意点
- K 线参数：`token_address` + `chain_name` + `end_time`（非 chain/address）
- 成交列表需 `method=token`
- 收藏接口需登录

## 相对 Flutter 缺口（P1）
1. 缺「信息 / 安全检测 / 我的持仓」Tab 与标签胶囊
2. 无 WS 实时推送（现为轮询）
3. 无指标 / 全屏 / 市值切换 / 左滑加载历史 K
4. 成交/持有人缺筛选与聪明钱 sheet
5. 底栏快买 sheet 未接交易 API
6. 原生 SOL 等特殊地址偶发加载慢（需再压测）

## 结论
详情页 **P0 闭环可用**（看盘 + 成交/持仓人/池子）；交易与安全信息下一轮补。
