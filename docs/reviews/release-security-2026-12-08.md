# 2026-12-08 安全修正發布範圍

基準：上次正式發布後同步紀錄 `5eb71a8c`；本輪安全修正 `063126af`、`9f0f6e00`、`26288d1c`，另含平台自動更新檔案。

- 已獲擁有人發布批准；獨立覆核PASS，上一輪168檔1,060項測試通過。
- 本次基本安全檢查無發現；新深度掃描結果待讀回，唔宣稱16項全清。
- 0053已套用，本輪不再套用任何migration；不改密鑰、開關、原凍結、戰績或預測。
- 自動產生的認證儲存及型別列入清單，未手動修改。

## 完整改動清單
A＝新增，M＝修改，D＝刪除；以下包含本次發布文件／日誌更新。

```text
M	AGENTS.md
M	docs/blueprint/tianxi-racing-blueprint-2026-10-13.md
A	docs/patches/security-membership-boundaries-2026-12-07.sql
A	docs/reviews/security-entitlements-2026-12-06.md
A	docs/reviews/security-warnings-2026-12-07.md
A	drizzle/migrations/0053_security_membership_boundaries.sql
A	drizzle/migrations/meta/0053_snapshot.json
M	drizzle/migrations/meta/_journal.json
M	roadmap.md
M	src/components/tx/FeaturePickerSheet.tsx
M	src/components/tx/WhyPicked.tsx
M	src/integrations/supabase/previewAuthStorage.ts
M	src/integrations/supabase/types.ts
M	src/lib/AGENTS.md
A	src/lib/bounded-read.server.ts
A	src/lib/bounded-read.test.ts
M	src/lib/crypto-pass.functions.ts
A	src/lib/engine-health-monitor.server.ts
A	src/lib/engine-health-monitor.test.ts
A	src/lib/engine-health-readonly.test.ts
A	src/lib/explain-data-boundary.test.ts
M	src/lib/explain-data.ts
A	src/lib/feature-catalog.functions.test.ts
A	src/lib/feature-catalog.functions.ts
A	src/lib/feature-catalog.server.ts
M	src/lib/feature-catalog.ts
M	src/lib/frozen-reconciliation.functions.test.ts
A	src/lib/hit-rate-projection.test.ts
M	src/lib/hit-rate-projection.ts
M	src/lib/hit-rate.functions.ts
A	src/lib/horse-research-projection.test.ts
A	src/lib/horse-research-projection.ts
A	src/lib/horse-research.functions.ts
M	src/lib/horse-starts.functions.ts
M	src/lib/lab-h2h.functions.test.ts
M	src/lib/lab-h2h.functions.ts
A	src/lib/lookup-boundaries.test.ts
A	src/lib/lookup-boundary.server.ts
A	src/lib/lookup-input.ts
M	src/lib/notification-admin.functions.ts
M	src/lib/picks-projection.test.ts
M	src/lib/picks.functions.test.ts
A	src/lib/pro-channel-access.server.ts
A	src/lib/pro-channel-access.test.ts
A	src/lib/public-race-projection.ts
M	src/lib/race-public.functions.ts
M	src/lib/racing-evidence.functions.test.ts
M	src/lib/racing-evidence.functions.ts
M	src/lib/reconciliation-boundaries.test.ts
M	src/lib/reconciliation-projection.test.ts
M	src/lib/reconciliation-projection.ts
A	src/lib/security-membership-boundaries.test.ts
M	src/lib/site-reader.server.test.ts
M	src/lib/tier-projection.test.ts
M	src/lib/tier-projection.ts
M	src/lib/tiers.ts
A	src/lib/useFeatureCatalog.ts
A	src/lib/watch-feed-reader.server.ts
M	src/lib/watchlist.functions.ts
M	src/lib/why-picked.ts
A	src/lib/withdrawal-tracker.functions.test.ts
M	src/lib/withdrawal-tracker.functions.ts
M	src/routes/__root.tsx
M	src/routes/api/public/engine-health.ts
M	src/routes/api/public/jobs/telegram-pro-sweep.ts
M	src/routes/dev-log.tsx
M	src/routes/engine.features.tsx
M	src/routes/horse.tsx
A	docs/reviews/release-security-2026-12-08.md
```

## 發布與掃描狀態
發布工具已安排 https://tianxi.racing，後續本回合文件更新亦納入；安排不等同部署完成。本次24項權限回歸測試通過，預覽build OK；深度重掃已啟動，等待完成通知，唔以舊掃描零發現當新版結果。部署讀回及前端倉同步另驗。

前端倉同步 `9b53ff4`（69檔）完成，預檢遠端獨有刪除0；正式日誌HTTP 200，首次讀回尚未含本輪發布條目，不能宣稱新版部署完成。本紀錄及roadmap最後狀態另隨同一發布請求及鏡像同步。
