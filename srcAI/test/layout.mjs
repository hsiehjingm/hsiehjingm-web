//版面: node srcAI/test/layout.mjs <風格> [時段] [mut]. 21種視窗 x 9種頁, 取每段文字之實際範圍, 查重疊, 出界, 橫向溢出, 字太小, 按鈕太矮. mut為弄壞版, 應全部抓到
import { L, enc, wpw, ix, last, pick, ART, YEAR, WEEK, style, as } from './common.mjs'


let [, , sk, tn = 'night', mut] = process.argv, th = style(sk) + ' ' + tn
let pages = { 首頁: 'index.html', 年度: YEAR + '/index.html', 實戰年: WEEK + '/index.html', 課題: 'topic/aware.html', 觀點: last('6.觀點') + '/index.html', 二字作者: YEAR + '/002.html', 有留言: ART, 長題: pick((a) => a[0].length > 32), 觀點文: pick((a) => ix.dirs[a[3]][1].startsWith('6.觀點')) }
let sizes = [[320, 640], [360, 640], [390, 844], [430, 932], [461, 900], [600, 960], [701, 900], [768, 1024], [861, 1100], [900, 700], [961, 700], [1024, 768], [1181, 820], [1241, 800], [1280, 640], [1280, 720], [1366, 768], [1440, 900], [1536, 730], [1920, 1080], [2560, 1300]]
let q = Object.entries(pages), b = await wpw.launchChromium(), bad = [], n = 0, texts = 0
await Promise.all([0, 1, 2].map(async () => {
    while (q.length) {
        let [k, u] = q.shift(), p = await b.newPage({ viewport: { width: 1440, height: 900 } }); await as(p, sk, tn); await p.goto(L + enc(u)); if (await p.evaluate(() => document.documentElement.dataset.style + document.documentElement.dataset.tone) !== sk + tn) throw new Error('風格未套用'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500)
        for (let [w, h] of sizes) {
            await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(80)
            let r = await p.evaluate((mut) => {
                if (mut) { let e = document.querySelector('h1'); e.style.cssText = 'font-size:300px;height:30px;white-space:nowrap' }
                let o = [], L = [], W = document.documentElement.clientWidth, seen = 0, wk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), t, g = document.createRange()
                while ((t = wk.nextNode()) && seen < 900) {
                    if (!t.data.trim()) continue; let e = t.parentElement; if (e.closest('dialog,script,style,.pvbar,.sr')) continue
                    let cs = getComputedStyle(e); if (cs.visibility === 'hidden' || !e.checkVisibility({ opacityProperty: true })) continue
                    g.selectNodeContents(t); let rs = [...g.getClientRects()].filter((v) => v.width > 1); if (!rs.length) continue; seen++
                    let f = parseFloat(cs.fontSize), fx = !!e.closest('.top,.pg') , sk = !!e.closest('.stk,.toc,.side'), lb = t.data.trim().slice(0, 10)
                    if (f < 14.9) o.push(`字小 ${lb} ${f}`)
                    let sc = e.closest('.tabs'), cl = e.closest('.ex'), cr = cl && cl.getBoundingClientRect()
                    for (let v of rs) { if (cr && v.top > cr.bottom - 4) continue; if (!sc && (v.left < -2 || v.right > W + 14)) o.push(`出界 ${lb} ${Math.round(v.left)}~${Math.round(v.right)}`); let d = Math.max(0, (v.height - f) / 2); L.push({ e, lb, fx, sk, a: v.left, b: v.right, t: v.top + d, d: v.bottom - d }) }
                }
                L.sort((x, y) => x.t - y.t)
                for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length && L[j].t < L[i].d - 2; j++) { let x = L[i], y = L[j]; if (x.e === y.e || x.fx || y.fx || x.sk !== y.sk && getComputedStyle(x.e.closest('.stk,.toc ul') || y.e.closest('.stk,.toc ul') || document.body).position === 'sticky') continue; let m = Math.min(x.b, y.b) - Math.max(x.a, y.a); if (m > 3) o.push(`重疊 ${x.lb}/${y.lb}`) }
                if (document.documentElement.scrollWidth > W) o.push('橫向溢出 ' + (document.documentElement.scrollWidth - W))
                for (let e of document.querySelectorAll('button, .top a, .yr a, .sw a, .act a')) { let v = e.getBoundingClientRect(); if (v.width && !e.closest('dialog,.pvbar') && v.height < 37) o.push(`按鈕矮 ${e.textContent.trim().slice(0, 6)} ${Math.round(v.height)}`) }
                return { o: [...new Set(o)], seen }
            }, mut === 'mut'); n++; texts += r.seen; if (r.o.length) bad.push(`${w}x${h} ${k}: ${r.o.length}項 ${r.o.slice(0, 4).join(' | ')}`)
        }
        await p.close()
    }
})); await b.close(); console.log(`${th} 檢查 ${n} 格, 文字 ${texts} 段, 有問題 ${bad.length}`); console.log(bad.sort((x, y) => parseInt(x) - parseInt(y)).slice(0, 30).join('\n'))
