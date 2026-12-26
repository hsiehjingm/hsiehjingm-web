import path from 'path'
import fs from 'fs'
import _ from 'lodash-es'
import * as cheerio from 'cheerio'
import kpm from './kpMapping.mjs'


let fdPages = './pages'

//題目前之流水號, 題目在第1段或第2段(前面有日期列者)
let getNo = (html) => {
    let $ = cheerio.load(html)
    let ts = $('p').slice(0, 2).toArray().map((el) => $(el).text().trim())
    return ts.map((t) => /^(\d{3})(?!\d)/.exec(t)?.[1]).find(Boolean)
}

//複製切分好之html至pages, 位置依kpMapping; 回傳[rel]
let copyHtmls = async(fdSrc) => {
    let rs = []
    _.each(kpm.kpAl, (to, from) => {
        let fd = path.join(fdSrc, from)
        let fns = fs.readdirSync(fd).filter((fn) => fn.endsWith('.html')).sort()
        if (fns.length === 0) {
            throw new Error(`${fd} 沒有html`)
        }
        _.each(fns, (fn) => {
            let html = fs.readFileSync(path.join(fd, fn), 'utf8')
            let name = fn
            if (from.includes('/實戰文/')) {
                let no = getNo(html)
                if (!no) {
                    throw new Error(`${from}/${fn} 取不到流水號`)
                }
                name = `${no}.html`
            }
            let rel = `${to}/${name}`
            if (rs.includes(rel)) {
                throw new Error(`${from}/${fn} 之流水號重複: ${name}`)
            }
            let fpTar = path.join(fdPages, rel)
            fs.mkdirSync(path.dirname(fpTar), { recursive: true })
            fs.writeFileSync(fpTar, html, 'utf8')
            rs.push(rel)
        })
    })
    return rs
}


export default copyHtmls
