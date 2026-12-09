# Search 页复核（vs Flutter `home_search_page.dart`）

复核时间：2026-12-09 · 截图：`docs/screenshots/search-h5.png`

## 已对齐
- 顶栏：返回 + 圆角搜索框 + 取消；暗色主题与首页一致
- 防抖搜索 `GET /search`，结果行含 logo/链角标/符号/市值/价/涨跌幅色块
- 热搜 chips（`GET /search/hot`）；未登录不硬拉历史
- 路由 `/search` 隐藏 TabBar；结果跳转 `/token/:chain/:address`
- 首页搜索条已接到 `/search`

## 相对 Flutter 的缺口（非阻断，P1）
1. 空闲态「热搜」Flutter 是榜单列表（可加载更多），H5 现为 chip
2. 缺结果区 / 默认区多 Tab（代币 · 合约 · …）
3. 搜索历史折叠「更多」（默认 4 / 最多 10）与本地持久化策略未完全对齐
4. 无链筛选 UI（API 已支持 `chain`）
5. 合约地址高亮 / 快速交易 sheet 未做
6. Token 详情仍是占位，详情 Agent 进行中

## 结论
Search **功能闭环可用**，视觉与首页一致；完整 Flutter 搜索体验留待下一轮增强。
