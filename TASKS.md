# 專案修復任務清單

建立日期：2026-11-28。只有完成對應驗證才勾選；程式完成與外部服務驗證分開記錄。

- [x] 1. 將資料庫操作與秘密移至伺服器；所有資料 API 驗證 Clerk 身分與擁有者；掃描前端產物。
- [x] 2. 輪替曾暴露的資料庫憑證，確認舊憑證失效（需要資料庫管理權限）。
- [x] 3. 更新有漏洞的依賴與明確依賴宣告；完成 npm audit、完整 lint、build。
- [x] 4. 遷移 Gemini SDK／模型，移除共用聊天歷史；加入輸入與結構化輸出驗證。
- [x] 5. 修正 TTS 認證設定與錯誤處理；驗證實際服務權限。
- [x] 6. 更新 AssemblyAI 模型參數／狀態檢查、Replicate 檔案處理；驗證介面契約。
- [x] 7. 後端原子扣點、冪等請求、並行限制、頻率限制、失敗退款；驗證競爭與重試情境。
- [x] 8. 持久化背景工作、分階段儲存、重整後恢復、失敗重試、圖片有限並行；驗證故障恢復。
- [x] 9. 完成 MP4 匯出、統一 9:16 比例、整數影格及旁白場景時間；實際渲染驗證。
- [x] 10. 修正 schema、Remotion 入口、完整 JSX lint、載入／錯誤狀態；補齊操作文件與環境範本。
- [x] 11. 完成建置、HTTP／權限測試與測試素材端到端驗證。
- [x] 12. 使用真實帳號與服務完成一支短片（含儲存、字幕、圖片、MP4）；清楚記錄仍受外部設定阻擋的部分。

## 驗證紀錄

- 完整 ESLint：零錯誤、零警告；Next.js 16.4.6 production build 通過。
- npm audit：依賴修補後為 0；Remotion 所有直接套件固定相同版本 4.0.547。
- 前端秘密掃描：42 個 JS 產物，0 命中；硬編碼連線字串已刪除。使用者已完成 Neon 密碼輪替，並另外驗證舊密碼失效。
- HTTP：首頁 200；未登入的帳號、影片、建立工作、媒體 API 均為 401。
- 最終 `npm test`：9 組測試全部通過；涵蓋輸入驗證、所有權、原子扣點、冪等請求、餘額不足、一次退款、租約接手、過期 worker、重試／速率限制、舊資料沿用、圖片失敗續跑及供應商契約。
- 保留原有新用戶 30 點行為，已移至伺服器；舊用戶保留原點數，沒有重置。
- Gemini/AssemblyAI 契約測試不代表真實付費生成已通過；真實整合驗證獨立列於第 12 項。
- 真實 Neon PostgreSQL 並行測試通過：5 個重複提交只建 1 筆、扣 1 次；4 個 worker 只領取 1 次；4 次並行退款只退 1 次；4 次並行重試只扣 1 次。測試 schema 已刪除，未存取正式使用者資料。
- 正式資料庫 additive migration 已成功套用；舊表格和資料保留。
- 更新後唯讀服務檢查：Gemini 指定新模型、Neon、AssemblyAI、Replicate 指定版本通過。Google TTS 原先回傳 code 7；更換專用 API 金鑰後已通過聲音查詢與實際合成測試。
- MP4：影像／音訊已渲染至中間檔，但 ffmpeg 最終寫入回報 Permission denied；使用者同時回報防毒封鎖通知，確切原因尚未釐清。因此第 9 項尚未勾選，暫不重跑，也未調整任何防護設定。
- ffmpeg 已與 npm 官方發布的 `@remotion/compositor-win32-x64-msvc@4.0.547` 比對，套件 integrity 與 lockfile 相符，二進位完全相同。SHA-256：`5d1aa3706022b2f1814993c7108ca689a0a2e6fe9af91ec15dbf0bc05d6d39e4`。這只能證明來源一致，無法據此判定防毒誤判。使用者回報僅顯示「遭到封鎖」，原因待確認。
- Neon 憑證輪替驗證通過：新舊設定指向同一 endpoint／database／role，密碼已變更；新連線 SELECT 1 成功，accounts／video_jobs／job_attempts 均存在；舊憑證連線以 PostgreSQL 28P01（認證失敗）遭拒絕。檢查未顯示秘密或修改資料。
- Google TTS 權限驗證通過：使用者建立僅允許 Cloud Text-to-Speech API 的專用金鑰，更新本機 GOOGLE_API_KEY。listVoices 回傳 99 個 en-US 聲音；使用專案 Providers.audio 合成一句測試語音成功，產生有效的 24 kHz PCM WAV（125,170 bytes，約 2.607 秒），存於 `.data/verification/tts-check.wav`。本次沒有執行 ffmpeg。

- 2026-11-29 MP4 匯出驗證通過：使用者確認勒索剋星信任項目為已核對的專案 ffmpeg 路徑後，手動重跑測試，產生 `.data/verification/smoke.mp4`（53,818 bytes）。再次讀取確認時長 1 秒、720×1280（9:16）、30 fps、H.264 影像及 AAC 48 kHz 雙聲道音訊。以 ffmpeg 完整解碼並重新編碼至 null 輸出，退出碼 0、無錯誤，未寫入新影片。先前 Permission denied 阻礙已解除；此項僅驗證測試素材匯出，不代表真實 AI 服務整合已通過。

## 待繼續驗證

- 2026-11-29 第 11 項通過：`test:pipeline` 使用隔離 PGlite 與假 AI 回應，執行正式 repository／pipeline／本機儲存／Remotion／下載處理函式；兩場景 MP4 為 54,134 bytes，工作完成、只扣 10 點、只有一筆影片，擁有者下載 200、其他帳號 404、Range 206、無效 Range 416。全片解碼退出碼 0。此測試不模擬 Clerk 登入；實際瀏覽器登入另已驗證，未新增認證繞過。
- 登入後發現正式建置將 ws 的選用原生模組錯誤打包，造成 `mask is not a function`。設定 `serverExternalPackages: ["ws"]` 後重新建置，真實登入的帳號點數與舊影片清單已正常載入。完整 lint、9 組測試、build、42 個前端檔案秘密掃描再次通過；HTTP 新增登入頁 200 檢查，未登入 API 仍為 401。

- 第 9 項：已完成獨立測試素材匯出與完整解碼驗證；防毒仍保持開啟。
- 第 11 項：已完成測試素材管線整合、實際 MP4、下載擁有者驗證，以及正式建置的登入後讀取驗證。
- 第 12 項：已完成真實登入與影片提交。經使用者明確同意，一次增加 10 個專案測試點數並建立一支 15 秒目標短片；Gemini 腳本、3 段 Google TTS 旁白及 AssemblyAI 的 33 個字幕詞已生成保存，實際音訊約 12.092 秒。第一次圖片階段失敗後已驗證點數退回 10 點。
- 2026-12-01：補上 Replicate 狀態碼對應的安全錯誤提示及 worker 單次失敗的非零退出碼；新增回歸測試後 10 組測試全部通過。同一工作續跑保留腳本／旁白／字幕，在圖片提交階段明確收到 HTTP 402。使用者登入 Replicate 後確認帳戶顯示 temporarily disabled，提示檢查有效付款方式、歷史帳單及剩餘 credit。已停止生成重試，等待使用者處理帳務；尚未完成真實圖片、整合 MP4 與登入後下載，因此第 12 項保持未勾選。專案測試點數與 Replicate 帳戶 credit 是不同餘額。

## Cloudflare 圖片服務遷移（2026-12-03）

- [x] 改以 Cloudflare FLUX.1 Schnell 為預設，保留明確選用的 Replicate 相容模式，不自動切換付費服務。
- [x] 支援同步圖片回傳、JPEG／PNG 私有儲存、預覽與匯出，保留已完成階段。
- [x] 驗證金鑰錯誤／額度不足／無效圖片的安全錯誤，以及失敗退款、續跑與 JPEG 所有權檢查：13 組測試通過。
- [x] 驗證實際 Cloudflare 存取與既有工作續跑。
- [x] 完成建置、前端金鑰掃描與完整影片解碼驗證。
- [x] 重新登入後，確認新影片預覽與實際下載。

2026-12-04 驗證結果：Cloudflare 模型存取成功；原工作第 3 次嘗試成功完成，沿用已保存的 Gemini 腳本、3 段 TTS 與 33 個字幕詞，只呼叫 Cloudflare 補 3 張 JPEG 圖片。建立影片紀錄 34，MP4 為 4,876,835 bytes，720×1280、30 fps、H.264／AAC；旁白約 12.092 秒，容器時長約 12.12 秒。ffmpeg 使用 libx264／aac 全片解碼並輸出至 null，退出碼 0。完整 lint、13 組測試、production build 通過；42 個前端 JS 的秘密掃描 0 命中（包含 Cloudflare Token）。HTTP 首頁／登入頁 200，未登入帳號／影片／工作／媒體 API 401。新的瀏覽器分頁停在登入頁，仍待使用者重新登入才能完成最後預覽與下載驗證。

2026-12-04 最後驗證完成：使用者重新登入原帳號並確認影片正常播放。瀏覽器影片預覽顯示 0:12；實際點擊 Download MP4，成功下載至 `C:/Users/User/Downloads/ai-video.mp4`，4,876,835 bytes，SHA-256 與伺服器已完整解碼驗證的 MP4 相同。頁面顯示餘額 0，符合此次續跑扣除原先退回的 10 點。Cloudflare 遷移與原始第 12 項均已勾選。

目前原始清單：12／12 項已驗證完成。歷史紀錄中的 Replicate 帳務阻礙已由改接 Cloudflare 解決；不代表 Replicate 帳戶已恢復。

## 資安複查（2026-12-05）

- [x] 套件漏洞：初始 npm audit 為 10 個受影響套件（critical 1、high 8、low 1）；更新後為 0。cross-spawn 更新至 7.1.2、websocket-driver 至 0.8.3、minimatch 至 11.0.10；Tailwind 更新至 4.3.5，移除舊 oxide 的 tar 依賴。以 npm overrides 將 ws 統一為 8.23.1，Remotion 仍維持 4.0.547，未採用 audit 建議的重大降版。
- [x] 寫入請求來源：建立／重試工作現在拒絕缺少 Origin、opaque/null Origin、外部網站及同站不同子網域請求。正常來源與反向代理的 APP_ORIGIN 情境通過測試。這是防禦缺口修補，未宣稱已證實登入 session 可被跨站利用。
- [x] JSON 解析：嚴格比對 application/json，不接受類似名稱或夾帶該字串的其他媒體類型；串流超過 8 KiB 會取消讀取，即使 Content-Length 謊報較小也會拒絕。
- [x] 安全標頭：HTTP 實測驗證 nosniff、DENY、frame-ancestors、Referrer-Policy，並移除 X-Powered-By；另設定 camera、microphone、geolocation 禁用。CSP 僅涵蓋框架嵌入、base-uri 與 object-src，並非完整的 script-src nonce 政策。
- [x] 權限與輸入：所有 API 有伺服器登入驗證，repository 以登入者 ID 限制影片／工作／媒體。隔離測試覆蓋其他帳號拒絕存取、扣點與退款冪等、重試頻率、路徑穿越、錯誤訊息去敏；新增測試確認 Replicate 私有／偽冒下載網址在連線前遭拒絕。
- [x] 秘密掃描：99 個追蹤檔案的文字檔掃描未命中目前秘密或指定憑證特徵；正式建置的 42 個前端 JS 亦為 0 命中。掃描 196 個 Git 歷史文字 blob，發現原 drizzle.config.js 的歷史資料庫憑證；未發現目前環境秘密的精確值。掃描使用特徵與精確值比對，非所有秘密格式的完整偵測。
- [x] 舊資料庫憑證：唯讀實測確認目標相同、密碼已更換，新憑證可連線，舊憑證以 PostgreSQL 28P01 拒絕。Git 歷史仍保留舊值；未重寫任何共享分支歷史。
- [x] 回歸驗證：完整 lint、16 項自動測試、production build、7 個 HTTP 路徑與安全標頭檢查通過；本機測試素材匯出 MP4 成功（53,818 bytes）。未生成付費 AI 內容、未修改正式帳戶或影片資料。

檢查範圍為本機程式、相依套件、Git 歷史、隔離資料庫測試、本機 production HTTP 及 Neon 憑證失效驗證；未檢查正式部署平台、雲端 IAM／Firebase bucket 規則、第三方帳戶設定或舊部署快取。現有舊影片仍可能使用外部公開素材 URL，不能由新媒體 API 追溯撤銷；公開註冊的 30 點贈額也仍屬每帳號配額，沒有跨帳號的全域費用上限。正式公開服務前應另核對這兩項及供應商額度。

套件公告參考：[cross-spawn Windows 命令注入](https://github.com/advisories/GHSA-ghv9-86vm-4v8m)、[ws 記憶體耗盡](https://github.com/advisories/GHSA-37g9-w4hg-h9qr)、[tar 資源耗盡](https://github.com/advisories/GHSA-7c32-79xj-j3jp)。

## 正式站媒體儲存憑證（2026-12-05）

- [x] 支援伺服器專用 `FIREBASE_SERVICE_ACCOUNT_JSON`，未設定時保留 ADC；使用獨立 Firebase app 避免沿用其他用途的預設身分。
- [x] 驗證 JSON／私鑰格式與儲存桶設定；錯誤不包含憑證內容，也不在無效 JSON 時回退其他身分。使用記憶體內產生的測試私鑰與真實 Firebase SDK 驗證初始化，不連線雲端。
- [x] 更新環境範例、部署說明與前端秘密掃描規則；完整 20 項測試、lint 通過。
- [x] 使用者回報已將下載的憑證加入 Vercel Production Secret；真實儲存桶權限尚待實測。
- [ ] 部署簡化版網站並實測雲端上傳／授權下載；取消常駐 worker 部署。

上述勾選僅代表本機程式與測試完成；尚未讀取使用者下載的私鑰、驗證真實雲端權限、commit／push 或部署。

## Hobby Worker 部署提案（2026-12-05，已取消）

使用者要求個人 side project 維持簡單、免費優先，已取消此提案。先前新增但未部署的 Dockerfile、dockerignore、Vercel daemon 設定已移除，不再需要容器建置或常駐程序。

## Side project 簡化與環境變數盤點（2026-12-06）

- [x] 移除常駐 worker 啟動腳本，改由登入者的建立頁面逐步呼叫 API；離開頁面暫停後續步驟，回來續作。
- [x] 保留擁有者驗證、單次扣點、失敗退款與 checkpoint；每步鎖定防止重複分頁同時生成，逾時請求可接續。
- [x] 使用者明確選擇保留 MP4，改由瀏覽器匯出；不支援時提示，取消時清理素材，不自動使用付費服務。既有 MP4 下載與舊片預覽保留。
- [x] 媒體改以串流及 Range 提供，測試 6 MiB 完整讀取、部分／尾端範圍與拒絕未授權讀取。
- [x] 盤點環境變數：常用 Production 保留 12 個；8 個舊設定可在新版部署後移除；預設值／條件式設定另列。固定 Clerk 登入路徑並新增只輸出名稱的 check:env。
- [x] 24 項自動測試及 production build 通過；54 個前端 JS 秘密掃描 0 命中。
- [x] 完成瀏覽器 MP4 解碼檢查與最後 HTTP／lint 驗證：實際以瀏覽器匯出 41,271 bytes MP4，720×1280、約 1 秒，H.264／AAC；影像可解碼、字幕畫面已檢視、音軌有聲音訊號。8 個 HTTP 路徑與 lint 通過。測試使用本機固定素材，未呼叫付費 AI；esbuild 改在記憶體編譯，無須為測試新增防毒信任。
- [x] 使用者回報已在本機簡化版成功生成影片並下載 MP4。
- [ ] 完成 Vercel／Firebase 雲端驗證（尚未部署）。
- [x] 修復舊影片外部音訊預覽相容性：預覽外部 URL 改用原生 Html5Audio，匯出維持 @remotion/media。雙 origin 瀏覽器測試確認 fetch 被 CORS 拒絕時仍能原生播放；同次驗證 MP4 為 H.264／AAC、有聲、720×1280。lint 通過；使用者確認舊影片問題已解決。

本次未刪除本機或 Vercel 真實環境變數，也未 commit／push。Production 仍可能使用舊版，清理雲端設定須等新版驗證後再做。

## 影片刪除（2026-12-06）

- [x] 依使用者指定，Delete 放在影片預覽 modal，影片卡片僅保留播放入口；確認視窗顯示不可復原、不退點數。確認時暫停播放，匯出中禁止刪除。
- [x] DELETE API 使用登入身分與同來源檢查；交易內移除本人影片、撤銷媒體 API 存取，保留扣點／限流與請求去重紀錄，不須 migration 或新增環境變數。
- [x] 清理該工作精確範圍內的圖片、音訊及既有 MP4；失敗時回報殘留且保持媒體存取封鎖。舊版外部 URL 與已下載副本不刪除。
- [x] 4 項新增測試通過：擁有者隔離、媒體撤權、不退點與不重置額度、重複刪除、失敗清理、舊影片、路徑範圍及 DELETE 來源檢查。原有 24 項測試也通過。
- [x] 隔離瀏覽器測試確認 Delete 僅在 modal；取消返回播放器，失敗留在確認視窗可重試，等待中防重複送出，成功關閉視窗並更新列表數量。未刪除真實影片。
- [x] lint 與 9 個 production HTTP 路徑檢查通過，未登入 DELETE 回應 401；秘密掃描 54 個前端 JS 為 0 命中。
- [x] 最終 modal 版本 production build 通過。

使用者已確認本機刪除測試成功。本批變更整理於 `codex/browser-export-and-video-deletion`，依生成與匯出、舊影片播放修正、影片刪除及文件分開提交；此段為當時紀錄，後續部署結果見下節。

## 正式站上線驗收 checklist（2026-12-07）

以下為最新狀態；上方各日期的紀錄保留當時驗證範圍。

- [x] `dev` 合併至 `main` 並推送；提交 `b265a7b`，README 衝突已整合，程式碼與已驗證的 dev 一致。
- [x] Vercel Production 部署為 Ready／Current，對應 `b265a7b`；Fluid compute 已啟用。
- [x] 正式站首頁、Clerk 登入、點數及既有影片列表載入正常；抽查外部素材舊片 Film 03 播放時間前進且音訊載入無錯誤。
- [x] 經使用者同意使用 10 點，生成水彩風格測試片 Film 39；約 75 秒內完成，列表由 12 增至 13 支，餘額由 10 變為 0。
- [x] 驗證新片雲端素材可載入、預覽顯示圖片與字幕；重新由列表開啟成功。
- [x] 正式站瀏覽器 MP4 匯出與下載成功：`C:/Users/User/Downloads/ai-video.mp4`，2,046,502 bytes，720×1280，含影像與音軌。15 秒為目標，實際旁白／影片約 9 秒。
- [x] 發現五筆既有素材圖片載入失敗，且對應圖片仍存在本機 `.data/media`；需核對雲端是否缺檔並補傳。
- [x] 核對舊影片與本機素材：Film 34–38 與測試片 39 為同一擁有者，工作均完成且未刪除；25 個資料列引用的素材、40,484,528 bytes，雲端全部缺少。清單保存在忽略追蹤的 `.data/verification/cloud-media-plan.json`。
- [x] 補傳 25 個雲端缺少的舊素材；使用 `ifGenerationMatch: 0` 禁止覆寫，各檔案大小與 MD5 均與本機一致；未刪除本機原檔。臨時修復工具與清單位於忽略追蹤的 `.data/verification`。
- [x] 正式站逐一開啟 Film 34–38 並啟動播放，五支影片的預覽圖片均完成載入；抽查 Film 37 播放時間前進至 0:16／0:17。
- [x] 經具體清理確認後刪除 Film 39；列表恢復 12 支，原素材網址回傳 `Media is not ready.`。資料庫影片列為 0、工作 `result.deleted=true`、餘額維持 0；Firebase 該工作 prefix 物件為 0，本機下載 MP4 仍為 2,046,502 bytes。
- [x] 移除九個舊 Vercel 變數：原八個舊設定加上 `REPLICATE_API_TOKEN`。保留十二個必要設定（包含 Clerk 兩個 key）及 `IMAGE_PROVIDER`、`ASSEMBLYAI_MODELS` 兩個仍被程式讀取的選填設定，共十四個變數。
- [x] 移除 dev 專用 `APP_ORIGIN`、`GEMINI_MODEL`、`FIREBASE_STORAGE_BUCKET`，以及僅供 All Pre-Production Environments 的 `GOOGLE_API_KEY`。Production 對應設定均保留；未刪除 dev Git 分支。
- [x] 使用者完成 Vercel 身分驗證後，環境變數清理後的重新部署 `AK4GJYLB1MSU7jBMmjMh6t2gQyd4` 已確認為 Production／Ready／Current，來源為 main `b265a7b`，部署耗時 1 分 49 秒。重新整理正式站後，既有登入狀態有效、餘額 0、影片 12 支、Film 39 不存在；Film 34–38 縮圖均載入，抽查 Film 38 播放至 0:05／0:06，瀏覽器未記錄 error。此次未額外呼叫付費生成，也未重做登出／登入流程。
- [x] 更新本清單與驗證證據，並補齊 README 的新版功能、架構、部署與使用限制。

刪除 Film 39 與 Vercel 變數前，已列出不可復原的具體項目，使用者回覆「請繼續」後執行。Clerk 仍使用 Development instance，本輪不切換身分系統，避免更換使用者識別。素材補傳範圍限 Film 34–38 的資料庫引用檔案，不包含其他工作或未被影片引用的中間旁白片段。刪除環境變數不會撤銷供應商憑證，也不會移除舊部署內既有設定。
