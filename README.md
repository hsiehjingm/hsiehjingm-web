# 謝錦 文學與生命覺醒讀書會 - 網站專案

本專案為「謝錦 文學與生命覺醒讀書會」的官方靜態網站原始碼。網站採用自製的靜態網站產生器 (Static Site Generator) 建置，將大量的 HTML 片段轉換為具備完整導覽功能的多頁式網站 (MPA)。

**網站網址**：[https://hsiehjingm.github.io/hsiehjingm-web/](https://hsiehjingm.github.io/hsiehjingm-web/)

## 🛠️ 技術核心

本專案不使用現成的框架（如 Hugo, Hexo），而是使用 Node.js 客製化開發建置腳本，以符合高度客製化的目錄結構需求。

- **核心語言**：Node.js (ES6 Modules)
- **建置工具**：自製腳本 (`srcAI/buildSite.mjs`)
- **樣式**：自行設計，不使用樣式框架；字型取自 Google Fonts
- **風格**：讀者可在頁首切換「山月」「落筆」兩種風格，以及清晨、白天、黃昏、夜晚四種時段
- **部署平台**：GitHub Pages (透過 GitHub Actions 自動部署)

## 📂 專案架構

- **`pages/`**：原始資料來源。包含數千個 HTML 片段，依照資料夾結構分類（如：1.謝錦, 2.著作...）。這些檔案僅包含內容部分，不含 `<head>` 或 `<body>`。
- **`srcAI/`**：核心建置程式碼。
    - `buildSite.mjs`：主建置腳本入口。
    - `content.mjs`：讀取 `pages/`，整理出標題、作者、日期、小標題、內文與留言。
    - `themes/site.mjs`：各種頁面的內容（首頁、單元、年份、課題、文章）。
    - `shared/`：共用的版面零件、課題分類、閱讀功能，以及風格與時段的切換。
    - `styles/`：每種風格一個樣式檔，登錄於 `index.mjs`；增加風格不必更動頁面。
    - `art/`：以程式繪製的插圖與風格縮圖，成品放在 `res/art/`。
    - `checkSite.mjs`、`test/`：檢查文章是否完整、連結是否有效，以及版面、操作、文字對比。
- **`g1.sync.mjs`、`src/`**：將整理好的文稿同步到 `pages/`。
- **`web/`**：(自動產生) 建置完成的靜態網站輸出目錄。此目錄即為最終發佈的網站內容。
- **`.github/workflows/deploy.yml`**：GitHub Actions 設定檔，負責自動將 `web/` 目錄部署至 GitHub Pages。

## 🚀 開發與建置流程

1.  **安裝依賴**
    ```bash
    npm install
    ```

2.  **執行建置**
    執行第一行後，程式會讀取 `pages/` 內容，並將完整網站生成至 `web/` 目錄；第二行檢查文章與連結，錯誤須為 0。
    ```bash
    node srcAI/buildSite.mjs web
    node srcAI/checkSite.mjs web
    ```

3.  **本地預覽**
    建置完成後，直接用瀏覽器開啟 `web/index.html` 即可，不需要伺服器。

## ⚙️ 自動部署

本專案已設定 **GitHub Actions**。
只要將程式碼 Push 到 `main` 分支，GitHub Actions 會自動偵測變更，並將 `web/` 資料夾的內容發佈到 GitHub Pages。

---
*© 謝錦 文學與生命覺醒讀書會*
