//讀取pages, 整理成網站結構(目錄與文章). 文章去除Word排版樣式, 只留語意: 標題, 作者, 日期, 小標題, 內文, 留言
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import * as cheerio from 'cheerio'


let CJK = '[\\u2e80-\\u9fff\\uf900-\\ufaff\\ufe30-\\ufe4f\\uff00-\\uffef]'
let RE_WRAP = new RegExp(`(${CJK})[ \\t]*\\r?\\n\\s*(?=${CJK})`, 'g')
let GENERIC = /^謝錦「文學與生命覺醒讀書會[—-]+課程落實生活實戰分享」$/

let esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
let squash = (t) => t.replace(/\s+/g, '')
let tidy = (t) => t.replace(/\s+/g, ' ').trim()
let toUrl = (p) => p.split('/').map(encodeURIComponent).join('/')

let toColor = (v) => {
    if (/^(blue|#0000ff|#3333ff|#0000cc|#6622ff|#7030a0)$/i.test(v)) return 'b'
    if (/^(red|#ff0000|#ee0000|#c00000)$/i.test(v)) return 'r'
    return ''
}

//符號字型之字元, 沒有該字型之裝置會顯示成J, à等
let SYMS = { 'Wingdings|J': '☺', 'Wingdings|à': '→', 'Wingdings 3|"': '→' }

//Facebook外連包裝還原成真正之網址
let toHref = (u) => {
    let m = /^https?:\/\/l\.facebook\.com\/l\.php\?u=([^&]+)/.exec(u)
    if (!m) return u
    let r = decodeURIComponent(m[1])
    return /^https?%3a/i.test(r) ? decodeURIComponent(r) : r
}

let applyStyle = (s, style) => {
    let r = { ...s }
    for (let kv of (style || '').split(';')) {
        let i = kv.indexOf(':')
        if (i < 0) continue
        let k = kv.slice(0, i).trim().toLowerCase()
        let v = kv.slice(i + 1).trim()
        if (k === 'color') r.c = toColor(v)
        else if (k === 'font-size' && v.endsWith('pt')) r.sz = parseFloat(v)
        else if (k === 'font-family') {
            r.k = /^["']?(標楷體|DFKai|FangSong|KaiTi)/i.test(v)
            r.sym = /^["']?(Wingdings(?: \d)?)/.exec(v)?.[1] || ''
        }
        else if (k === 'font-weight') r.b = /bold|[6-9]00/.test(v)
    }
    return r
}

//展開成文字片段, 各帶自身格式
let toRuns = (el, s, ctx, out = []) => {
    for (let c of el.children || []) {
        if (c.type === 'text') {
            let t = c.data.replace(RE_WRAP, '$1').replace(/[ \t\r\n]+/g, ' ')
            if (s.sym) t = [...t].map((ch) => SYMS[`${s.sym}|${ch}`] || ch).join('')
            if (t) out.push({ ...s, t })
        }
        else if (c.type === 'tag') {
            let n = applyStyle(s, c.attribs.style)
            if (c.name === 'b' || c.name === 'strong') n.b = true
            else if (c.name === 'u') n.u = true
            else if (c.name === 'i' || c.name === 'em') n.i = true
            else if (c.name === 'sup') n.sup = true
            else if (c.name === 'a') {
                if (c.attribs.name) out.push({ ...n, raw: `<a id="${c.attribs.name}"></a>` })
                if (/^(https?:|mailto:|#)/.test(c.attribs.href || '')) n.href = toHref(c.attribs.href)
            }
            if (c.name === 'br') out.push({ ...n, raw: '<br>', br: true })
            else if (c.name === 'img') out.push({ ...n, raw: ctx.img(c.attribs.src || ''), img: true })
            else toRuns(c, n, ctx, out)
        }
    }
    return out
}

let runsToHtml = (runs, { plain = false } = {}) => {
    let key = (r) => r.raw ? '' : [r.href || '', !plain && r.b, r.u && !r.href, r.i, r.sup, !plain && r.c, !plain && r.k].join('|')
    let gs = []
    for (let r of runs) {
        let g = gs[gs.length - 1]
        if (!r.raw && g && !g.raw && (g.key === key(r) || (!r.t.trim() && !r.u && !g.u))) g.t += r.t
        else gs.push({ ...r, key: key(r) })
    }
    return gs.map((g) => {
        if (g.raw) return g.raw
        let h = esc(g.t)
        let cl = plain ? '' : [g.c && `c-${g.c}`, g.k && 'kai'].filter(Boolean).join(' ')
        if (cl) h = `<span class="${cl}">${h}</span>`
        if (g.b && !plain) h = `<b>${h}</b>`
        if (g.i) h = `<i>${h}</i>`
        if (g.sup) h = `<sup>${h}</sup>`
        if (g.u && !g.href) h = `<u>${h}</u>`
        if (g.href) h = `<a href="${esc(g.href).replace(/"/g, '&quot;')}"${/^http/.test(g.href) ? ' target="_blank" rel="noopener noreferrer"' : ''}>${h}</a>`
        return h
    }).join('')
}

let trimRuns = (runs) => {
    let rs = runs.map((r) => ({ ...r }))
    let lead = ''
    while (rs.length && !rs[0].raw) {
        let m = /^[\s\u3000]*/.exec(rs[0].t)[0]
        lead += m
        rs[0].t = rs[0].t.slice(m.length)
        if (rs[0].t) break
        rs.shift()
    }
    while (rs.length && (rs[rs.length - 1].br || !rs[rs.length - 1].raw)) {
        let r = rs[rs.length - 1]
        if (!r.br) {
            r.t = r.t.replace(/[\s\u3000]+$/, '')
            if (r.t) break
        }
        rs.pop()
    }
    return { rs, lead: (lead.match(/\u3000/g) || []).length >= 2 || (lead.match(/\u00a0/g) || []).length >= 4 }
}

let NUM = /^[(（]?(\d{1,2}|[一二三四五六七八九十]{1,3}|[A-Z])[.、．)）:：\s]/

let toPara = (el, ctx) => {
    let { rs, lead } = trimRuns(toRuns(el, { c: '', sz: 14, k: false, b: false }, ctx))
    let st = el.attribs.style || ''
    let pt = (k) => parseFloat(new RegExp(`(?:^|;)\\s*${k}:\\s*(-?[\\d.]+)pt`).exec(st)?.[1] || 0)
    let text = rs.map((r) => r.br ? '\n' : r.t || '').join('')
    let w = (f) => rs.reduce((n, r) => n + (r.t && f(r) ? squash(r.t).length : 0), 0)
    let n = w(() => true)
    let p = {
        type: 'p', rs, text: tidy(text), n,
        align: /text-align:\s*(center|right)/.exec(st)?.[1] || (/^(center|right)$/.exec(el.attribs.align || '')?.[1]) || '',
        indent: pt('text-indent') / 14 || (lead ? 2 : 0),
        img: rs.some((r) => r.img),
        bold: n > 0 && w((r) => r.b) === n,
        color: n > 0 && w((r) => r.c === 'r') / n > 0.9 ? 'r' : n > 0 && w((r) => r.c === 'b') / n > 0.9 ? 'b' : '',
        kai: n > 0 && w((r) => r.k) / n > 0.6,
        size: Math.max(0, ...rs.filter((r) => r.t && r.t.trim()).map((r) => r.sz)),
    }
    //留言者: 段首之藍色底線名字
    let i = 0
    let name = ''
    while (i < rs.length && rs[i].t && ((rs[i].u && rs[i].c === 'b') || !rs[i].t.trim())) name += rs[i++].t
    if (name.trim() && name.trim().length <= 24 && n > squash(name).length && !rs.slice(i).some((r) => r.u && r.c === 'b' && /[:：]/.test(r.t))) {
        p.who = tidy(name).replace(/\s*[:：]$/, '')
        p.rest = trimRuns(rs.slice(i).map((r) => ({ ...r }))).rs
        if (p.rest[0]?.t) p.rest[0].t = p.rest[0].t.replace(/^\s*[:：;；]\s*/, '')
    }
    p.sub = !p.who && !p.img && n > 0 && text.length <= 70 && p.align !== 'right' && !p.kai && ((p.bold && p.size >= 16) || (p.color !== '' && (p.bold || NUM.test(p.text)) && (NUM.test(p.text) || /^[《〈【]/.test(p.text) || p.size >= 14 && p.bold)))
    return p
}

let toBlocks = ($, el, ctx) => {
    let bs = []
    for (let c of el.children || []) {
        if (c.type === 'text' && c.data.trim()) bs.push(toPara({ children: [c], attribs: {} }, ctx))
        if (c.type !== 'tag') continue
        if (c.name === 'table') {
            let rows = $(c).find('tr').toArray().map((tr) => $(tr).children('td,th').toArray().map((td) => {
                let ps = ($(td).children('p').length ? $(td).children('p').toArray() : [td]).map((p) => toPara(p, ctx)).filter((p) => p.rs.length)
                return { html: ps.map((p) => runsToHtml(p.rs)).join('<br>'), text: ps.map((p) => p.text).join(' '), cs: +td.attribs.colspan || 1, rsp: +td.attribs.rowspan || 1 }
            }))
            bs.push({ type: 'table', rows, text: rows.flat().map((d) => d.text).join(' ') })
        }
        else if (c.name === 'p') bs.push(toPara(c, ctx))
        else bs.push(...toBlocks($, c, ctx))
    }
    return bs
}

let splitBy = (t) => {
    let m = /^(.*)\bby[\s\u3000]*(\S.*)$/i.exec(t)
    return m ? { title: m[1].trim(), author: m[2].trim() } : { title: t, author: '' }
}

//取出篇首之日期, 流水號, 題目, 作者; 回傳取用之段落數
let readHead = (kind, bs, a) => {
    let i = 0
    let skip = () => { while (bs[i] && bs[i].type === 'p' && !bs[i].rs.length) i++ }
    skip()
    let d = /^(\d+)\.\s*(\d{4}[/-]\d{2}[/-]\d{2})?$/.exec(bs[i]?.text || '')
    if (kind !== 'essay' && d) {
        a.seq = +d[1]
        a.date = (d[2] || '').replace(/-/g, '/')
        i++
        skip()
    }
    let isBig = (p) => p?.type === 'p' && p.n > 0 && p.size >= 16 && (p.bold || p.color === 'b') && !p.img
    if (kind === 'week' || kind === 'year') {
        let t = bs[i++].text
        while (kind === 'week' && isBig(bs[i]) && bs[i].size >= 18 && !NUM.test(bs[i].text)) t += bs[i++].text
        let m = kind === 'week' ? /^(\d{3})[\s.]*(.*)$/.exec(t) : null
        if (m) {
            a.no = m[1]
            t = m[2]
        }
        Object.assign(a, splitBy(t))
        a.generic = kind === 'week' && (!a.title || GENERIC.test(a.title))
        return i
    }
    if (!isBig(bs[i]) || bs[i].text.length > 60) return 0
    let ts = [bs[i++].text]
    while (isBig(bs[i]) && bs[i].align === 'center' && bs[i].text.length <= 40 && ts.length < 4) ts.push(bs[i++].text)
    a.heads = ts
    return i
}

let readArticle = (fp, rel, kind, ctx) => {
    let $ = cheerio.load(fs.readFileSync(fp, 'utf8'))
    let bs = toBlocks($, $('body')[0], ctx)
    let name = path.posix.basename(rel, '.html')
    let a = { type: 'art', kind, rel, url: toUrl(rel), name, title: '', author: '', date: '', no: '' }
    let nh = readHead(kind, bs, a)
    a.headText = bs.slice(0, nh).map((b) => b.text).join('')
    if (kind === 'essay') a.title = tidy(name.replace(/^\d+[.\-、]\s*/, '').replace(/\.+$/, ''))
    let norm = (v) => squash(v).replace(/^\d+/, '').replace(/[^\p{L}\p{N}]/gu, '')
    a.subtitle = (a.heads || []).filter((v) => !norm(a.title).includes(norm(v)) && !norm(v).includes(norm(a.title)) && ![...norm(v).replace(/\d/g, '')].every((c) => a.title.includes(c))).map((v) => v.replace(/^\d+[.\s]*/, '').replace(/^[–—-]+/, ''))
    bs = bs.slice(nh)

    //分節: 小標題, 內文, 留言
    let secs = [{ sub: '', body: [], res: [] }]
    let inRe = false
    for (let b of bs) {
        let s = secs[secs.length - 1]
        if (b.type === 'p' && !b.rs.length) {
            if (!inRe && s.body.length && s.body[s.body.length - 1].type !== 'gap') s.body.push({ type: 'gap' })
            continue
        }
        if (b.sub) {
            secs.push({ sub: b.text, subHtml: runsToHtml(b.rs, { plain: true }), color: b.color, body: [], res: [] })
            inRe = false
        }
        else if (b.who) {
            s.res.push({ who: b.who, raw: b.text, ps: b.rest.length ? [runsToHtml(b.rest, { plain: true })] : [] })
            inRe = true
        }
        else if (inRe && b.type === 'p' && b.kai) {
            let r = s.res[s.res.length - 1]
            r.raw += b.text
            r.ps.push(runsToHtml(b.rs, { plain: true }))
        }
        else {
            //留言之後又出現內文者另起一節, 以維持原順序
            if (s.res.length) secs.push(s = { sub: '', body: [], res: [] })
            inRe = false
            s.body.push(b)
        }
    }
    for (let s of secs) while (s.body.length && s.body[s.body.length - 1].type === 'gap') s.body.pop()
    a.secs = secs.filter((s) => s.sub || s.body.length || s.res.length)
    a.subs = a.secs.map((s) => s.sub).filter(Boolean)
    a.nRes = a.secs.reduce((n, s) => n + s.res.length, 0)
    //「名師簡介」為刊物編者所寫, 不取為摘要
    a.excerpt = a.secs.filter((s) => s.sub !== '名師簡介').flatMap((s) => s.body).filter((b) => b.type === 'p' && b.n > 12 && b.align !== 'right' && !/^謝錦\s*\d{4}/.test(b.text)).map((b) => b.text)[0] || ''
    a.chars = a.secs.reduce((n, s) => n + s.body.reduce((m, b) => m + (b.n || 0), 0), 0)
    return a
}

//文章各段轉html, 供各版型使用
let blockHtml = (b) => {
    if (b.type === 'gap') return '<p class="gap"></p>'
    if (b.type === 'table') return `<div class="tb"><table>${b.rows.map((r) => `<tr>${r.map((d) => `<td${d.cs > 1 ? ` colspan="${d.cs}"` : ''}${d.rsp > 1 ? ` rowspan="${d.rsp}"` : ''}>${d.html}</td>`).join('')}</tr>`).join('')}</table></div>`
    let cl = [b.align && `t-${b.align}`, b.img && 'fig', b.kai && 'kai'].filter(Boolean).join(' ')
    let id = b.align || b.img ? 0 : Math.round(Math.max(-6, Math.min(4, b.indent)) * 10) / 10
    let st = id > 0 ? `text-indent:${id}em` : id < 0 ? `padding-left:${-id}em;text-indent:${id}em` : ''
    let rs = b.kai ? b.rs.map((r) => ({ ...r, k: false })) : b.rs
    return `<p${cl ? ` class="${cl}"` : ''}${st ? ` style="${st}"` : ''}>${runsToHtml(rs)}</p>`
}

let RE_WEEK = /^\d+-\d+「課程落實生活實戰分享」(\d{4})$/
let RE_YEAR = /^(\d+)\.(.+)彙整稿$/

let dirLabel = (name) => {
    let m = RE_WEEK.exec(name)
    if (m) return { label: `${m[1]} 年`, full: `課程落實生活實戰分享 ${m[1]} 年`, kind: 'week', year: +m[1] }
    m = RE_YEAR.exec(name)
    if (m) return { label: m[2], full: m[2], kind: 'year', year: +m[1] + 2012 } //7號為2019年, 之後每年一號
    let t = name.replace(/^\d+[.\-]\s*/, '')
    return { label: t, full: t, kind: 'essay', year: 0 }
}

let collator = new Intl.Collator('zh-Hant', { numeric: true, sensitivity: 'base' })

//讀取整個pages; saveImg(檔名, 內容)用以輸出內嵌圖片, 回傳其相對於根目錄之路徑
let readSite = (fdPages, saveImg) => {
    let arts = []
    let walk = (rel, parent) => {
        let es = fs.readdirSync(path.join(fdPages, rel), { withFileTypes: true }).sort((x, y) => collator.compare(x.name, y.name))
        for (let e of es) {
            let r = rel ? `${rel}/${e.name}` : e.name
            if (e.isDirectory()) {
                let d = { type: 'dir', rel: r, url: `${toUrl(r)}/index.html`, name: e.name, ...dirLabel(e.name), parent, children: [], depth: parent.depth + 1 }
                walk(r, d)
                if (d.children.length) parent.children.push(d)
            }
            else if (e.name.endsWith('.html')) {
                let root = '../'.repeat(r.split('/').length - 1)
                let ctx = {
                    img: (src) => {
                        let m = /^data:image\/([\w+]+);base64,(.+)$/s.exec(src)
                        let buf
                        let ext
                        if (m) {
                            buf = Buffer.from(m[2], 'base64')
                            ext = m[1].replace('jpeg', 'jpg').replace('svg+xml', 'svg')
                        }
                        else {
                            //未內嵌者取自先前下載之快取img/<網址之base64>.<副檔名>
                            let key = Buffer.from(src).toString('base64')
                            let fn = fs.readdirSync('./img').find((v) => v.startsWith(`${key}.`) && !v.endsWith('.b64'))
                            if (!fn) throw new Error(`${r} 有未內嵌之圖片: ${src.slice(0, 80)}`)
                            buf = fs.readFileSync(`./img/${fn}`)
                            ext = path.extname(fn).slice(1)
                        }
                        let fn = `${crypto.createHash('md5').update(buf).digest('hex').slice(0, 12)}.${ext}`
                        return `<img src="${root}${saveImg(fn, buf)}" alt="" loading="lazy">`
                    },
                }
                let a = readArticle(path.join(fdPages, r), r, parent.kind, ctx)
                a.parent = parent
                parent.children.push(a)
                arts.push(a)
            }
        }
    }
    let root = { type: 'dir', rel: '', url: 'index.html', name: '', label: '首頁', full: '首頁', kind: 'essay', children: [], depth: 0, parent: null }
    walk('', root)
    let count = (d) => d.count = d.children.reduce((n, c) => n + (c.type === 'dir' ? count(c) : 1), 0)
    count(root)
    //前後篇: 同一目錄內
    let link = (d) => {
        let as = d.children.filter((c) => c.type === 'art')
        as.forEach((a, i) => { a.prev = as[i - 1]; a.next = as[i + 1] })
        d.children.filter((c) => c.type === 'dir').forEach(link)
    }
    link(root)
    return { root, arts }
}


export { readSite, blockHtml, esc, squash }
