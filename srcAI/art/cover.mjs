//產生風格面板用之縮圖: 開啟已產出之首頁, 每套風格各拍四種時段, 存至 res/art/<風格>/cover-<時段>.jpg
//用法(於專案根目錄, 先產出網站): node srcAI/art/cover.mjs <網站資料夾> [風格,風格…]. 拍完再重產一次網站
import path from 'path'
import { createRequire } from 'module'
import { pathToFileURL } from 'url'
import STYLES from '../styles/index.mjs'


let [, , fd, only] = process.argv
if (!fd) throw new Error('用法: node srcAI/art/cover.mjs <網站資料夾> [風格,風格…]')
let wpw = (await import(pathToFileURL(createRequire(path.resolve('../謝錦讀書會程式處理網站內容/x.js')).resolve('w-playwright')).href)).default
let q = STYLES.filter((s) => !only || only.split(',').includes(s.k)).flatMap((s) => ['dawn', 'day', 'dusk', 'night'].map((t) => [s.k, t])), b = await wpw.launchChromium()
try {
    await Promise.all([...Array(4)].map(async () => {
        while (q.length) {
            let [k, t] = q.shift(), c = await b.newContext({ viewport: { width: 1200, height: 750 }, deviceScaleFactor: .5 }), p = await c.newPage()
            await p.addInitScript(([k, t]) => { localStorage.setItem('style', k); localStorage.setItem('tone', t) }, [k, t])
            await p.goto(pathToFileURL(path.resolve(fd, 'index.html')).href)
            await p.addStyleTag({ content: '.top{visibility:hidden!important}' })
            await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1200)
            await p.screenshot({ path: `./res/art/${k}/cover-${t}.jpg`, type: 'jpeg', quality: 84 })
            await c.close()
        }
    }))
}
finally { await b.close() }
