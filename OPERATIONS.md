# 開發、驗證與部署

## 啟動與生成方式

使用 Node.js 22.13 以上版本。先 `npm ci`，依 `.env.example` 設定 `.env.local`，再執行：

```powershell
npm run db:migrate
npm run dev
```

開啟 http://localhost:3000，以 Clerk 登入並驗證主要 email。只啟動 Next.js 即可，不再需要 `npm run worker`、Docker 或 Vercel Daemons。正式環境使用 `npm run build`、`npm start`，或交由 Vercel 部署網站。

建立影片時保持 create-new 頁面開啟，頁面逐步 POST `/api/jobs/[id]/advance`；一次請求只做一個階段、一張圖片或一段旁白。離開頁面會停止後續請求，正在執行的請求可能完成並保存。回到建立頁面會接續。單次請求上限 180 秒，Vercel Hobby 需啟用 Fluid compute；沒有請求結束後仍持續執行的背景流程。

新影片先保存素材與時間軸，點擊下載才在瀏覽器匯出 MP4。請使用最新版桌面 Chrome／Edge；不支援時會顯示提示，不會改用付費匯出服務。關閉匯出視窗會取消，完成的 MP4 直接下載到使用者裝置，不再上傳雲端。舊影片已有的 MP4 仍可下載；更早期的外部素材影片保留預覽，不透過新代理匯出。

## 環境變數盤點（2026-12-06）

依據目前程式、Clerk SDK 自動讀取及本機變數名稱盤點。沒有讀取或刪除 Vercel 秘密值。**先部署新版並驗證，再清除舊雲端設定**，避免影響仍在使用舊版的 Production。Production／Preview 的 origin、資料庫、桶名及金鑰應依用途分開配置。

採 Cloudflare 圖片、Google TTS API key、Firebase JSON 憑證的 Vercel Production，保留以下 **12 個**設定即可：

| 變數 | 實際用途 |
| --- | --- |
| `DATABASE_URL` | 伺服器資料庫連線 |
| `CLERK_SECRET_KEY` | 後端登入驗證 |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk 前端公開識別碼，可公開 |
| `APP_ORIGIN` | 寫入請求來源驗證；正式站填完整 HTTPS origin，不含路徑 |
| `GEMINI_API_KEY` | 生成腳本與圖片提示詞 |
| `GEMINI_MODEL` | 明確選定模型，不在程式更新時默默更換 |
| `GOOGLE_API_KEY` | Google TTS 配音；另配 ADC 時才可省略 |
| `ASSEMBLYAI_API_KEY` | 字幕辨識，並非語音合成 |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare 帳戶識別碼 |
| `CLOUDFLARE_API_TOKEN` | Workers AI 圖片生成 |
| `FIREBASE_STORAGE_BUCKET` | 素材桶名，不含 gs://；有桶名即自動選 Firebase |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | 後端存取儲存桶，並非 Worker 專用，仍需保留 |

### 新版部署驗證後可移除

| 變數 | 原因／條件 |
| --- | --- |
| `NEXT_PUBLIC_DRIZZLE_DATABASE_URL` | 已改成伺服器 DATABASE_URL |
| `NEXT_PUBLIC_GEMINI_API_KEY` | 已改成伺服器 GEMINI_API_KEY |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | 已移除 Firebase 用戶端 SDK；Admin 不讀此值 |
| `CAPTION_API` | 已改成 ASSEMBLYAI_API_KEY |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`、`NEXT_PUBLIC_CLERK_SIGN_UP_URL` | 路徑固定於 ClerkProvider 與 middleware |
| `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL`、`NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | 已在 ClerkProvider 指向 /dashboard |
| `IMAGE_PROVIDER` | 未設定即 Cloudflare；只有切換供應商才需保留 |
| `ASSEMBLYAI_MODELS` | 未設定即 universal-2；有自訂值才保留 |
| `MEDIA_STORAGE` | 有桶名即 Firebase；不需強制覆寫時可省略 |
| `MEDIA_DIR` | 僅本機使用，Vercel Firebase 不使用 |
| `REPLICATE_API_TOKEN`、`REPLICATE_MODEL` | Cloudflare 模式不使用；明確切回 Replicate 才需要 |

`TTS_VOICE` 是選填功能：不設定時為英文 NEUTRAL，自訂聲音才填。`GOOGLE_APPLICATION_CREDENTIALS` 是 ADC 檔案路徑，不接受 JSON 全文，也不能在 Vercel 填本機 Windows 路徑。現行 API key + JSON 方案不需要它。不要因應用程式沒有直接引用而誤刪 SDK 自動讀取的設定，例如 Clerk 的兩個 key。

### 儲存與秘密值

本機沒有桶名時使用私有 `.data/media`，有桶名時自動選 Firebase。選填 `MEDIA_STORAGE=local|firebase` 可覆寫，`MEDIA_DIR` 可更換本機位置。Vercel 會拒絕本機儲存，避免把素材寫進暫存檔案系統。

`FIREBASE_SERVICE_ACCOUNT_JSON` 在 Vercel 設為伺服器 Secret，貼入下載 JSON 全文，不額外加引號、不加 NEXT_PUBLIC_ 前綴。專用服務帳戶僅在目標桶授予 Storage Object User（roles/storage.objectUser）。未填／空白時沿用 ADC，內容無效則直接失敗，不回退其他身分；錯誤不回傳私鑰。此設定只用於儲存，不取代 TTS 的 API key／ADC。

素材透過後端驗證擁有者後讀取，不需公開寫入規則。完整下載與 Range 使用串流，不先把大型媒體完整載入記憶體。切換儲存方式不會搬移以前的檔案；若要保留本機生成影片，需另安排素材遷移。

`npm run check:env` 只列本機名稱、存在與否及分類，不列印秘密值、不連線 Vercel。加 `-- --production` 可檢查是否補齊正式站 origin／桶名；這不是服務登入或雲端權限實測。

## 費用與資料

新版沒有常駐 Worker 主機費。Vercel Functions、AI API、資料庫及 Firebase 各有額度與計費規則，不代表整個專案無限量免費。Remotion 匯出適用個人免費授權，不需新增 license key。[Remotion 授權](https://www.remotion.dev/pricing)、[瀏覽器匯出](https://www.remotion.dev/docs/client-side-rendering)、[Vercel 請求時間限制](https://vercel.com/docs/functions/limitations)。

Cloudflare 固定使用 FLUX.1 Schnell、4 steps。Workers Free 額度依[官方價格頁](https://developers.cloudflare.com/workers-ai/platform/pricing/)；不足時工作失敗並退款，不自動切換付費圖片服務。腳本、語音與字幕另計。

Migration 只新增表格、欄位及索引，不刪舊資料。新帳號給 30 點，已驗證 email 的舊帳號沿用點數與影片，重複舊帳號拒絕自動合併。每支影片預扣 10 點，每帳號最多一個進行中工作、每小時最多五次嘗試；失敗只退款一次，重試重新預扣並沿用完成階段。

每步取得 4 分鐘鎖定，兩個分頁不會同時執行同一步。正常完成立即釋放；請求被強制終止後，回到建立頁面會在鎖定到期後接續。舊請求不能覆寫新請求的進度或退款。**不要再啟動先前版本的常駐 worker。**

應用扣點具冪等性，但外部費用不能保證 exactly-once。供應商請求成功、尚未保存 checkpoint 時若中斷，重試可能再次計費。不要無限重試付費生成。關閉頁面不會撤銷已送出的供應商請求。

影片為 9:16、720p、30fps，圖片以 cover 裁切，主體應置中。場景以旁白實際長度排列，15／30／45 秒是腳本目標。切換圖片供應商後重新部署；保存的素材會沿用，Cloudflare 不使用舊 Replicate prediction ID。

## 驗證

```powershell
npm run check:env
npm run lint
npm test
npm run build
npm run check:secrets
npm run test:http
npm run test:browser-export
```

`npm test` 使用隔離 PGlite 與假 AI 回應，不呼叫付費 AI；涵蓋逐步生成、跨帳號拒絕、重複分頁鎖定、退款、續作、串流與 Range。`test:browser-export` 使用獨立無介面瀏覽器及一秒素材，驗證真正瀏覽器匯出，不載入 .env 或呼叫正式服務。esbuild 僅在記憶體編譯，影片輸出到 `.data/verification/browser-export/smoke.mp4`。

`test:render` 與 `test:pipeline` 保留為舊伺服器匯出的本機診斷工具，使用 Remotion Chromium／ffmpeg，不是部署要求，也不會自動啟動。`check:services` 只查服務存取及模型／聲音清單；`test:database` 在真實資料庫建立隨機測試 schema，測完刪除，只應對有管理權限的資料庫執行。

本機使用 localhost，避免 Clerk 在 127.0.0.1 與 localhost 間重導；更換連接埠時同步調整 APP_ORIGIN。ws 保留為 Node.js 外部套件。防毒攔截時查明路徑與原因，不需為一般網站使用關閉防毒。

## 刪除影片

影片預覽視窗內的 Delete 會先要求確認；刪除不可復原，也不退還生成點數。API 僅接受同來源且已登入的擁有者操作。刪除資料列並撤銷媒體 API 存取後，清理該工作的音訊、圖片與既有 MP4；保留工作識別與嘗試紀錄，避免重設額度。無須新增資料庫 migration 或環境變數。

舊版只有外部素材網址、沒有 jobId 的影片僅移除影片紀錄，不刪除外部檔案或已下載的本機副本。如果儲存服務清理失敗，介面會告知檔案殘留但應用程式已禁止存取；沒有背景清理 Worker，維護者須核對已標記 `result.deleted=true` 的工作，再手動清理其同名儲存目錄。不要依外部 URL 刪除任意物件。

`npm run test:browser-delete` 使用隔離瀏覽器與模擬 API 驗證取消、錯誤重試、重複點擊防護與列表更新，不讀取帳戶憑證或刪除真實影片。

## 憑證外洩處理

舊版曾把資料庫連線字串打包到前端，drizzle.config.js 歷史也曾包含憑證。刪除目前程式或變數不會刪除 Git 歷史與舊部署；須輪替失效憑證並處理舊公開部署。不要提交服務帳戶 JSON、私鑰或密碼。

目前進度與驗證證據記錄於 TASKS.md；尚未驗證的雲端權限與正式部署不可視為完成。
