# 沿途收藏 · Travel Journal

一本用手機讀的旅行手帖。打包時蓋下第一枚葉子章，旅途中從日期找路線、讀小故事、投票選餐廳，回家後把照片和共同花費放回旅程的每一天。

這是私人 GitHub 範本，內建一趟四人九天的關西示範旅行。示範年份為 2037，行程、航班、餐廳資訊及人物僅供排版與測試。資料庫從空白開始，沒有原站的帳目、私人照片、票券或登入名單。

## 用這個版型開一趟新旅行

1. 在 GitHub 選 **Use this template → Create a new repository**，輸入新旅程名稱並選 **Private**。請在新副本編輯，保留這份起始版。
2. 讓有權限的開發者或 AI 開啟副本，提供行程與想要的視覺風格。下方這段可以直接交給接手者。

> 先讀 README.md 和 AGENTS.md。保留四個章節、手機操作、照片與分帳功能。依我提供的資料，列出要改的景點、日期、成員、幣別和視覺元素。未確認的預約請標註待確認。請同時檢查前後端限制，用虛構資料驗證，完成後列出測試結果與仍待確認的部分。

3. 先在本機檢查九日範例，再替換內容。若要上線，請為新旅程建立自己的身分驗證、資料庫和檔案儲存空間。

## 在本機開啟

使用 Node.js 22.18 以上版本及 npm。在專案根目錄執行下列指令。

```sh
npm ci
npm run db:local
npm run dev
```

使用終端機顯示的本機網址，預設為 [localhost:5173](http://localhost:5173/)。`npm run db:local` 只會套用本機資料庫遷移。開發模式可透過頁面的登入連結模擬一位旅伴，四個分帳人名與登入身分分開管理。資料存放在本機的 `.wrangler/state/` 與瀏覽器，不會連回原站。

| 想改的地方 | 先讀這裡 |
| --- | --- |
| 網站名稱、封面、章節與照片出處 | [app/layout.tsx](app/layout.tsx)、[app/site-markup.ts](app/site-markup.ts) |
| 每日路線、地圖、住宿區域與小故事 | [public/data.js](public/data.js)、[public/app.js](public/app.js) |
| 倒數、行李清單與印章 | [public/prep.js](public/prep.js)、[public/prep.css](public/prep.css) |
| 顏色、字體、封面與插圖 | [public/styles.css](public/styles.css)、[public/images](public/images/) 與各章節 CSS |
| 照片、剪影、投票、記帳 | [public](public/)、[app/api](app/api/)、[worker](worker/) |

## 換行程時的限制

目前由 `public/data.js` 提供每日行程，版型以四人、兩組、九天及台幣和日圓為例。更換天數、人數或幣別時仍需調整部分程式及測試。[三天跨年行程](examples/next-trip/trip.json) 和 [兩種配色](examples/next-trip/themes/) 是下一版的資料格式提案，網站目前不會自動載入這些 JSON。

## 檢查與部署

```sh
npm test
npm run build
```

這個專案使用 Vinext、Vite、Cloudflare Workers、D1 與 R2。GitHub 負責版本管理。要提供多人同步功能，需另行部署 Worker、套用 [drizzle](drizzle/) 中的資料表結構，並綁定獨立的 `DB` 和 `BUCKET`。只發布靜態檔案無法提供共同帳本或相簿。

建置版預設移除外部的登入身分標頭。正式環境須先接好登入驗證，在可信任的入口移除訪客提供的身分標頭，再由入口寫入驗證結果，並禁止繞過入口存取。詳見 [AGENTS.md](AGENTS.md)。請勿將私人帳目、成員信箱、登入代號、票券或收據放在 Git 或 `public/` 中。
