//B版(書頁)各變化共用之片段
import { MAIL, FB, KIND, children, esc } from './parts.mjs'


//數字轉中文: 100以上逐位念(590 → 五九〇)
let D = '〇一二三四五六七八九'
let cn = (n) => n > 99 ? String(n).replace(/\d/g, (c) => D[c]) : n < 10 ? D[n] : `${n < 20 ? '' : D[Math.floor(n / 10)]}十${n % 10 ? D[n % 10] : ''}`

//讀書會單元: 歷年年度文與歷年生活實戰
let club = (site) => {
    let node = site.root.children.find((d) => d.name.startsWith('5.')), ch = children(node)
    let wk = ch.dirs.find((c) => children(c).weeks.length)
    return { node, years: ch.years, wk, weeks: children(wk).weeks }
}

//依月份分組: [[月, 篇], ...], 沒有日期者為0
let byMonth = (arts) => {
    let m = new Map()
    arts.forEach((a) => { let k = a.date ? +a.date.slice(5, 7) : 0; m.set(k, [...(m.get(k) || []), a]) })
    return [...m].sort((x, y) => x[0] - y[0])
}

let foot = (site, root) => `<footer class="foot"><p><b>想參加讀書會</b><a href="${root}${site.arts.find((a) => a.rel.includes('如何申請進')).url}">讀申請方式</a></p><p><a href="mailto:${MAIL}">${MAIL}</a><a href="${FB}" target="_blank" rel="noopener noreferrer">Facebook 粉絲專頁</a></p></footer>`

let brand = (root, cls) => `<header class="${cls}"><a href="${root}index.html"><b>謝錦</b><span>文學與生命覺醒讀書會</span></a><div><button type="button" data-act="find">搜尋</button><button type="button" data-act="menu">目錄</button></div></header>`

let who = (a) => a.author && a.kind !== 'essay' ? `<button type="button" class="same" data-act="find" data-q="${esc(a.author).replace(/"/g, '&quot;')}">找 ${esc(a.author)} 的其他文章</button>` : ''

let metaOf = (a, label) => [a.kind !== 'essay' && `${KIND[a.kind]} ${label(a)}`, a.date].filter(Boolean).join(' ')


export { cn, club, byMonth, foot, brand, who, metaOf }
