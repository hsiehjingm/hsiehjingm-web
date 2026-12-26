//讀者用之共用功能: 依處境找文章(課題), 閱讀時間, 相近文章, 日夜模式, 接著上次讀, 隨手一篇
import { NAME, KIND, topics, cut, lead, detail, label, MAIL, FB, children, esc } from './parts.mjs'
import { club } from './book.mjs'
import { seedOf } from './cover.mjs'


//課題以讀者之處境命名; 歸類為依內文用詞自動計算, 不含留言
let TOPICS = [
    ['self', '認識自己', '我是誰，我想要什麼', /做自己|自我|真實的?自己|面具|單純|我是誰|獨立|自由|認同|完整|本性|存在感/g],
    ['mood', '安頓情緒', '生氣、害怕、焦慮的時候', /生氣|憤怒|焦慮|恐懼|害怕|難過|委屈|壓力|悲傷|情緒|煩躁|不安|擔心|孤單|寂寞|罪惡感|自責|羞愧/g],
    ['kin', '父母與孩子', '和爸媽，和小孩之間', /孩子|兒子|女兒|小孩|媽媽|母親|爸爸|父親|爸媽|父母|婆婆|公公|家人|姊姊|妹妹|哥哥|弟弟|阿嬤|外婆|奶奶/g],
    ['love', '伴侶與感情', '相愛，爭吵，分開', /先生|老公|老婆|太太|男友|女友|男朋友|女朋友|婚姻|伴侶|愛情|戀愛|分手|離婚|結婚|丈夫|妻子|情人/g],
    ['work', '工作與人際', '同事、主管、朋友', /同事|主管|公司|老闆|客戶|工作|職場|上班|會議|業績|離職|部門|同仁|員工/g],
    ['body', '身體與告別', '生病，老去，失去', /生病|醫院|死亡|過世|去世|身體|疼痛|手術|癌|醫生|病人|往生|告別|憂鬱症|失眠/g],
    ['aware', '覺察與夢', '看見自己，夢與症狀', /覺察|覺醒|照見|看見自己|潛意識|夢境|作夢|做夢|夢見|夢到|症狀|洞見|意識|內在小孩/g],
    ['book', '讀書與文學', '從一本書、一首詩開始', /小說|文學|老子|道德經|紅樓夢|詩|電影|作者|莊子|閱讀|劇本|故事|古典|禪|公案/g],
]
let TN = Object.fromEntries(TOPICS.map((t) => [t[0], t[1]]))

let seen = new WeakSet()
let prep = (site) => {
    if (seen.has(site)) return site
    seen.add(site)
    let rows = site.arts.map((a) => {
        let body = a.secs.map((s) => s.body.map((b) => b.text || '').join('\n')).join('\n'), subs = a.subs.join('\n')
        a.chars = body.replace(/\s+/g, '').length + a.secs.reduce((n, s) => n + s.res.reduce((m, r) => m + r.ps.join('').replace(/<[^>]*>|\s+/g, '').length, 0), 0)
        a.min = Math.max(1, Math.round(a.chars / 420))
        a.who = [...new Set(a.secs.flatMap((s) => s.res.map((r) => r.who)))].filter((v) => v && v !== a.author)
        a.seed = seedOf(a.rel)
        let n = (t, re) => (t.match(re) || []).length
        return TOPICS.map((t) => n(body, t[3]) + 3 * n(subs, t[3]) + 5 * n(a.title, t[3]))
    })
    let avg = TOPICS.map((_, i) => rows.reduce((n, r) => n + r[i], 0) / rows.length)
    site.arts.forEach((a, i) => {
        let v = rows[i].map((x, j) => x / Math.sqrt(avg[j] + 1)), m = Math.max(...v), j = v.indexOf(m), len = Math.hypot(...v) || 1
        a.topic = rows[i][j] >= 2 ? TOPICS[j][0] : 'none'
        a.vec = v.map((x) => x / len)
    })
    site.topics = Object.fromEntries(TOPICS.map((t) => [t[0], site.arts.filter((a) => a.topic === t[0]).sort(newer)]))
    return site
}
let yearOf = (a) => a.date ? +a.date.slice(0, 4) : a.parent.year || 0
let newer = (x, y) => (y.parent.year || 0) - (x.parent.year || 0) || (x.date < y.date ? 1 : x.date > y.date ? -1 : 0) || (y.no || y.seq || 0) - (x.no || x.seq || 0)

let first = (t, n = 60) => { let s = (t || '').replace(/^[–—-]+\s*/, ''), m = new RegExp(`^.{6,${n}}?[。？！?!]`).exec(s); return m ? m[0] : cut(s, n - 4) }
let plain = (t) => t.replace(/[\s「」《》〈〉【】]/g, '')
//清單與卡片: 每篇一個看得出差別之標題. 年度文與部分實戰文之題目每篇相同, 改取第一個小標題或開頭一句
let brief = (a, n = 30) => {
    let ts = a.kind === 'essay' ? [] : detail(a).filter((t) => a.kind !== 'year' || !(/\sBy\b/i.test(t) || plain(t).startsWith(plain(a.title).slice(0, 6)))), by = a.author || (a.kind === 'essay' ? '' : '謝錦')
    let own = a.kind === 'essay' ? a.title : lead(a) !== a.author ? lead(a) : ''
    let t = own || ts[0] || first(a.excerpt, 34) || a.title, rest = own ? ts : ts.slice(1)
    return {
        by, title: cut(t, n), rest: rest.slice(0, 3).map((v) => cut(v, 24)),
        ex: a.excerpt && !a.excerpt.startsWith(t.replace(/…$/, '')) ? cut(a.excerpt.replace(/^[–—-]+\s*/, ''), 64) : '',
        where: a.kind === 'essay' ? a.parent.label : `${a.parent.year} ${KIND[a.kind]}`, no: label(a), time: `${a.min} 分鐘`, re: a.who.length ? `${a.who.length} 人回應` : '',
    }
}
//文章頁之大標與其下一行. 題目每篇相同者以作者為大標, 讀者才分得出是哪一篇
let heads = (a) => {
    let by = a.author || (a.kind === 'essay' ? '' : '謝錦')
    return a.kind !== 'essay' && lead(a) === a.author ? [a.author, a.title] : [a.title || a.author, a.title ? by : '']
}
//相近文章: 用詞分布最接近之12篇中, 依本篇固定取幾篇, 作者不重複
let near = (a, site, n = 3) => {
    let c = site.arts.filter((b) => b !== a && b !== a.next && b !== a.prev && b.kind !== 'essay' && b.author !== a.author && (a.topic === 'none' || b.topic === a.topic))
        .map((b) => [b, b.vec.reduce((s, v, i) => s + v * a.vec[i], 0) + (b.parent.year || 0) * 2e-4]).sort((x, y) => y[1] - x[1]).slice(0, 12).map((v) => v[0])
    let r = [], k = a.seed
    while (c.length && r.length < n) { let b = c.splice(k % c.length, 1)[0]; k = (k * 31 + 7) >>> 0; if (!r.some((v) => v.author === b.author)) r.push(b) }
    return r
}

let HEAD = `<script>try{document.documentElement.setAttribute('data-mode',localStorage.getItem('mode')||'light')}catch(e){}</script>`
let topicUrl = (k) => `topic/${k}.html`
let modeBtn = '<button type="button" class="md" data-act="mode">夜間</button>'

//頁尾: 只放需要之資訊, 不做招生
let foot = (site, root) => {
    let how = site.arts.find((a) => a.rel.includes('如何申請進')), c = club(site)
    return `<footer class="foot"><div class="fi"><p class="fn">${NAME.replace('謝錦 ', '')}</p><p class="fd">一群人每週寫下生活裡的事，彼此讀，彼此回應。</p></div>
<ul><li><b>讀文章</b></li><li><a href="${root}index.html#topics">依課題</a></li><li><a href="${root}index.html#years">依年份</a></li><li><button type="button" data-act="rand">隨手一篇</button></li></ul>
<ul><li><b>認識讀書會</b></li>${site.root.children.map((d) => `<li><a href="${root}${d.url}">${esc(d.label)}</a></li>`).join('')}</ul>
<ul><li><b>聯絡</b></li><li><a href="${root}${how.url}">如何參加</a></li><li><a href="mailto:${MAIL}">${MAIL}</a></li><li><a href="${FB}" target="_blank" rel="noopener noreferrer">Facebook 粉絲專頁</a></li></ul></footer>`
}
let nav = (root) => `<nav aria-label="主要"><a href="${root}index.html#topics">課題</a><a href="${root}index.html#years">年份</a><button type="button" data-act="find">搜尋</button><button type="button" data-act="menu">目錄</button></nav>`
let brand = '<b>文學與生命覺醒</b><b>讀書會</b>'

let js = `
//讀者功能: 日夜模式, 閱讀進度, 接著上次讀, 隨手一篇
;(function () {
    var X = window.XJ, D = document.documentElement, st = X.store, here = D.getAttribute('data-rel'), q = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)) }
    function face() { var dark = D.getAttribute('data-mode') === 'dark'; q('[data-act=mode]').forEach(function (b) { b.textContent = dark ? '日間' : '夜間'; b.setAttribute('aria-label', dark ? '換成日間' : '換成夜間') }) }
    X.setMode = function (m, keep) { D.setAttribute('data-mode', m); if (!keep) st.set('mode', m); face() }
    face()
    document.addEventListener('click', function (e) {
        var t = e.target.closest && e.target.closest('[data-act]'), k = t && t.getAttribute('data-act')
        if (k === 'mode') X.setMode(D.getAttribute('data-mode') === 'dark' ? 'light' : 'dark')
        if (k === 'rand') X.load().then(function (ix) { var h = (X.store.get('rand') || '').split(','), id = function (a) { return a[3] + '/' + a[2] }, ls = ix.arts.filter(function (a) { return (a[5] || a[4]) && h.indexOf(id(a)) < 0 }), a = ls[Math.floor(Math.random() * ls.length)]; /*最近60次不重複*/ X.store.set('rand', [id(a)].concat(h).slice(0, 60).join(',')); location.href = X.url(X.artRel(ix, a)) })
    })
    var txt = document.querySelector('.art .txt'), last = null
    try { last = JSON.parse(st.get('last') || 'null') } catch (e) { /*格式不符視為沒有*/ }
    if (txt) {
        var run = function () { var r = txt.getBoundingClientRect(), p = Math.max(0, Math.min(1, (innerHeight * .6 - r.top) / r.height)); D.style.setProperty('--p', p.toFixed(4)); return p }, tick = 0, name = document.title.split(' - ')[0]
        if (location.hash === '#cont' && last && last.u === here) { var go = function () { var r = txt.getBoundingClientRect(); scrollTo(0, scrollY + r.top + r.height * last.p - innerHeight * .6) }; go(); addEventListener('load', go) }
        addEventListener('scroll', function () { if (tick) return; tick = setTimeout(function () { tick = 0; var p = run(); if (p > .03) st.set('last', JSON.stringify({ u: here, t: name, p: p })) }, 60) }, { passive: true })
        run()
    }
    q('[data-cont]').forEach(function (el) {
        if (!last || !last.u || last.p < .04 || last.p > .95) return
        var a = el.querySelector('a') || el
        a.href = X.url(last.u) + '#cont'
        el.querySelector('[data-f=t]').textContent = last.t
        el.querySelector('[data-f=p]').textContent = '讀到 ' + Math.round(last.p * 100) + '%'
        el.hidden = false
    })
})()
`

//課題頁
let topicPages = (site, view) => { prep(site); return TOPICS.map(([k, name, hint]) => ({ rel: topicUrl(k), url: topicUrl(k), render: (root) => ({ title: name, desc: `${name}：${hint}，共 ${site.topics[k].length} 篇`, cls: 'dir tp', head: HEAD, ...view({ k, name, hint, arts: site.topics[k] }, root, site) }) })) }
//依年份分組, 新者在前
let byYear = (arts) => { let m = new Map(); arts.forEach((a) => { let y = a.parent.year || 0; m.set(y, [...(m.get(y) || []), a]) }); return [...m].sort((x, y) => y[0] - x[0]) }


export { newer, TOPICS, TN, prep, brief, heads, near, first, HEAD, topicUrl, modeBtn, foot, nav, brand, js, topicPages, byYear, yearOf, topics, children }
