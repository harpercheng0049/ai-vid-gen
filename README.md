# 🌟 Side Project: AI Short Video Generator

這是一個於 2025 年開始製作、2026 年翻新的個人 side project。使用者只需選擇主題、風格與長度，即可生成包含 AI 圖片、旁白與字幕的直式短影片，並在線上預覽、下載 MP4 與管理成品。

> 2026 side project 版：請先閱讀 [操作與部署文件](./OPERATIONS.md) 及 [修復任務清單](./TASKS.md)。執行資料庫 migration 後，只需啟動 Next.js；建立影片頁面會逐步呼叫 API，MP4 在瀏覽器匯出，不需背景 Worker 或 Docker。

本專案整合前端介面與後端資料操作，並結合 UI/UX 設計，打造出使用者體驗良好、流程清晰的應用。

👉 [線上體驗請點此（Vercel 部署連結）](https://ai-vid-gen.vercel.app/)

👉 [查看操作影片（介面與流程請以目前網站為準）](https://www.youtube.com/watch?v=LBcHnhYUzho)

本專案使用系統字體，建置不需要連線下載 Google Fonts。

## 🎬 功能與體驗流程

1. 使用 Google 帳號註冊／登入，進入影片工作室。
2. 選擇主題或輸入自訂描述，指定圖片風格與影片目標長度。
3. 查看腳本、配音、字幕及圖片的生成進度。
4. 在影片預覽視窗播放成品，下載時由瀏覽器匯出 MP4。
5. 在預覽視窗內點擊 Delete，確認後刪除影片與對應素材。

- **五種圖片風格**：Realistic、Cartoon、Comic、Watercolor、GTA；風格會加入圖片生成提示詞。
- **三種目標長度**：15／30／45 秒；成品時長依實際旁白決定。
- **直式影片**：720 × 1280、9:16、30 fps，包含配音與字幕。
- **生成續作**：保存已完成步驟，離開後可回到建立頁面接續；失敗可重試。
- **點數管理**：新帳號預設 30 點，每支影片消耗 10 點，生成失敗退還該次點數；目前沒有購買點數功能。
- **介面翻新**：首頁、工作室與建立影片頁採一致視覺，加入背景動畫與互動回饋。

### 體驗前須知

- 生成時請保持建立頁面開啟；離開後不會持續在背景發送下一步生成請求。
- MP4 匯出請使用支援的桌面版 Chrome／Edge，並保持匯出視窗開啟；速度受裝置效能與素材大小影響。
- 刪除影片不退還點數，也不會刪除已下載到裝置的 MP4。更早期的外部素材影片可能僅支援預覽。
- 展示站目前使用 Clerk Development instance；已驗證既有帳號登入與完整生成流程，全新 Google 帳號的註冊流程仍待實測。

## 💡 專案技術與工具

- 前端框架：Next.js 16（App Router）、React 19
- UI 元件：Tailwind CSS 4、shadcn/ui／Radix UI、Lucide Icons、CSS 動畫
- 使用者驗證：Clerk
- 資料庫：Neon PostgreSQL
- ORM 工具：Drizzle ORM
- 影音技術：Remotion（影片預覽與瀏覽器 MP4 匯出）
- 素材儲存：Firebase Storage（正式站）、本機私有目錄（開發）
- AI 整合：
  - Gemini AI：生成腳本與圖片描述
  - Google Cloud Text-to-Speech：語音合成
  - AssemblyAI：語音辨識與字幕生成
  - Cloudflare Workers AI（FLUX.1 Schnell）：AI 圖片生成
- 部署平台：Vercel

AssemblyAI 負責字幕辨識，配音由 Google Cloud Text-to-Speech 產生。圖片生成預設改用 Cloudflare；Replicate 僅保留為可選的舊整合。

## 🔄 生成流程與架構

```mermaid
flowchart TD
    A[主題、風格與長度] --> B[Next.js API：驗證身分、輸入與點數]
    B --> C[Gemini：腳本與圖片提示詞]
    C --> D[Google TTS：旁白]
    D --> E[AssemblyAI：字幕與時間戳]
    E --> F[Cloudflare：場景圖片]
    F --> G[保存素材與影片時間軸]
    G --> H[Remotion Player：線上預覽]
    H --> I[瀏覽器匯出 MP4 並下載]
    B -. 工作進度與點數 .-> J[(Neon PostgreSQL)]
    G -. 正式站素材 .-> K[(Firebase Storage)]
```

瀏覽器逐步呼叫 Next.js API，每次處理一個階段、一張圖片或一段旁白，並保存進度。下載時在使用者裝置合成 MP4，因此不需要常駐背景 Worker 或 Docker。

Cloudflare **Workers AI** 是圖片生成 API 的服務名稱，與本專案不再需要的「常駐背景 Worker」用途不同。

## 🔐 安全與可靠性

- API 金鑰、資料庫連線與儲存憑證僅供伺服器使用。
- 影片與素材 API 驗證擁有者，寫入請求檢查來源，輸入以 schema 與大小限制驗證。
- 每帳號同時最多一個進行中工作，並限制生成嘗試次數。
- 扣點與退款避免重複執行，步驟鎖定降低多分頁重複生成的風險。
- 素材透過驗證後的媒體 API 提供；刪除影片會撤銷存取並清理對應檔案。

上述為目前實作的防護，不代表已通過第三方滲透測試。外部 AI 請求若在成功後、保存進度前中斷，重試仍可能再次產生 API 費用。

---

## 🚀 開始使用

使用 Node.js 22.13 以上版本，準備 Clerk、Neon 與各 AI 服務的帳戶／憑證，依 [.env.example](./.env.example) 建立 `.env.local`，再執行：

```bash
npm ci
npm run check:env
npm run db:migrate
npm run dev
```

打開瀏覽器前往 [http://localhost:3000](http://localhost:3000) 查看結果。

若改用其他連接埠，請同步修改 `APP_ORIGIN`。本機未設定 Firebase 桶名時，素材存入私有 `.data/media`；設定桶名則使用 Firebase。請勿提交真實金鑰或服務帳戶 JSON。

## ☁️ 使用 Vercel 部署

網站可部署至 Vercel，Production 使用 Firebase 保存素材；不用另外部署 Worker。生成與 MP4 匯出時保持分頁開啟，離開後可回到建立頁面接續已保存的生成步驟。必要與可刪除的環境變數請見 [操作與部署文件](./OPERATIONS.md)。

以 `main` 作為 Production 分支，設定正式站 `APP_ORIGIN` 與伺服器憑證、對目標資料庫執行 migration，並啟用 Vercel Fluid compute。環境變數變更後需重新部署；刪除 Vercel 變數不等於撤銷供應商金鑰。

本專案以減少常駐服務為設計方向，**不代表所有 API 或儲存都無限免費**；實際額度與費用以各服務帳戶為準。

## 🧪 驗證

```bash
npm run lint
npm test
npm run build
npm run check:secrets
```

`npm test` 使用隔離資料庫與模擬 AI 回應，涵蓋逐步生成、權限隔離、扣點退款、續作與刪除，不呼叫付費 AI。另有瀏覽器匯出、刪除互動與 HTTP 檢查腳本，執行條件見 [驗證文件](./OPERATIONS.md#驗證)。

正式站已實測影片生成、播放、MP4 下載、刪除與雲端素材清理；詳細範圍見 [驗收紀錄](./TASKS.md)。

---

## ✅ Git 工作流程與版本管理

### ✅ 主要分支（Main Branches）

| 分支名稱 | 功能說明                                         |
| -------- | ------------------------------------------------ |
| `main`   | 正式發佈分支（穩定、可部署至 Production）        |
| `dev`    | 保留既有開發歷史；不需另外配置預覽環境 |

---

### 🌿 功能性分支（Feature Branches）

| 分支類型   | 命名範例                                   |
| ---------- | ------------------------------------------ |
| 新功能     | `feat/authentication`, `feat/signup-form`  |
| 修 bug     | `fix/signin-redirect`, `fix/ui-bug-navbar` |
| 發佈前準備 | `release/v1.3.0`                           |
| 緊急修補   | `hotfix/crash-on-load`                     |

> 個人 side project 採簡單流程：本機測試通過後推送 `main`，由 Vercel 部署正式站。較大的功能可從 `main` 開分支，完成後合併回 `main`。

---

### 🔄 Pull Request 規則

- 使用功能分支時：功能分支 → `main`（本機驗證通過後合併）
- 每次 PR 建議使用清楚的標題與描述：
  - `feat: add user signup form`
  - `fix: correct redirect on login failure`

---

### 🏷️ 版本命名規則（Semantic Versioning）

格式：`vMAJOR.MINOR.PATCH`

| 類型  | 範例     | 使用時機                 |
| ----- | -------- | ------------------------ |
| Major | `v2.0.0` | 有破壞性變更或不相容版本 |
| Minor | `v1.2.0` | 新功能、不破壞原功能     |
| Patch | `v1.2.1` | 錯誤修正、小調整         |

#### 打 tag 流程：

```bash
git tag -a v1.2.0 -m "Release: sign-in UI + database setup"
git push origin v1.2.0
```
