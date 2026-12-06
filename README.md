# 🌟 Side Project: AI Short Video Generator

這是一個「AI 短影片生成平台」，使用者只需選擇主題、風格與長度，即可自動生成包含配音、字幕與圖片的影片。此平台運用多個 AI API 技術，結合 Remotion 進行影片合成，並支援線上播放。

> 2026 side project 版：請先閱讀 [操作與部署文件](./OPERATIONS.md) 及 [修復任務清單](./TASKS.md)。執行資料庫 migration 後，只需啟動 Next.js；建立影片頁面會逐步呼叫 API，MP4 在瀏覽器匯出，不需背景 Worker 或 Docker。

本專案整合前端介面與後端資料操作，並結合 UI/UX 設計，打造出使用者體驗良好、流程清晰的應用。

👉 [線上體驗請點此（Vercel 部署連結）](https://ai-vid-gen.vercel.app/)

👉 [點我查看操作影片](https://www.youtube.com/watch?v=LBcHnhYUzho)

本專案使用系統字體，建置不需要連線下載 Google Fonts。

## 💡 專案技術與工具

- 前端框架：Next.js（App Router）、React
- UI 元件：Tailwind CSS、shadcn/ui、Lucide Icons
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

---

## 🚀 開始使用

使用 Node.js 22.13 以上版本，依 `.env.example` 建立 `.env.local`，再執行：

```bash
npm ci
npm run db:migrate
npm run dev
```

打開瀏覽器前往 [http://localhost:3000](http://localhost:3000) 查看結果。

## ☁️ 使用 Vercel 部署

網站可部署至 Vercel，Production 使用 Firebase 保存素材；不用另外部署 Worker。生成與 MP4 匯出時保持分頁開啟，離開後可回到建立頁面接續已保存的生成步驟。必要與可刪除的環境變數請見 [操作與部署文件](./OPERATIONS.md)。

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
