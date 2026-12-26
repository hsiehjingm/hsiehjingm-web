//網站之風格清單. 第一個為預設. 每套風格都用同一份網頁, 只換樣式檔與圖
//新增一套風格:
//  1. 於下方加一列  2. 寫 srcAI/styles/<k>.css  3. 圖放 res/art/<k>/  4. 重產後執行 node srcAI/art/cover.mjs <k> 產生面板之縮圖, 再重產一次
//  樣式檔須顧到四種時段(data-tone: dawn, day, dusk, night; 夜晚時 data-mode=dark)與手機寬度
//欄位: k 代號(檔名), n 名稱(兩個字), d 說明, f 字型(Google Fonts), pre 首頁先載入之圖({tone}代入時段), use 另外要用之共用圖
export default [
    { k: 'shanyue', n: '山月', d: '有山有湖，一幅畫是一個課題', f: 'family=Noto+Serif+TC:wght@400;600;700&family=Iansui', pre: ['{tone}'] },
    { k: 'luobi', n: '落筆', d: '一筆水墨，紅點是正在讀的你', f: 'family=Noto+Serif+TC:wght@300;500;700&family=Iansui', pre: ['self'], use: ['grain.webp'] },
]
