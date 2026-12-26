//檢查產出之網站: node srcAI/checkSite.mjs <輸出資料夾>
//  1.每篇底稿之文字都在對應頁面內  2.站內連結與圖片都存在  3.沒有個人Facebook連結  4.沒有多餘頁面
import fs from 'fs'
import path from 'path'
import * as cheerio from 'cheerio'
import { readSite, squash } from './content.mjs'


let fd = process.argv[2]
if (!fd || !fs.existsSync(path.join(fd, 'index.html'))) {
    throw new Error('用法: node srcAI/checkSite.mjs <輸出資料夾>')
}
let errs = []
let bad = (t, m) => errs.push(`[${t}] ${m}`)

let files = fs.readdirSync(fd, { recursive: true, withFileTypes: true }).filter((v) => v.isFile()).map((v) => path.relative(fd, path.join(v.parentPath, v.name)).replace(/\\/g, '/'))
let has = new Set(files)
let bytes = files.reduce((n, f) => n + fs.statSync(path.join(fd, f)).size, 0)

//1.文字
let site = readSite('./pages', (fn) => `img/${fn}`)
let text = (h) => squash(cheerio.load(`<div>${h}</div>`)('div').text())
let nText = 0
for (let a of site.arts) {
    if (!has.has(a.rel)) { bad('缺頁', a.rel); continue }
    let $ = cheerio.load(fs.readFileSync(path.join(fd, a.rel), 'utf8'))
    let got = squash($('article.txt').text())
    let want = a.secs.map((s) => text((s.sub ? s.subHtml : '')) + s.body.map((b) => squash(b.text ?? '') || (b.rows ? '' : '')).join('') + s.res.map((r) => squash(r.who) + r.ps.map(text).join('')).join('')).join('')
    if (got.length < want.length * 0.999) bad('內文變少', `${a.rel} ${want.length} → ${got.length}`)
    if (a.author && !squash($('main').text()).includes(squash(a.author))) bad('缺作者', a.rel)
    nText += got.length
}

//2,3.連結
let nLink = 0
for (let f of files.filter((v) => v.endsWith('.html'))) {
    let h = fs.readFileSync(path.join(fd, f), 'utf8')
    for (let m of h.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
        let u = m[1].replace(/&amp;/g, '&')
        nLink++
        if (/facebook\.com|fb\.(?:com|me)|fb\.watch/i.test(u)) {
            if (!u.includes('/people/') || !u.includes('100064916497570')) bad('Facebook連結', `${f} ${u}`)
            continue
        }
        if (/^(?:https?:|mailto:|#|data:)/.test(u)) continue
        let t = path.posix.join(path.posix.dirname(f), decodeURIComponent(u.split('#')[0]))
        if (t.startsWith('../')) continue //預覽之切換列
        if (!has.has(t)) bad('連結失效', `${f} → ${u}`)
    }
}

//4.多餘
let ok = new Set(['index.html', 'people.html', ...site.arts.map((a) => a.rel)])
let walk = (d) => d.children.forEach((c) => { if (c.type === 'dir') { ok.add(`${c.rel}/index.html`); walk(c) } })
walk(site.root)
files.filter((v) => v.endsWith('.html') && !ok.has(v) && !/^topic\/[a-z]+\.html$/.test(v)).forEach((v) => bad('多餘頁面', v))

errs.slice(0, 30).forEach((v) => console.log(v))
console.log(`${files.length} 檔 ${(bytes / 1048576).toFixed(1)} MB, 文章 ${site.arts.length}, 內文 ${nText} 字, 連結 ${nLink}, 錯誤 ${errs.length}`)
process.exitCode = errs.length ? 1 : 0
