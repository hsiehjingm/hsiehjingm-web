//畫各風格之圖, 輸出至 res/art/. 畫一次即可, 平時重產網站不必執行
//用法(於專案根目錄): node srcAI/art/paint.mjs <shanyue|luobi> [名稱,名稱…]
//需要 w-playwright, 本專案未安裝者由鄰近之「謝錦讀書會程式處理網站內容」取用
import fs from 'fs'
import path from 'path'
import { createRequire } from 'module'
import { pathToFileURL } from 'url'


let [, , set, only] = process.argv
let { default: list, code } = await import(`./${set}.scenes.mjs`)
let names = Object.keys(list).filter((k) => !only || only.split(',').includes(k)), fd = `./res/art/${set}`
fs.mkdirSync(fd, { recursive: true })
let wpw = (await import(pathToFileURL(createRequire(path.resolve('../謝錦讀書會程式處理網站內容/x.js')).resolve('w-playwright')).href)).default
let b = await wpw.launchChromium()
try {
    await Promise.all([...Array(5)].map(async () => {
        let p = await b.newPage()
        await p.setContent('<title>paint</title>')
        await p.addScriptTag({ content: code })
        while (names.length) {
            let k = names.shift(), t = Date.now(), [fn, q] = list[k]
            let s = await p.evaluate(async ([src, q]) => {
                let cv = await (0, eval)(`(${src})`)(), bl = await cv.convertToBlob({ type: 'image/webp', quality: q }), u = new Uint8Array(await bl.arrayBuffer()), r = ''
                for (let i = 0; i < u.length; i += 32768) r += String.fromCharCode(...u.subarray(i, i + 32768))
                return btoa(r)
            }, [fn.toString(), q || .82])
            fs.writeFileSync(`${fd}/${k}.webp`, Buffer.from(s, 'base64'))
            console.log(k, Math.round(s.length * .75 / 1024) + ' KB', Date.now() - t + ' ms')
        }
        await p.close()
    }))
}
finally { await b.close() }
