//檢查用之共用: 以本機檔案開啟 web/, 於專案根目錄執行
import fs from 'fs'
import path from 'path'
import { createRequire } from 'module'
import { pathToFileURL } from 'url'
import STYLES from '../styles/index.mjs'


let V = path.resolve('./web') + '/', L = pathToFileURL(V).href, enc = (p) => p.split('/').map(encodeURIComponent).join('/')
let wpw = (await import(pathToFileURL(createRequire(path.resolve('../謝錦讀書會程式處理網站內容/x.js')).resolve('w-playwright')).href)).default
let ix = JSON.parse(fs.readFileSync(V + 'js/index.js', 'utf8').slice('window.SITE_INDEX='.length))
let last = (t) => ix.dirs.filter((d) => d[1].includes(t)).pop()[1], pick = (f) => { let a = ix.arts.find(f); return ix.dirs[a[3]][1] + '/' + a[2] + '.html' }
//有小標題也有留言之文章, 固定用同一篇以便比較
let ART = '5.讀書會/6.課程落實生活實戰分享/6-12「課程落實生活實戰分享」2026/579.html', YEAR = last('彙整稿'), WEEK = last('/6-')
let style = (k) => { if (!STYLES.some((s) => s.k === k)) throw new Error('風格須為: ' + STYLES.map((s) => s.k).join(', ')); return k }
let as = (p, k, t) => p.addInitScript(([k, t]) => { localStorage.setItem('style', k); localStorage.setItem('tone', t) }, [k, t])

export { STYLES, L, enc, wpw, ix, last, pick, ART, YEAR, WEEK, style, as }
