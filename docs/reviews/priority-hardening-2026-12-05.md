# 優先安全收尾與實際驗收（2026-12-05）

## 本輪結果；發布已獲批准
15:09 HKT更新：用戶批准發布已覆核網站版本，發布前全套149檔973項重跑通過，新快速安全檢查無發現。下列較早「未發布／待批准」記錄由本段取代；角色SQL未套用、Cloudflare公開設定及後端配對修正不包含於本次發布。下一步先核查通知心跳及手機效能，另核對搜尋公開設定並收取變更確認。
14:23 HKT補充：用戶已選定「完整分數只限Pro」，一般會員保留賽事名單；新增候選收窄getFeatureRace及兩個瀏覽器讀取入口，快取按帳戶／級別分隔。免費階段沿原權益判定，第1場公開凍結規則不變。此新增範圍須另作測試及獨立覆核，較早「待答案／未改權限」紀錄由本段取代；尚未發布。

### 特徵分數新增範圍驗收（取代上段待覆核狀態）
- `getFeatureRace`要求Pro；`listFeatureRaces`保留registered並逐欄建立場次DTO，未轉發上游新增欄位。一般會員名單測試注入horses/stats/ranking/sampleStarts及頂層scores，斷言全部剔除。
- 149檔973測試通過；DTO補強後相關3檔28項重跑通過。預覽build OK。
- 隔離測試會員以現行免費階段權益實讀2026-12-02特徵（樣本222仗），DEV降級後名單仍讀回、分數控制及樣本消失；320/390/1280無橫向溢出，無pageerror。DEV降級不改伺服器會籍，真registered 403只由middleware回歸測試覆蓋，沒有更改真會員以製造驗收。
- 第二輪獨立Verifier `sub_23ghsdpq`已覆核實際目錄實作及補強DTO，無阻擋問題。第一輪對目錄欄位的疑慮已解決。
- 未合併／發布，不直接更新GitHub main；正式站部署與前端倉同步待批准。Cloudflare公開入口、角色SQL及通知的其他待辦不因此宣稱完成。

- 新快速安全檢查沒有發現；新深度檢查於 13:30 左右開始、13:37:27 HKT 完成，報告 2 error、4 warn。深度掃描針對修改前版本，不代表候選修正已部署。
- 148 個測試檔、967 項全部通過；最新預覽 build OK。
- 候選修正已交獨立覆核：API key 本人核對、角色查詢 SQL、搜尋框位置及歷史 Elo 權限均無阻擋問題。SQL 只在隔離 PostgreSQL 測試，尚未套用正式資料庫。

## 三項優先事項

### 1. 搜尋入口

匿名直接呼叫 Cloudflare 搜尋仍回 200、10 筆內容，Pro 限制可被繞過。Cloudflare「28/10」連接曾回 403「Invalid access token」，其後透過重新連接流程恢復，帳戶讀取回200；沒有繞過權限或自行輪換production secret。關閉公開搜尋及 MCP 的確認已提出；須核對搜尋設定及受保護呼叫方式，再按確認程序修改，不能只封網站按鈕。

測試會員以現行免費階段權益實際使用站內搜尋回 8 筆；沒有更改測試會籍。MCP 建立測試 Token、initialize 回 200；無 Token、假 Token、撤銷後均 401。測試 Token 已撤銷，明文未保存。

### 2. 安全警告與候選修正

| 項目 | 新報告級別 | 核查／處理 |
|---|---|---|
| 第1場賽前模型分數公開 | error | 現行明確規則容許第1場公開且必須驗證原副本；保持規則，不擅自改為 Pro。掃描項目未忽略，需按現行公開範圍覆核。 |
| 一般會員可自行重算加權特徵排名 | error | 原始分數本來提供會員；已詢問是否收窄完整分數至 Pro。未改原有權限或公式。 |
| 查詢他人管理員身份 | warn | `has_role` 正式授權包含 anon。候選 SQL 限本人／service、先拆匿名留言讀政策；隔離實測7項通過，未套用。 |
| Pro 可撤銷他人 API key | warn | 網站先依登入身份讀本人 keys，無本人 ID 或讀失敗停止。後端 main `00e595e8ec64c665b0d8ccb341ba4927b0f23491` 仍只用 id 撤銷，需配對後端 owner-bound SQL；清單上限50個，較舊本人 key 暫會安全拒絕。 |
| 歷史天氣密鑰字面值 | warn | 記憶體比較確認兩個歷史字面值不吻合目前候選值，未輸出值、未改歷史 migration／密鑰；未向正式端重放寫入。 |
| 訪客可讀全部 Elo 日期 | warn | 候選 handler 依伺服器最新完賽日期限制訪客；會員歷史照舊、private/no-store、快取按身份與級別隔離。測試8項通過、獨立覆核無阻擋。 |

套件掃描另發現 cross-spawn 與 fast-xml-parser；已更新現有依賴至 7.1.2／5.12.1，重掃70個生產套件無已知漏洞。新增 PGlite 僅用於測試，不進入應用程式執行路徑。

### 3. 真實操作及通知

- 隔離會員：12款頭像可選；儲存名稱／頭像並重開讀回；發帖後再改名頭像，舊留言重开讀回新身份。測試留言已精確移除，其他留言不變。
- 吉祥物手機390／桌面1280實際拖動成功、位置保存；發現拖近頂部搜尋框 y=-268.5。已修正可視範圍定位，320／390／1280及縮小視窗驗證搜尋、關閉與結果可見。桌面驗收隱藏的只是預覽專用會籍驗收面板，未改正式權限。
- 近7日 watch 238次、raceday 93次，沒有未完成紀錄；Telegram 接受計數6／4、失敗0。最近愛駒通知13:25 HKT有1次接受；12月2日賽前通知兩個帳戶有送達時間。這是程式成功記錄，不是手機簽收或逐事件 provider message ID 證明。
- 正式 Push 裝置0、receipt 0；iPhone實機收件驗收受阻，不能冒稱通知已送達。Telegram連結4個、blocked 0。沒有對真會員發測試通知。
- 現況 `raceday_alerts_enabled=true`、付款 live、Crypto false；本輪未更改。舊日誌稱賽日提示關閉不能當現況。

## 下一步強化（優先事項完成後）

- 已定位通知心跳缺口、重試成功計數可能包含已接受裝置、provider成功但receipt寫失敗的模糊狀態；完整賽日取消與通知串接仍需隔離測試，不改派彩或原凍結。
- 獨立研究倉固定 `34db6ad7fe727282b9ce1566cc124f9d636c81d6`，已讀消融報告與拒絕清單：動態交互 Top4 −0.0784、NDCG −0.0014；配備Delta及混亂度未證明改善，不能重做當成新突破或升版。凍結盤口比較的新研究尚未執行。
- 效能基線、實機3D流暢度及1000會員矩陣尚未完成；現有 UI smoke 不足以證明高峰效能，不因此升級資料庫。
- 尚待：Cloudflare搜尋設定與公開入口確認、產品特徵分數權限答案、後端配對修正、正式SQL批准／套用、iPhone裝置及真人收件驗收；全部維持未完成。連接恢復已核實，不再列為憑證阻塞。

Owner preview 持續保留：https://olive-river-6vdxpz.pages.grok.bot/

## 18:45 HKT 通知、搜尋及角色正式收尾
- 搜尋不再依賴公開上游：searchUpstream 經 authenticated connector 呼叫 autorag search，解析 result.data content；本地 Pro MCP 支援 initialize、ping、tools/list、tools/call 及無 id notification。隔離會員實際 Pro 搜尋成功；MCP tools/call 200、撤銷後401。Cloudflare 公開入口經指定 PUT 更新 enabled=false，舊 /search 與 /mcp 唔再匿名回傳內容，皆404；受保護查詢仍200。
- 角色0051正式套用，沒有重寫 migration。先前 Verifier 要求真實0048留言 trigger、0017管理清單、0033開閘及0039通行證整合測試，新增 private-role-rpc-integration.test.ts 全過；正式 has_role ACL 已無 anon，匿名 RPC 401、公開留言200。隔離開閘只在 PGlite，正式 gate／會籍未改。
- 通知 outcome 明確分 accepted／already-accepted／retry／receipt-failed；所有 horse-watch、raceday、notify-events、crypto 呼叫方已同步。已有回條不增加 push_sent，retry/receipt-failed 不標事件完成；provider 接受但回條失敗仍有重複窗口，不宣稱 exactly-once。webpush 將 provider 接受與裝置 metadata 更新失敗分開，避免不必要重送。
- 工作心跳覆蓋 horse-watch／raceday-alerts，skip亦記ok；raceday只於02:00–15:59 UTC判停滯，inactive不會清告警或發假恢復。VAPID_PRIVATE_KEY由平台generate_secret產生，沒有顯示；secret material 經SHA-256及P-256推導公鑰，VAPID_SUBJECT=https://tianxi.racing。sendTestPush改用deliverEventPush逐裝置留回條。
- Verifier `sub_tzyyfnzn`指出兩項P2均已修並加測試；最終覆核 `sub_69vy3xs2` 放行，9檔38項針對性測試通過；合成VAPID材料亦完成WebCrypto簽章及驗證。其後全站154檔996項測試全過，新快速掃描無發現，72個生產依賴無已知漏洞，預覽build OK；未發布。Chromium無痕回報不支持Push API；非無痕headless仍未能訂閱，不能冒稱真機送達。正式0裝置0receipt的舊狀態須由用戶iPhone訂閱後才可改寫；新程式未發布。

## 16:09 HKT發布讀回及下一步基線（取代較早未發布狀態）

- 正式站已提供新發布記錄「Pro特徵分數與安全收尾發布」；首頁、官方資料、賽日、留言及日誌皆200，前端倉首次同步 `5a80525`。973項測試重跑通過，預覽build OK。
- 發布工具仍列較早深度掃描兩項critical：第1場公開分數屬明確保留規則；registered完整特徵分數已由本次經獨立覆核修正，但未重掃，不能宣稱報告已清除。其他角色／Worker配對問題仍未完成，沒有忽略警告。
- 390×844 Chromium單次觀察（不是iPhone實機或壓力測試）：

| 頁面 | HTTP | 首byte ms | DOM載入 ms | 同源請求 | 溢出／pageerror |
|---|---:|---:|---:|---:|---|
| `/` | 200 | 1340 | 1937 | 56 | 無 |
| `/official` | 200 | 59 | 251 | 51 | 無 |
| `/today` | 200 | 876 | 1223 | 71 | 無 |
| `/dialogue` | 200 | 57 | 177 | 53 | 無 |
| `/dev-log` | 200 | 80 | 669 | 49 | 無 |

每頁觀察4秒，賽日8秒；賽日未見重複同源路徑，其餘重複只有平台分析 `/__l5e/trackevents`，不能當資料重讀。曾誤以`/raceday`核查而回404，已依實際路由改查`/today`，不新增別名。首次首頁與後續頁面快取條件不同，不能直接比較或據此升級資料庫。

- 隔離測試會員在預覽實際搜尋「凍結」回8筆，沒有搜尋錯誤；沒有變更會員資格。正式站只做匿名頁面讀回，不能冒稱已在正式站登入驗權。
- Cloudflare連接28/10讀到現有搜尋的`public_endpoint_params.enabled=true`、`default_domain_enabled=true`及`mcp.disabled=false`。同一連接經受保護 `/autorag/rags/{id}/search` 查詢回200及官方搜尋資料；回應是`result.data[].content`，不是目前公開端點的`result.chunks`。下一批先替換伺服器接線及DTO、驗證Pro搜尋／MCP，再關閉公開設定；確認已提出，暫未修改。
- 通知具體缺口：`JOB_TICK_WATCHES`只登記派彩；horse-watch／raceday-alerts沒有寫心跳，排程停跑可能不入現有心跳告警。`deliverWatchDigest`／`deliverEventPush`對既存receipt返回true，呼叫方可能將重试當新增送達；provider成功後receipt失敗則下一次可能重送。需隔離重現、區分新增接受與已接受、核對可行的持久化語義；沒有聲稱Web Push能保證exactly-once或真人收件。
- 所有新增程式修正留待獨立覆核，未混入本次發布。正式角色SQL、Cloudflare公開設定、原凍結、A線、收費閘及密鑰均未更改；iPhone裝置／真人收件仍需擁有人提供真機操作。