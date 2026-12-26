//正式網站: 網頁只有一份, 外觀由 srcAI/styles/ 之各套風格決定, 故此處之標記不可為單一風格而寫
import fs from 'fs'
import { KIND, cut, fsCtl, secBody, toc, children, weekly, esc, label, crumbs } from '../shared/parts.mjs'
import { club, byMonth } from '../shared/book.mjs'
import { TOPICS, TN, prep, brief, near, heads, topicUrl, foot, brand, js as RJS, topicPages, byYear } from '../shared/reader.mjs'
import STYLES from '../styles/index.mjs'


let top = (root) => `<header class="top"><a class="bd" href="${root}index.html">${brand}</a><nav aria-label="主要"><button type="button" class="sty" data-act="style" aria-haspopup="dialog"><i aria-hidden="true"></i>風格</button><a href="${root}index.html#topics">課題</a><a href="${root}index.html#years">年份</a><button type="button" data-act="find">搜尋</button><button type="button" data-act="menu">目錄</button></nav></header>`
//課題之畫: 圖由風格之樣式檔依 data-k 給. 清單之小圖另給位置與大小, 同一張畫才不會張張相同
let pic = (k, cls = '', st = '') => `<i class="pic${cls && ` ${cls}`}" data-k="${k === 'none' ? 'self' : k}"${st && ` style="${st}"`}></i>`
let crop = (a) => `--x:${a.seed % 101}%;--y:${20 + (a.seed >>> 8) % 60}%;--z:${(1.05 + (a.seed >>> 16) % 70 / 100).toFixed(2)}`

let item = (a, root) => { let b = brief(a); return `<li><a href="${root}${a.url}">${pic(a.topic, 'th', crop(a))}<span class="tx"><b>${esc(b.title)}</b>${b.ex ? `<span class="ex">${esc(b.ex)}</span>` : ''}<small>${[b.by, b.time, b.re].filter(Boolean).map((v) => `<i>${esc(v)}</i>`).join('')}</small></span></a></li>` }
let row = (a, root) => { let b = brief(a, 26); return `<li><a href="${root}${a.url}"><b>${esc(b.title)}</b><small>${[b.by, b.time].filter(Boolean).map((v) => `<i>${esc(v)}</i>`).join('')}</small></a></li>` }
//歷年: 新者在前. --i 由舊到新之序, --n 最後之序, --l 0.34(最舊)~1(最新)
let years = (site, root, cur) => {
    let c = club(site), ys = [...new Set([...c.years, ...c.weeks].map((d) => d.year))].sort((x, y) => y - x), n = ys.length - 1
    let go = (d, t) => d ? `<a href="${root}${d.url}"${d === cur ? ' aria-current="page"' : ''}>${t}</a>` : ''
    return `<ol class="yr" style="--n:${n}">${ys.map((y, j) => `<li style="--i:${n - j};--l:${(.34 + .66 * (n - j) / n).toFixed(3)}"><b>${y}</b><span>${go(c.weeks.find((d) => d.year === y), '生活實戰')}${go(c.years.find((d) => d.year === y), '年度文')}</span></li>`).join('')}</ol>`
}

let home = (site, root) => {
    prep(site)
    let w = weekly(site, site.today)
    let wk = (k) => `<a data-week="${k}" data-href href="${root}${w[k].url}"><small>${KIND[k]}　<i data-f="d">${w[k].d}</i></small><b data-f="${k === 'week' ? 'top' : 'who'}">${esc(k === 'week' ? w[k].top : w[k].who)}</b><span data-f="ex">${esc(w[k].ex)}</span><em>讀這一篇</em></a>`
    return {
        title: '', desc: '文學與生命覺醒讀書會：一群人每週寫下生活裡的事，彼此讀，彼此回應。依你現在的處境找一篇來讀', cls: 'home',
        body: `${top(root)}
<main><div class="lead" data-k="self"><div class="scene" aria-hidden="true"><i></i></div>
<section class="op"><h1>文學與生命覺醒<br>讀書會</h1><p class="ask"><span class="dawn">天亮了。</span><span class="day">雲開了。</span><span class="dusk">天快暗了。</span><span class="night">月亮出來了。</span>坐一下，讀一篇別人走過的路。</p><p class="act"><a class="btn" href="#topics">挑一個課題</a><button type="button" class="btn2" data-act="rand">隨手讀一篇</button></p></section>
<section class="tp" id="topics"><h2>你現在，在哪裡？</h2><p class="sub">挑最靠近的一個課題，看看別人怎麼走過來。</p><ul class="tl">${TOPICS.map(([k, n, h], i) => `<li><a href="${root}${topicUrl(k)}" data-k="${k}"${i ? '' : ' class="on"'}>${pic(k)}<span><b>${n}</b><small>${h}</small></span></a></li>`).join('')}</ul></section>
</div>
<p class="cont" data-cont hidden><a href="#"><small>上次讀的</small><b data-f="t"></b><span data-f="p"></span><em>接著讀</em></a></p>
<section class="wk"><h2>這一週</h2><div>${wk('week')}${wk('year')}<button type="button" data-act="rand"><small>不知道讀什麼</small><b>隨手翻一篇</b></button></div></section>
<section class="ys" id="years"><h2>一年一年走來</h2><p class="sub">從 2015 年走到現在，每一年都留下了文章。</p>${years(site, root)}</section></main>
${foot(site, root)}${w.json}`,
    }
}

let KS = TOPICS.map((t) => t[0])
let more = (arts, root) => `<section class="old"><h2>更早的文章</h2>${byYear(arts).map(([y, ls]) => `<details><summary><b>${y || '其他'}</b><span>${ls.length} 篇</span></summary><ul class="rw">${ls.map((a) => row(a, root)).join('')}</ul></details>`).join('')}</section>`
let dir = (d, root, site) => {
    prep(site)
    let { arts, years: ys, weeks, dirs } = children(d), es = d.kind === 'essay'
    let k = es ? { 1: 'self', 2: 'book', 3: 'work', 4: 'love', 5: 'kin', 6: 'aware' }[parseInt(d.rel)] || 'book' : KS[d.year % 8]
    return {
        title: d.full, desc: `${d.full}，共 ${d.count} 篇`, cls: 'dir',
        body: `${top(root)}
<main><header class="hd">${pic(k)}<div class="ht">${crumbs(d, root)}<h1>${es ? esc(d.label) : d.year}</h1>${es ? '' : `<p class="sub">${esc(d.kind === 'week' ? '生活實戰' : d.label)}</p>`}<p class="mt">共 ${d.count} 篇</p></div></header>
<div class="ct">${dirs.length ? `<ul class="un">${dirs.map((c) => `<li><a href="${root}${c.url}"><b>${esc(c.label)}</b><small>${c.count} 篇</small></a></li>`).join('')}</ul>` : ''}${ys.length || weeks.length ? `<section class="ys">${years(site, root)}</section>` : ''}
${es ? (arts.length ? `<ul class="ls">${arts.map((a) => item(a, root)).join('')}</ul>` : '') : byMonth(arts).map(([m, ls]) => `<section class="mo mth"><h2>${m ? `<b>${m}</b> 月` : arts.some((a) => a.date) ? '其他' : '這一年'}<small>${ls.length} 篇</small></h2><ul class="ls">${ls.map((a) => item(a, root)).join('')}</ul></section>`).join('')}
${es ? '' : `<section class="ys"><h2>換一年</h2>${years(site, root, d)}</section>`}</div></main>
${foot(site, root)}`,
    }
}
let topic = ({ k, name, hint, arts }, root, site) => ({
    head: '',
    body: `${top(root)}
<main><header class="hd">${pic(k)}<div class="ht"><h1>${name}</h1><p class="sub">${hint}</p><p class="mt">共 ${arts.length} 篇</p></div></header>
<div class="ct"><section class="mo"><h2>近來的文章</h2><ul class="ls bare">${arts.slice(0, 16).map((a) => item(a, root)).join('')}</ul></section>
${more(arts.slice(16), root)}
<section class="sw"><h2>換一個課題</h2><p>${TOPICS.map((t) => `<a href="${root}${topicUrl(t[0])}"${t[0] === k ? ' aria-current="page"' : ''}>${t[1]}</a>`).join('')}</p></section></div></main>
${foot(site, root)}`,
})

let re = (r) => `<div class="re${r.who === '謝錦' ? ' xj' : ''}"><b class="who">${esc(r.who)}</b><div>${(r.ps.length ? r.ps : ['']).map((p) => `<p>${p}</p>`).join('')}</div></div>`
let art = (a, root, site) => {
    prep(site)
    let b = brief(a, 60), t = toc(a), ls = near(a, site), [h1, sub] = heads(a)
    let pn = (x, n) => x ? `<a href="${root}${x.url}"><small>${n}</small><b>${esc(brief(x, 28).title)}</b><span>${esc(brief(x).by)}</span></a>` : '<span></span>'
    return {
        title: [a.title, a.author].filter(Boolean).join(' '), desc: cut(a.excerpt || a.title, 110), cls: 'art',
        body: `${top(root)}<div class="pg" aria-hidden="true"><i></i></div>
<main><header class="hd">${pic(a.topic)}<div class="ht">${crumbs(a, root)}<h1>${esc(h1)}</h1>${sub ? `<p class="${sub === b.by ? 'au' : 'by'}">${esc(sub)}</p>` : ''}${a.subtitle.map((v) => `<p class="by">${esc(v)}</p>`).join('')}<p class="mt">${[a.kind !== 'essay' && label(a), a.date, `約 ${b.time}`, b.re].filter(Boolean).map((v) => `<span>${v}</span>`).join('')}${a.topic !== 'none' ? `<a href="${root}${topicUrl(a.topic)}">${TN[a.topic]}</a>` : ''}</p><div class="tool">${fsCtl()}</div></div></header>
<div class="bd2">${t ? `<nav class="toc" aria-label="這一篇的小標題"><ul>${t}</ul></nav>` : ''}
<article class="txt">${a.secs.map((s, i) => `<section>${s.sub ? `<h2 id="s${i + 1}">${s.subHtml}</h2>` : ''}${secBody(s)}${s.res.length ? `<aside aria-label="回應">${s.res.map(re).join('')}</aside>` : ''}</section>`).join('\n')}</article></div></main>
${ls.length ? `<section class="nr"><h2>也有人寫過相近的事</h2><ul class="ls">${ls.map((x) => item(x, root)).join('')}</ul></section>` : ''}
<nav class="pn" aria-label="前後篇">${pn(a.prev, '上一篇')}${pn(a.next, '下一篇')}</nav>
${foot(site, root)}`,
    }
}

//風格之樣式, 圖, 與頁首先執行之 style.js(在畫面出現前就決定風格與時段, 不會閃一下)
let files = () => {
    let r = [], reg = STYLES.map(({ k, n, d, f, pre }) => ({ k, n, d, f, pre }))
    for (let s of STYLES) {
        r.push([`css/${s.k}.css`, fs.readFileSync(`./srcAI/styles/${s.k}.css`, 'utf8')])
        for (let f of fs.readdirSync(`./res/art/${s.k}`)) r.push([`img/${s.k}/${f}`, fs.readFileSync(`./res/art/${s.k}/${f}`)])
        for (let f of s.use || []) r.push([`img/${s.k}/${f}`, fs.readFileSync(`./res/art/h/${f}`)])
    }
    return [...r, ['js/style.js', fs.readFileSync('./srcAI/shared/style-head.js', 'utf8').replace('/*STYLES*/[]', JSON.stringify(reg))]]
}

export default { skins: STYLES, res: ['icon.jpg'], home, dir, art, js: RJS + fs.readFileSync('./srcAI/shared/style.js', 'utf8'), files, pages: (site) => topicPages(site, topic) }
