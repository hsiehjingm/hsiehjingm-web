//對比: node srcAI/test/contrast.mjs <風格> [mut]. 四時段 x 4種頁 x 寬1440,390: 把字藏起來拍底圖, 以每段文字背後之像素算對比(大字3, 其餘4.5)
import { L, enc, wpw, ART, YEAR, style, as } from './common.mjs'


let [, , sk, mut] = process.argv, q = [], pages = { 首頁: 'index.html', 年度: YEAR + '/index.html', 課題: 'topic/kin.html', 文章: ART }; style(sk)
for (let t of ['dawn', 'day', 'dusk', 'night']) for (let k in pages) for (let w of [1440, 390]) q.push([t, k, w])
let b = await wpw.launchChromium(), out = [], n = 0, lo = 99
await Promise.all([0, 1, 2].map(async () => {
    let z = await b.newPage(); await z.goto('about:blank')
    while (q.length) {
        let [t, k, w] = q.shift(), c = await b.newContext({ viewport: { width: w, height: w > 700 ? 900 : 844 }, reducedMotion: 'reduce' }), p = await c.newPage()
        await as(p, sk, t); await p.goto(L + enc(pages[k])); await p.waitForTimeout(400)
        if (mut) await p.addStyleTag({ content: '.sub,.mt,small{color:#8a8a8a!important}' })
        let H = Math.min(6000, await p.evaluate(() => document.documentElement.scrollHeight)); await p.setViewportSize({ width: w, height: w > 700 ? 900 : 844 })
        for (let y = 0; y < Math.min(H, w > 700 ? 4500 : 5000); y += 780) {
            await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(90)
            let ls = await p.evaluate(() => { let o = [], wk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), t, g = document.createRange(); while ((t = wk.nextNode())) { if (!t.data.trim()) continue; let e = t.parentElement; if (e.closest('dialog,script,.sr') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue; let s = getComputedStyle(e); g.selectNodeContents(t); for (let r of g.getClientRects()) { let x = r.left + r.width / 2, yy = r.top + r.height / 2; if (r.width < 3 || r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth || r.top < 72 && !e.closest('.top') || e.closest('.top') && scrollY && scrollY < 800) continue; let h = document.elementFromPoint(x, yy); if (h && h !== e && !e.contains(h) && !h.contains(e)) continue; o.push({ x: r.left, y: r.top + r.height * .2, w: r.width, h: r.height * .6, c: s.color, f: parseFloat(s.fontSize), b: +s.fontWeight, s: t.data.trim().slice(0, 12), sh: s.textShadow !== 'none' }) } } return o })
            await p.evaluate(() => { let s = document.createElement('style'); s.id = 'hid'; s.textContent = '*{color:transparent!important;text-shadow:none!important;transition:none!important}'; document.head.append(s) }); let png = (await p.screenshot()).toString('base64'); await p.evaluate(() => document.getElementById('hid').remove())
            let rs = await z.evaluate(async ([png, ls]) => { let im = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), cv = new OffscreenCanvas(im.width, im.height), g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); let L = (r, g, b) => { let f = (v) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b) }
                let c1 = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true }); return ls.map((v) => { c1.clearRect(0, 0, 1, 1); c1.fillStyle = v.c; c1.fillRect(0, 0, 1, 1); let q = c1.getImageData(0, 0, 1, 1).data, a = L(q[0], q[1], q[2]), d = g.getImageData(v.x | 0, v.y | 0, Math.max(1, v.w | 0), Math.max(1, v.h | 0)).data, o = []; for (let i = 0; i < d.length; i += 4 * 3) { let e = L(d[i], d[i + 1], d[i + 2]); o.push((Math.max(a, e) + .05) / (Math.min(a, e) + .05)) } o.sort((x, y) => x - y); return o[o.length * .1 | 0] }) }, [png, ls])
            ls.forEach((v, i) => { n++; lo = Math.min(lo, rs[i]); let big = v.f >= 24 || v.f >= 18.6 && v.b >= 700, need = big ? 3 : 4.5; if (rs[i] < need) out.push([rs[i], `${rs[i].toFixed(1)}/${need} ${t} ${k} ${w} ${v.s} ${v.f}px${v.sh ? ' 有陰影' : ''}`]) })
        }
        await c.close()
    }
})); await b.close(); out.sort((a, b) => a[0] - b[0]); let u = [...new Set(out.map((v) => v[1]))]; console.log(`${sk} 對比 ${n} 段, 最低 ${lo.toFixed(2)}, 不足 ${u.length}`); console.log(u.slice(0, 26).join('\n'))
