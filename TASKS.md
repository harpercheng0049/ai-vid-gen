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
