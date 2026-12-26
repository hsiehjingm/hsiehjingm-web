//由pages產生靜態網站: node srcAI/buildSite.mjs web
//(挑選階段之其他版型: node srcAI/buildSite.mjs <版型> preview/<版型>)
import fs from 'fs'
import path from 'path'
import { pathToFileURL } from 'url'
import { readSite } from './content.mjs'
import { page } from './shared/parts.mjs'


let args = process.argv.slice(2), fdOut = args.pop(), theme = args[0] || 'site'
if (!/^(?:site|[a-z]\d?)$/.test(theme) || !fdOut) {
    throw new Error('用法: node srcAI/buildSite.mjs web')
}
if (!fs.existsSync('./srcAI/buildSite.mjs')) {
    throw new Error('請於專案根目錄執行')
}
if (!/^(?:web|preview\/(?:site|[a-z]\d?))$/.test(fdOut)) {
    throw new Error('輸出資料夾會先清空, 只能是 web 或 preview/<版型>')
}

let write = (rel, data) => {
    let fp = path.join(fdOut, rel)
    fs.mkdirSync(path.dirname(fp), { recursive: true })
    fs.writeFileSync(fp, data)
}

let t0 = Date.now()
let T = (await import(pathToFileURL(path.resolve(`./srcAI/themes/${theme}.mjs`)).href)).default

fs.rmSync(fdOut, { recursive: true, force: true })
let site = readSite('./pages', (fn, buf) => {
    let rel = `img/${fn}`
    if (!fs.existsSync(path.join(fdOut, rel))) write(rel, buf)
    return rel
})
site.today = new Date()

write('css/site.css', fs.readFileSync('./srcAI/shared/base.css', 'utf8') + (T.skins ? '' : fs.readFileSync(`./srcAI/themes/${theme}.css`, 'utf8')))
write('js/site.js', fs.readFileSync('./srcAI/shared/site.js', 'utf8') + (T.js || ''))
for (let fn of T.res || ['bg.jpg', 'xiejin.jpg', 'icon.jpg']) write(`img/${fn}`, fs.readFileSync(`./res/${fn}`))

//搜尋與目錄用之索引
let dirs = [site.root]
let walk = (d) => d.children.forEach((c, i) => { c.sort = i; if (c.type === 'dir') { c.id = dirs.length; dirs.push(c); walk(c) } })
site.root.id = 0
walk(site.root)
let menuName = (a) => a.kind === 'essay' ? a.title : [a.no || a.seq, a.kind === 'year' || a.generic ? a.author || a.title : [a.title, a.author].filter(Boolean).join(' ')].filter(Boolean).join(' ')
write('js/index.js', `window.SITE_INDEX=${JSON.stringify({
    dirs: dirs.map((d) => [d.kind === 'year' ? `${d.year} ${d.label}` : d.label, d.rel, d.parent ? d.parent.id : 0, d.count, d.sort || 0]),
    arts: site.arts.map((a) => [a.title, a.author, a.name, a.parent.id, a.no, a.date, a.subs.join('\n'), a.sort, menuName(a)]),
})}`)

let n = 0
let out = (rel, node, r) => {
    let root = '../'.repeat(rel.split('/').length - 1)
    write(rel, page({ theme, root, rel: node.rel, url: node.url, preview: fdOut !== 'web' && !T.skins, fonts: T.fonts, skins: T.skins, ...r(root) }))
    n++
}
site.root.url = 'index.html'
for (let [rel, data] of T.files ? T.files(site) : []) write(rel, data)
for (let p of T.pages ? T.pages(site) : []) out(p.rel, { rel: p.rel, url: p.url || 'index.html' }, p.render)
out('index.html', site.root, (root) => T.home(site, root))
for (let d of dirs.slice(1)) out(`${d.rel}/index.html`, d, (root) => T.dir(d, root, site))
for (let a of site.arts) out(a.rel, a, (root) => T.art(a, root, site))
console.log(`${theme}: ${n} 頁(文章 ${site.arts.length}), ${Date.now() - t0} ms => ${fdOut}`)
