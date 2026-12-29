# Semi Board

溫潤極簡的研討會／教學工作坊即時共創看板（Padlet 輕量替代方案）。  
A warm, editorial, real-time collaborative sticky-note board designed for seminars, workshops, and classrooms.

![Semi Board Hero](client/public/assets/hero-banner.png)

## 功能特色 / Features

- **掃碼免登入即時留言 / Zero-Login QR Code Join**：內建大螢幕投影模式 QR Code，與會者使用手機掃描即可立刻張貼便利貼，支援區網 IP 自訂網址方便本機測試。
- **雙版面模式 / Wall & Shelf Layouts**：支援自由瀑布牆（Wall）與多欄位分區（Shelf），可依研討會主題分欄（如：核心收穫 / 延伸提問 / 行動想法）。
- **Nano Banana 客製視覺設計 / Bespoke Morandi Editorial Visuals**：溫潤暖白棉紙質感底紋（`board-texture.png`）、極簡主視覺（`hero-banner.png`）、空白狀態插圖（`empty-board.png`）與品牌標誌（`brand-mark.png`），搭配六款莫蘭迪色系便利貼。
- **現場拍照與圖片上傳 / Image & Mobile Camera Upload**：瀏覽器端自動壓縮縮圖，適合手機現場拍照與專案分享。
- **即時同步與互動 / Real-Time SSE & Reactions**：透過 Server-Sent Events（SSE）即時推送新增、更新與刪除；內建四種互動回應（👍 ❤️ 💡 👏）。
- **主持人 PIN 控制台與匯出 / Host Controls & Export**：建立看板時自訂主持人 PIN（範例看板 `demo-seminar` 預設 PIN：`1234`），支援置頂、移欄、刪除、鎖定看板與匯出 Markdown (`.md`)／CSV (`.csv`，含 UTF-8 BOM 方便 Excel 開啟)。
- **雙語切換 / Bilingual UI**：內建繁體中文（預設）與英文介面切換。
- **雲端與本機雙儲存架構 / Dual Storage**：偵測到 Google Cloud 環境變數（`GOOGLE_CLOUD_PROJECT`、`K_SERVICE`、`FIRESTORE_EMULATOR_HOST`）或設定 `STORAGE_MODE=firestore` 時自動使用 **Cloud Firestore**；本機開發則自動切換為 **JSON 檔案持久化**（無需預先設定資料庫）。

## 本機開發與啟動 / Local Development

需求：Node.js 20+

```bash
npm install
npm run build
npm start
```

啟動後瀏覽 `http://localhost:8080`。

若要前後端分離熱重載開發，可分別開啟兩個終端機：

```bash
# Terminal 1 (API server on :8080)
npm run dev:server

# Terminal 2 (Vite dev server on :5173)
npm run dev:client
```

## 部署到 Google Cloud / Deploy to Google Cloud

### 方式一：Antigravity Remote Agent（最新 App Deploy）
1. 在 Antigravity 開啟 **Remote Agent** 對話並連接本 GitHub repo（`semi-board`）。
2. 請代理程式部署至 Google Cloud，連結 **Google Cloud: Antigravity Apps** 外掛即可取得 `.cloud.run` 網址與 Firestore 持久化資料庫。

### 方式二：Cloud Run CLI（`gcloud`）
```bash
gcloud run deploy semi-board \
  --source . \
  --region asia-east1 \
  --allow-unauthenticated \
  --set-env-vars STORAGE_MODE=firestore,SESSION_SECRET=$(openssl rand -hex 24)
```

> 提醒：使用 Cloud Firestore 前，請先於 GCP 專案建立 Firestore (Native mode) 資料庫，並確認 Cloud Run 服務帳號具備 Firestore 讀寫權限（如 `roles/datastore.user`）。

## 專案結構 / Project Structure

```
semi-board/
├── client/          # React 19 + Vite + Tailwind CSS v4 前端
│   └── public/assets/  # Nano Banana 生成之視覺素材
├── server/          # Express + SSE + Auth + Storage (Firestore / JSON)
├── shared/          # 前後端共用 TypeScript 型別
├── Dockerfile       # Google Cloud Run 多階段建置
└── .env.example     # 環境變數說明
```

## License

MIT
