//各版型共用之片段
import { blockHtml, esc } from '../content.mjs'


let NAME = '謝錦 文學與生命覺醒讀書會'
let MAIL = 'hsiehchin9999@gmail.com'
let FB = 'https://www.facebook.com/people/%E8%AC%9D%E9%8C%A6%E6%96%87%E5%AD%B8%E8%88%87%E7%94%9F%E5%91%BD%E8%A6%BA%E9%86%92%E8%AE%80%E6%9B%B8%E6%9C%83/100064916497570/'
let KIND = { week: '生活實戰', year: '年度文' }

let noNum = (t) => t.replace(/^[(（]?\d{1,2}\s*[.、．)）:：]\s*/, '').replace(/^[–—-]+\s*/, '')
let topics = (a) => a.subs.map(noNum).filter((t) => t && !/^[★☆*\-—–\s]+$/.test(t) && !/^\S{1,12}\s*\d{4}[/.]\d/.test(t))
let cut = (t, n) => t.length > n ? `${t.slice(0, n)}…` : t

//清單與卡片之主要文字: 題目每篇相同者(年度文, 部分實戰文)以作者為主
let lead = (a) => (a.kind === 'year' || a.generic) && a.author ? a.author : a.title || a.author
let detail = (a) => {
    let ts = topics(a)
    if (a.kind === 'week' && !a.generic) ts = ts.filter((t) => !t.includes(a.title) && !a.title.includes(t.replace(/[《》〈〉【】]/g, '')))
    return ts
}
//清單每筆之說明: 有小標題者列小標題, 否則取開頭一句
let sum = (a, n = 5, len = 34) => {
    let ds = a.kind === 'essay' ? [] : detail(a)
    if (!ds.length) return { ts: [], ex: a.excerpt && lead(a) !== '謝錦' ? cut(a.excerpt.replace(/^[–—-]+\s*/, ''), 62) : '' }
    return { ts: ds.slice(0, ds.length > n ? n - 1 : n).map((t) => cut(t, len)), more: ds.length > n ? `共 ${ds.length} 則` : '', ex: '' }
}

//關於謝錦之短介: 用他自己的話, 取自自述《「我」是怎樣的一個人》之五個小標題(我是…), 各連到該段. 不用他人所寫之介紹
let about = (site) => {
    let me = site.arts.find((a) => a.rel.startsWith('1.謝錦/2.'))
    let says = me.secs.map((s, i) => ({ t: s.sub, id: `s${i + 1}`, ex: (s.body.find((b) => b.text) || {}).text || '' })).filter((v) => /^我是/.test(v.t))
    if (says.length !== 5) throw new Error(`自述之「我是…」應有五句, 實得 ${says.length}`)
    return { me, says, bio: { excerpt: says.map((v) => v.t).join('') } }
}

let label = (a) => a.kind === 'week' && a.no ? `第 ${+a.no} 篇` : a.kind === 'year' && a.seq ? `第 ${a.seq} 篇` : ''

//預覽時於底部加切換列, 可直接換到別版之同一頁
//切換列分組: 讀者導向三版, 橫書四版, B版與其變化, 先前六版
let THEMES = { a: '長空', b: '書頁', c: '詩籤', d: '教室', e: '週曆', f: '閱覽室', b1: '橫書', b2: '書架', b3: '翻頁', b4: '自述', b5: '色牆', b6: '對話', g: '天光', h: '漣漪', i: '一點' }
let GROUPS = [['g', 'h', 'i'], ['b1', 'b4', 'b5', 'b6'], ['b', 'b1', 'b2', 'b3'], ['a', 'b', 'c', 'd', 'e', 'f']]
let swBar = (theme, root, url) => `<nav class="pvbar" aria-label="切換版型"><a class="pk" href="${root}../index.html">挑選頁</a>${GROUPS.find((v) => v.includes(theme)).map((k) => `<a href="${root}../${k}/${url}"${k === theme ? ' aria-current="true"' : ''}><b>${k.toUpperCase()}</b><span>${THEMES[k]}</span></a>`).join('')}<button type="button" onclick="document.body.classList.remove('pv')">收起</button></nav>`

//作者: 只合併大小寫, 全半形與標點不同者; 合寫者各算一篇
let people = (site) => {
    let m = new Map()
    site.arts.filter((a) => a.kind !== 'essay' && a.author).forEach((a) => {
        //同一週刊登兩位同學者, 第二位寫在篇內小標題之末
        let also = a.kind === 'year' ? a.subs.map((t) => (/\sBy\s*[:：]?\s*(\S.{0,14})$/i.exec(t) || [])[1]).filter((v) => v && !v.includes(a.author)) : []
        ;[...a.author.replace(/[【《].*$/, '').split(/[、&＆]/), ...also].map((v) => v.replace(/[「」]|\([A-Z]\)/g, '').trim()).filter((v) => v && v !== 'none').forEach((v) => {
            let k = v.normalize('NFKC').toLowerCase().replace(/[\s.]/g, '')
            let p = m.get(k) || { key: k, raw: {}, arts: [] }
            p.raw[v] = (p.raw[v] || 0) + 1
            p.arts.push(a)
            m.set(k, p)
        })
    })
    let ps = [...m.values()]
    ps.forEach((p) => {
        p.name = Object.keys(p.raw).sort((x, y) => p.raw[y] - p.raw[x])[0].normalize('NFKC')
        p.arts.sort((x, y) => x.parent.year - y.parent.year || (x.kind === y.kind ? (x.no || x.seq) - (y.no || y.seq) : x.kind < y.kind ? 1 : -1))
        p.last = p.arts.at(-1).parent.year
    })
    return ps.sort((x, y) => y.arts.length - x.arts.length)
}

let page = ({ theme, root, rel, url, preview, title, desc, fonts, skins, body, head = '', cls = '' }) => `<!DOCTYPE html>
<html lang="zh-Hant-TW" data-root="${root}"${skins ? ` data-style="${skins[0].k}" data-tone="dusk" data-mode="light"` : ''} data-rel="${esc(rel)}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title ? `${esc(title)} - ` : ''}${NAME}</title>
<meta name="description" content="${esc(desc).replace(/"/g, '&quot;')}">
<link rel="icon" href="${root}img/icon.jpg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${skins ? '' : `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${fonts}&display=swap">
`}<link rel="stylesheet" href="${root}css/site.css">
${skins ? `<script src="${root}js/style.js"></script><noscript><link rel="stylesheet" href="${root}css/${skins[0].k}.css"></noscript>
` : ''}${head}<script src="${root}js/site.js" defer></script>
</head>
<body class="${[skins ? '' : `t-${theme}`, cls, preview ? 'pv' : ''].filter(Boolean).join(' ')}">
${body}
${preview ? swBar(theme, root, url) : ''}
<dialog id="find" aria-label="找文章"><form class="dlg-top"><input type="search" aria-label="作者、題目或小標題" placeholder="作者、題目或小標題" autocomplete="off"><button type="button" class="dlg-x" data-act="close">關閉</button></form><p class="n"></p><ul></ul></dialog>
<dialog id="menu" aria-label="網站目錄"><div class="dlg-top"><b>網站目錄</b><button type="button" class="dlg-x" data-act="close">關閉</button></div><div class="tree">讀取中</div><div class="ct"><b>聯絡讀書會</b><a href="mailto:${MAIL}">${MAIL}</a><a href="${FB}" target="_blank" rel="noopener noreferrer">Facebook 粉絲專頁</a></div></dialog>
</body>
</html>
`

//麵包屑: 不含目前頁
let crumbs = (node, root) => {
    let ps = []
    for (let d = node.parent; d; d = d.parent) ps.unshift(d)
    return `<nav class="crumb" aria-label="所在位置">${ps.map((d) => `<a href="${root}${d.url}">${esc(d.label)}</a>`).join('<span> / </span>')}</nav>`
}

let fsCtl = () => '<div class="fs" role="group" aria-label="字級"><span class="sr">字級</span><button type="button" data-fs="s" aria-label="小" aria-pressed="false">字</button><button type="button" data-fs="m" aria-label="中" aria-pressed="true">字</button><button type="button" data-fs="l" aria-label="大" aria-pressed="false">字</button></div>'

let res = (r) => `<div class="re"><p><b class="who">${esc(r.who)}</b>${r.ps[0] ?? ''}</p>${r.ps.slice(1).map((p) => `<p>${p}</p>`).join('')}</div>`

let subHead = (s, i) => `<h2 id="s${i + 1}">${s.subHtml}</h2>`
let secBody = (s) => s.body.map(blockHtml).join('\n')

//篇內小標題之導覽, 兩個以上才有
let toc = (a) => {
    let ls = a.secs.map((s, i) => s.sub ? `<li><a href="#s${i + 1}">${esc(cut(s.sub, 40))}</a></li>` : '').filter(Boolean)
    return ls.length > 1 ? ls.join('') : ''
}

let children = (d) => ({
    arts: d.children.filter((c) => c.type === 'art'),
    years: d.children.filter((c) => c.type === 'dir' && c.kind === 'year').sort((x, y) => y.year - x.year),
    weeks: d.children.filter((c) => c.type === 'dir' && c.kind === 'week').sort((x, y) => y.year - x.year),
    dirs: d.children.filter((c) => c.type === 'dir' && c.kind === 'essay'),
})

//這一週: 建置當天起往前兩週至最後一篇, 內嵌於首頁供讀者當天挑選
let weekly = (site, today) => {
    let from = new Date(today.getTime() - 15 * 864e5)
    let f = (d) => `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`
    let all = site.arts.filter((a) => a.date && a.kind !== 'essay').sort((x, y) => x.date < y.date ? -1 : 1)
    let pick = (k) => all.filter((a) => a.kind === k && a.date <= f(today)).pop() || all.filter((a) => a.kind === k).pop()
    let rows = all.filter((a) => a.date >= f(from) || a === pick('week') || a === pick('year')).map((a) => ({ k: a.kind, d: a.date, u: a.rel, who: a.author || '謝錦', no: label(a), top: a.kind === 'week' ? topics(a)[0] || a.title : a.title, ex: cut(a.excerpt, 56) }))
    let get = (k) => ({ ...rows.find((r) => r.u === pick(k).rel), url: pick(k).url })
    return { week: get('week'), year: get('year'), json: `<script type="application/json" id="weekly">${JSON.stringify(rows).replace(/</g, '\\u003c')}</script>` }
}


export { THEMES, people, NAME, MAIL, FB, KIND, noNum, topics, cut, lead, detail, sum, about, label, page, crumbs, fsCtl, res, subHead, secBody, toc, children, weekly, esc }
