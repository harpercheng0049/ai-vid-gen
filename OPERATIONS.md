# 開發、驗證與部署

## 啟動

使用 Node.js 22.13 以上版本。先 `npm ci`，依照 `.env.example` 設定 `.env.local`，再執行：

```powershell
npm run db:migrate
npm run dev
```

另開終端機執行：

```powershell
npm run worker
```

開啟 http://localhost:3000，使用 Clerk 登入並驗證主要 email。沒有啟動 worker 時，工作會保留為 queued，啟動後繼續執行。正式環境使用 `npm run build`、`npm start`，並以程序管理工具持續執行 worker。

## 環境設定

- `DATABASE_URL`：只存在伺服器的 Neon PostgreSQL 連線字串。舊的 `NEXT_PUBLIC_DRIZZLE_DATABASE_URL` 不再使用。
- `GEMINI_API_KEY`、`GEMINI_MODEL`：Google GenAI SDK。模型必須仍受服務支援；不再使用 Gemini 1.5 或共用聊天歷史。
- `GOOGLE_API_KEY`：選填。留空時，Google TTS 使用 Application Default Credentials（ADC）。本機可執行 `gcloud auth application-default login` 和 `gcloud auth application-default set-quota-project YOUR_PROJECT_ID`；雲端應使用執行環境的服務身分。須啟用 Cloud Text-to-Speech API 與專案帳務。
- `ASSEMBLYAI_API_KEY`、`ASSEMBLYAI_MODELS`：使用有逾時限制的 REST 呼叫；預設固定 `universal-2`。依官方相容性設定模型清單，避免無意改變模型與費用。
- `IMAGE_PROVIDER=cloudflare`（預設）：透過伺服器 REST API 呼叫固定模型 `@cf/black-forest-labs/flux-1-schnell`，使用 4 steps。設定 `CLOUDFLARE_ACCOUNT_ID`、`CLOUDFLARE_API_TOKEN`，Token 僅需目標帳戶的 Workers AI 權限。金鑰只存在伺服器。
- Cloudflare Workers Free 每日有 10,000 Neurons 免費額度，台灣時間上午 8 點重置；額度不足時請求失敗，工作退款並保留完成步驟，不會自動改用 Replicate。Workers Paid 超額可能計費，應在 Cloudflare 訂閱頁確認方案。規則來源：https://developers.cloudflare.com/workers-ai/platform/pricing/ 。其他語音／字幕／腳本服務另計。
- `IMAGE_PROVIDER=replicate`：選用舊圖片供應商，需 `REPLICATE_API_TOKEN`、`REPLICATE_MODEL`；模型必須包含固定版本雜湊。只有明確選擇此值才使用 Replicate，沒有自動付費備援。
- `APP_ORIGIN`：部署網站的完整 origin（包含通訊協定與連接埠），用於寫入請求的來源驗證。建立／重試影片必須帶相符的 `Origin`；缺少、`null` 或跨站來源會回傳 403。瀏覽器會自動提供此標頭；命令列用戶端需明確設定。更換本機連接埠或部署網域後，須同步更新這個設定並重啟網站。
- `MEDIA_STORAGE=local`、`MEDIA_DIR`：預設素材存放於私有 `.data/media`，只能透過登入後的擁有者 API 讀取。web 與 worker 必須共用同一個持久化磁碟。
- `MEDIA_STORAGE=firebase`：選用 Firebase Admin，需 `FIREBASE_STORAGE_BUCKET` 與 ADC 身分的儲存權限。此模式仍透過後端檢查擁有者後提供素材，不依賴公開寫入規則。

**不要把 Node worker 放在會任意結束的短時限 serverless request 中。** Vercel 等平台的 web 可分開部署，但 worker 必須是持續運行的服務；若 web/worker 沒有共享磁碟，必須使用 Firebase 儲存並先驗證權限。新版本已移除舊的四個可分別呼叫的生成 API，統一透過 `/api/jobs` 排程與扣點。

## 資料與費用

Migration 只新增表格、欄位和索引，不刪除舊資料。新用戶給 30 點；已驗證 email 的舊用戶首次登入時沿用原點數與影片。若有重複舊用戶，會拒絕自動合併，需人工確認資料。

每支影片預扣 10 點，同一帳號最多一個進行中工作、每小時最多五次嘗試。完成不再扣點；失敗只退款一次。工作重試會重新預扣 10 點，並重用已存腳本、語音、字幕、圖片及匯出結果。

Worker 每 30 秒更新兩分鐘租約；程序中斷後，其他 worker 可以接手過期工作。失去租約的 worker 無法更新工作、完成影片或退款。

應用內扣點具冪等性；**外部供應商費用不能保證 exactly-once**。如果程序在外部請求成功、尚未儲存 provider ID 的極短區間中斷，重試可能再次計費。不要自動無限重試付費生成；排查供應商紀錄後再重試。

舊影片保留原本外部素材 URL，可預覽但沒有新的 MP4 下載。新影片預覽與 MP4 為 9:16；Cloudflare 模型未提供本專案可用的尺寸參數，原始圖片依實際回傳保存為 JPEG／PNG，顯示時以 cover 裁切至 9:16。提示詞應讓主體置中。各場景以該段旁白的實際音訊長度排列。15／30／45 秒是腳本目標，最終長度以合成旁白為準。

切換圖片供應商後需重啟 web 與 worker。已保存的圖片、腳本、語音及字幕會沿用；選擇 Cloudflare 時，未完成場景的舊 Replicate prediction ID 不會再查詢。Cloudflare 同步回傳圖片，儲存圖片後才寫入 checkpoint；若程序在兩者之間中斷，重試可能再次消耗生成額度。

## 驗證

```powershell
npm run lint
npm test
npm run build
npm run check:secrets
npm run test:http
npm run check:services
npm run test:database
npm run test:render
npm run test:pipeline
npm audit
```

`npm test` 使用隔離的 PGlite PostgreSQL 引擎和測試素材，不呼叫付費 AI。`test:database` 在真實資料庫建立隨機 `verify_...` schema，測試並行扣點／退款後刪除，只應對你有管理權限的資料庫執行。`check:services` 只查連線、模型及聲音清單，不生成內容。

`test:render` 會使用 Remotion 附帶的 Chromium、ffmpeg 將一秒測試音訊和圖片轉成 MP4，寫入 `.data/verification/smoke.mp4`；不呼叫 AI。若安全軟體攔截，先查明警告原因，不要停用防護。2026-11-29 已完成匯出與完整解碼檢查。

`test:pipeline` 使用隔離的 PGlite 資料庫、兩個測試帳號、假 AI 回應及真實本機儲存／Remotion 匯出，串接建立工作、扣點、領取工作、處理素材、完成紀錄與下載處理。驗證其他帳號拒絕讀取、未完成素材不可下載及 Range 回應，輸出 `.data/verification/pipeline.mp4`。此測試直接呼叫正式下載處理函式；Clerk 登入與實際 HTTP 由登入後的瀏覽器驗證及 `test:http` 分別檢查，沒有新增測試登入捷徑。

本機若指定 hostname，請使用 `localhost`，並以 `http://localhost:3000` 開啟網站。Clerk 的本機 URL 正規化可能使 `127.0.0.1` 與 `localhost` 不一致而造成登入路由轉送逾時。正式建置將 `ws` 保留為 Node.js 外部套件，避免打包其選用原生模組後出現 `mask is not a function`。

## 憑證外洩處理

舊程式曾把資料庫連線字串打包到前端，且 `drizzle.config.js` 曾包含憑證。刪除目前程式碼不會刪除 Git 歷史或舊部署快取：必須在 Neon 輪替該角色密碼、更新本機與所有部署環境，並移除舊的公開部署產物。不要將密碼或服務帳號 JSON 提交到 Git。

目前進度、完成證據及外部阻礙都記錄於 `TASKS.md`。
