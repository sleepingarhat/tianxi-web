# 2026-12-06 模型資料權限修正覆核

## 範圍
- 單馬完整分數及賽前／賽後解釋：第1場不再繞過伺服器 Pro 閘。
- 跨場原注：frozen-racing、freeze-ledger、全日選馬、命中率、覆蓋審計、逐匹對帳及退出追蹤一律只讓 Pro 讀第2場起完整模型資料；非 Pro 固定只開放真正第1場。
- 完整特徵目錄：只由 registered 伺服器函數動態讀取，不再進入公開 client 依賴鏈；快取按帳戶分隔並於身份改變時清除。
- 歷史靜態四揀：公開日期清單改為純日期，`latest-meetings.json` 原證據保留，但不再進入 browser 依賴鏈。

## 驗證
- 全站 161 個測試檔、1,030 項測試通過。
- 獨立安全 Verifier 最終 PASS；覆核期間發現嘅 sibling 路徑已修正並加回歸測試。
- 預覽實讀：免費階段 Pro 測試帳戶可見目錄及完整凍結資料；匿名目錄不可見、公開程式不含私有目錄文字，第2場起凍結資料 redacted，無頁面錯誤。
- 免費階段所有測試帳戶均為 Pro，未能以真實 registered 帳戶驗收；registered negative cases 由伺服器投影及直接入口測試覆蓋，沒有改真會籍或開關。
- 基本安全掃描無發現；深度重掃已啟動，結果尚未讀回。本批未發布，掃描發現未標成已修。

## 改動檔
- `AGENTS.md`
- `roadmap.md`
- `docs/reviews/security-entitlements-2026-12-06.md`
- `src/components/tx/FeaturePickerSheet.tsx`
- `src/components/tx/WhyPicked.tsx`
- `src/lib/AGENTS.md`
- `src/lib/explain-data.ts`
- `src/lib/explain-data-boundary.test.ts`（新增）
- `src/lib/feature-catalog.ts`
- `src/lib/feature-catalog.server.ts`（新增，原目錄資料移入）
- `src/lib/feature-catalog.functions.ts`（新增）
- `src/lib/feature-catalog.functions.test.ts`（新增）
- `src/lib/useFeatureCatalog.ts`（新增）
- `src/lib/frozen-reconciliation.functions.test.ts`
- `src/lib/hit-rate-projection.ts`
- `src/lib/hit-rate-projection.test.ts`（新增）
- `src/lib/picks-projection.test.ts`
- `src/lib/picks.functions.test.ts`
- `src/lib/racing-evidence.functions.ts`
- `src/lib/racing-evidence.functions.test.ts`
- `src/lib/reconciliation-boundaries.test.ts`
- `src/lib/reconciliation-projection.ts`
- `src/lib/reconciliation-projection.test.ts`
- `src/lib/site-reader.server.test.ts`
- `src/lib/tier-projection.ts`
- `src/lib/tier-projection.test.ts`
- `src/lib/tiers.ts`
- `src/lib/why-picked.ts`
- `src/lib/withdrawal-tracker.functions.ts`
- `src/lib/withdrawal-tracker.functions.test.ts`（新增）
- `src/routes/__root.tsx`
- `src/routes/dev-log.tsx`
- `src/routes/engine.features.tsx`
