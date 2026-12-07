# 16項安全提醒核查及修正

## 範圍與狀態
沿用深度掃描 `9f0f6e00` 的16項warning逐項核對，唔以標記取代修復。基本掃描無發現，獨立來源覆核PASS；全站168個測試檔、1,060項測試通過。0053已正式套用，網站程式未發布。深度重掃未讀回，不宣稱零提醒。

## 逐項對帳
| 掃描ID尾碼 | 發現 | 處理／客觀證據 |
|---|---|---|
| 23a8c39c24c7e2b9 | 公開馬匹出賽次數fan-out | 原始batch≤60、ID≤64；先核實horses身份，4匹一批、5秒期限，30分鐘內部快取及single-flight；未知ID不轉發。 |
| 33dbe11447569e39 | 直接愛駒paused繞配額 | 0053移除PUBLIC/anon/authenticated表級及所有配額欄位UPDATE，只保留六項通知旗標；真實owner直接paused改動403，正常追蹤及設定刷新保存。 |
| 501c936705e678da | Pass撤銷後頻道延遲 | admin先核role及資料庫owner，撤銷成功後即時重核全部有效資格；仍有其他Pro來源不移除，失敗明示待巡查重試。 |
| 5aa645acea334f8b | 會員自選愛駒動態查詢 | 保留每次owner讀回，包括暖快取；新增馬匹核實官方存在，owner＋排序ID＋日期窗快取、single-flight與有界miss；stored fallback只讀本人。 |
| 7b858ab0ee89e582 | 公開健康讀取寫監控 | success／HTTP error／network error均無本地寫入；健康歷史移至已有每小時managed-auth巡查，3項只讀及2項排程測試。 |
| 7b91f937b618d65e | 對話回覆發送其他會員 | 合法通知功能，唔係任意收件人代理：trigger固定root/parent/admin、排除自己、去重、每人30帖／小時及body500／snippet80；收件人可關dialogue/email，Telegram/push需自開。保留功能。 |
| 81e215bebe7ea97a_9ca4d76a | 一般會員直接策略版本 | 0053 restrictive current-Pro＋parent-owner規則，真registered直接INSERT403，保留舊資料。 |
| 81e215bebe7ea97a_c3a5da27 | 一般會員直接策略 | 0053 restrictive current-Pro＋owner規則，真registered直接INSERT403；單元SQL覆蓋Pro本人／他人讀寫。 |
| 918c221e77243c90 | 訪客取得performance | guest伺服器投影performance={}；registered／Pro原樣，測試固定欄位不外洩，訪客J062檔案讀回。 |
| 98d4ef9d21885791 | 任意日期對帳 | 真calendar校驗＋固定官方race_meetings日期目錄（有界且不完整即失敗）；未知日期唔讀hit-rate；內部快取後按當次tier投影，private,no-store。 |
| 9d85ae8c8a987dd6 | 任意場次查詢 | 嚴格ID及日期；先官方日期＋meeting.races核實，再讀該場；回應核ID，公開race/horse欄位白名單；malformed唔轉讀next。 |
| ba944b037b9f97d1 | 非admin原始通知工作 | 新member_watch_freshness只回3個日期，raw job RLS保持admin；真會員讀回3鍵、raw jobs=[]，匿名RPC無EXECUTE。 |
| bced78db57f1ff0d | 公開舊天氣憑證 | 獨立核查舊憑證不同現行，正式weather-sync-github／weather-archive／race-results-dispatch使用舊值全部401；不重顯、不改歷史migration或輪換現行secret。 |
| c1ad5cca23b1e5c8 | Pro任意比較對象 | Pro授權仍在快取前；固定horses/jockeys/trainers身份查詢＋bound parameters；距離／地況用既有選項清單，方向性key快取有界，9項既有H2H測試過。 |
| cd4ed16ad467e458 | 最新Elo公開 | 已定最新已結算Elo公開規則；歷史日期仍伺服器驗權，不因掃描改公開範圍。 |
| d6711856565c0cf2 | 訂閱失效後頻道 | 每小時巡查重核單一會籍來源，取消開閘前略過漏洞（payment_failed可能在閘未開已無Pro）；移除失敗不推進checked時間，保留重試。 |

## 實讀與不變事項
- 隔離會員登入已確認；J062追蹤→1／30→刷新→通知旗標修改→刷新讀回→取消追蹤完成，直接配額修改403。
- 同一測試會員加入test-only past_due資料令真正server tier=registered，策略及版本直接写入403，H2H頁被閘；之後刪測試訂閱及追蹤，冇真實收款或真會員變動。
- 不改原凍結、副本、賽果、戰績、預測公式、首200名優惠、收費閘、Crypto開關或密鑰。
- cache限制係isolate-local防濫用，唔係跨Worker全域rate-limit保證。Telegram普通成員到期靠排程撤權，bot不可強制移除頻道creator/admin；未用真到期付費會員實測移除，不冒稱即時撤權或真人驗收。
- 新掃描需針對保存後版本；發布須另獲批准，之後按規則同步前端倉。