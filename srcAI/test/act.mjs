//操作: node srcAI/test/act.mjs <風格> [mut]. 電腦與手機(觸控模擬): 換風格, 換時段, 課題, 年份, 接著讀, 隨手, 字級, 年份頁之層次, 搜尋, 目錄, 前後篇
import { STYLES, L, enc, wpw, ART as art, WEEK, style } from './common.mjs'


let [, , sk, mut] = process.argv, first = STYLES[0].k, other = STYLES.find((s) => s.k !== style(sk)).k
let b = await wpw.launchChromium(), er = [], bad = 0, n = 0, KS = ['self', 'mood', 'kin', 'love', 'work', 'body', 'aware', 'book']
let ok = (t, v, x = '') => { n++; if (!v) { bad++; console.log('失敗', sk, t, x) } }
let run = async (name, opt) => {
    let c = await b.newContext(opt), p = await c.newPage(), T = !!opt.hasTouch, t = (s) => `${name} ${s}`, hit = (l) => (T ? l.tap({ timeout: 4000 }) : l.click({ timeout: 4000 }))
    if (mut) await c.addInitScript(() => { let f = EventTarget.prototype.addEventListener; EventTarget.prototype.addEventListener = function (k) { if (!/click|scroll|pointer|focus|input/.test(k)) f.apply(this, arguments) } })
    let step = async (s, f) => { try { await f() } catch (e) { ok(t(s), false, String(e).slice(0, 160)) } }
    let nav = async (l) => { let u = p.url(); await hit(l); await p.waitForURL((v) => v.href !== u, { timeout: 5000 }).catch(() => 0); await p.waitForLoadState(); await p.waitForTimeout(200) }
    let go = async (u) => { await p.goto(L + u); await p.waitForTimeout(400) }, h1 = () => p.locator('h1').first().textContent(), at = (k) => p.evaluate((k) => document.documentElement.getAttribute('data-' + k), k), bg = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor)
    let skin = () => p.evaluate(() => [...document.styleSheets].map((s) => s.href || '').filter((h) => /css\/\w+\.css$/.test(h) && !h.endsWith('/site.css')).map((h) => h.match(/(\w+)\.css$/)[1]).join())
    p.on('console', (m) => ['error', 'warning'].includes(m.type()) && er.push(name + m.text())); p.on('pageerror', (e) => er.push(name + e))
    await go('index.html')
    await step('第一次來', async () => { ok(t('預設為第一套風格與夜晚'), await at('style') === first && await at('tone') === 'night' && await at('mode') === 'dark' && await skin() === first); ok(t('沒讀過時不出現接著讀'), !(await p.locator('[data-cont]').first().isVisible())) })
    await step('風格在課題左邊', async () => { let a = await p.locator('.top .sty').boundingBox(); ok(t('看得到風格鈕'), a && a.height >= 40 && (await p.locator('.top .sty').textContent()).includes('風格')); if (!T) { let k = await p.locator('.top a', { hasText: '課題' }).boundingBox(); ok(t('風格在課題左邊'), a.x + a.width <= k.x + 1) } })
    let openP = async () => { await hit(p.locator('.top .sty')); await p.waitForTimeout(250) }
    await step('風格面板', async () => {
        await openP(); let q = p.locator('#style'); ok(t('面板打開'), await q.isVisible() && await q.locator('.cards button').count() === STYLES.length && await q.locator('[data-t]').count() === 4)
        ok(t('縮圖有載入'), await q.locator('img').evaluateAll((v) => v.every((i) => i.complete && i.naturalWidth === 600))); let r = await q.boundingBox(); ok(t('面板在畫面內'), r.x >= 0 && r.y >= 0 && r.x + r.width <= opt.viewport.width && r.y + r.height <= opt.viewport.height + 1, JSON.stringify(r))
        for (let [a, z] of [[other, '換過去'], [sk, '換回來'], ...(sk === first ? [] : [[first, '再換'], [sk, '再換回']])]) { if (await at('style') === a) continue; await hit(q.locator(`[data-s=${a}]`)); await p.waitForTimeout(1500); ok(t(z), await at('style') === a && await skin() === a && await q.locator(`[data-s=${a}]`).getAttribute('aria-pressed') === 'true' && await q.locator('[aria-pressed=true][data-s]').count() === 1, await at('style') + await skin()) }
        if (await at('style') !== sk) { await hit(q.locator(`[data-s=${sk}]`)); await p.waitForTimeout(1500) }
        ok(t('換風格不動時段'), await at('tone') === 'night')
        for (let k of ['dawn', 'day', 'dusk', 'night']) { let b0 = await bg(); await hit(q.locator(`[data-t=${k}]`)); await p.waitForTimeout(950); ok(t('面板換時段 ' + k), await at('tone') === k && await at('mode') === (k === 'night' ? 'dark' : 'light') && await bg() !== b0 && (await q.locator('img').first().getAttribute('src')).includes('cover-' + k)) }
        await hit(q.locator('[data-act=close]')); await p.waitForTimeout(200); ok(t('面板關閉'), !(await q.isVisible())); await p.reload(); await p.waitForTimeout(400); ok(t('重開仍是所選風格'), await at('style') === sk && await skin() === sk)
    })
    await step('快速連點兩種風格', async () => { await openP(); await p.evaluate(([a, z]) => { document.querySelector(`#style [data-s=${a}]`).click(); document.querySelector(`#style [data-s=${z}]`).click() }, [other, sk]); await p.waitForTimeout(1500); ok(t('以最後點的為準'), await at('style') === sk && await skin() === sk && await p.evaluate(() => localStorage.getItem('style')) === sk, await at('style') + await skin()); await hit(p.locator('#style [data-act=close]')) })
    await step('首頁沒有時段鈕', async () => { await go('index.html'); ok(t('首頁沒有時段鈕'), await p.locator('main [data-t], main [data-tones]').count() === 0) })
    await step('面板不影響背後配色', async () => { let v = { clip: { x: 0, y: 60, width: T ? 300 : 420, height: 200 } }; await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600); /*字型載入後才拍*/ let a = await p.screenshot(v); await openP(); let z = await p.screenshot(v); ok(t('面板開啟後, 背後畫面不變'), a.equals(z), await p.evaluate(() => getComputedStyle(document.getElementById('style'), '::backdrop').backgroundColor)); T ? await p.touchscreen.tap(60, 120) : await p.mouse.click(60, 400); await p.waitForTimeout(200); ok(t('點面板外即關閉'), !(await p.locator('#style').isVisible())) })
    if (sk === 'luobi') await step('紅點換畫', async () => {
        let cur = () => p.evaluate(() => [document.querySelector('.lead').dataset.k, [...document.querySelectorAll('.tl a.on')].map((a) => a.dataset.k).join()].join('|'))
        if (!T) for (let k of KS) { await p.locator(`.tl a[data-k=${k}]`).hover(); await p.waitForTimeout(60); ok(t('換畫 ' + k), await cur() === k + '|' + k, await cur()) }
        else { await p.evaluate(() => scrollTo(0, 0)); let k0 = await cur(); await p.waitForTimeout(4600); ok(t('手機自己換畫'), await cur() !== k0) }
    })
    await step('課題 → 課題頁', async () => {
        await go('index.html'); ok(t('八個課題'), await p.locator('.tl a').count() === 8); await nav(p.locator('.tl a[href$="topic/love.html"]')); ok(t('課題頁'), (await h1()).includes('伴侶與感情'))
        let a = p.locator('main li a:has(b)').nth(3), w = await a.locator('b').first().textContent(); await nav(a); ok(t('課題頁 → 文章'), (await p.textContent('main')).includes(w.replace(/…$/, '').slice(0, 8)), w)
        await go('topic/kin.html'); let s = p.locator('details summary').nth(1); await hit(s); await p.waitForTimeout(120); ok(t('更早的文章展開'), await p.locator('details').nth(1).locator('li a').first().isVisible())
    })
    await step('這一週 → 文章', async () => { await go('index.html'); let a = p.locator('[data-week]').first(), w = await a.locator('b').first().textContent(); await nav(a); ok(t('這一週 → 文章'), (await p.textContent('main')).includes(w.replace(/…$/, '').slice(0, 8)), w) })
    await step('年份', async () => {
        await go('index.html'); let cs = p.locator('#years a'), m = await cs.count(); ok(t('年份下都是有底色的按鈕'), m >= 22 && await cs.evaluateAll((v) => v.every((a) => { let s = getComputedStyle(a), r = a.getBoundingClientRect(); return s.backgroundColor !== 'rgba(0, 0, 0, 0)' && parseFloat(s.borderRadius) >= 18 && r.height >= 38 && r.width > r.height })), m)
        let yr = async (w, i) => { let a = cs.filter({ hasText: w }).nth(i), y = await a.evaluate((e) => e.closest('li').querySelector('b').textContent.trim()); await nav(a); return y }, y1 = await yr('年度文', 3); ok(t('年份 → 年度文'), (await h1()).includes(y1), y1); let a = p.locator('main .ls a:has(b)').nth(2), w = await a.locator('b').first().textContent(); await nav(a); ok(t('年度清單 → 文章'), (await p.textContent('main')).includes(w.replace(/…$/, '').slice(0, 8)), w)
        await go('index.html'); let y2 = await yr('生活實戰', 1); ok(t('年份 → 生活實戰'), (await h1()).includes(y2) && (await p.textContent('.hd')).includes('生活實戰'), await h1())
    })
    await step('文章頁', async () => {
        await go(enc(art)); await hit(p.locator('.toc a').nth(2)); await p.waitForTimeout(700); let id = await p.locator('.toc a').nth(2).getAttribute('href'), y = await p.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().top), id); ok(t('小標題定位'), y >= 0 && y < 200, y)
        let v0 = +(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--p'))); await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight * .5)); await p.waitForTimeout(500); let v1 = +(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--p'))); ok(t('閱讀進度往前'), v1 > v0 && v1 > .3 && v1 < 1, v0 + ' ' + v1)
        //讀到一半換風格: 正在看的那一段留在原位
        let see = () => p.evaluate(() => { let e = [...document.querySelectorAll('.txt p')].find((v) => v.getBoundingClientRect().top >= 60); return [e.textContent.slice(0, 20), Math.round(e.getBoundingClientRect().top)] }), s0 = await see()
        await p.evaluate(() => document.querySelector('.sty').click()); await p.waitForTimeout(300); await hit(p.locator(`#style [data-s=${other}]`)); await p.waitForTimeout(1600); let s1 = await see(); ok(t('換風格仍在同一段'), await at('style') === other && s0[0] === s1[0] && Math.abs(s0[1] - s1[1]) <= 3, JSON.stringify([s0, s1])); await hit(p.locator(`#style [data-s=${sk}]`)); await p.waitForTimeout(1600); let s2 = await see(); ok(t('換回仍在同一段'), await at('style') === sk && s0[0] === s2[0], JSON.stringify([s0, s2])); await hit(p.locator('#style [data-act=close]'))
        let ti = await p.evaluate(() => document.title); await go('index.html'); let ct = p.locator('[data-cont]').first(); ok(t('首頁出現接著讀'), await ct.isVisible() && ti.includes((await ct.locator('[data-f=t]').textContent()).slice(0, 5)), ti + '/' + await ct.textContent())
        await nav(ct.locator('a').first()); await p.waitForTimeout(400); ok(t('接著讀回到原處'), p.url().includes(enc(art).split('/').pop()) && await p.evaluate(() => scrollY / document.documentElement.scrollHeight) > .3, p.url())
        await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200); let fz = () => p.locator('.txt p').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize)); let f0 = await fz(); await hit(p.locator('.fs [data-fs=l]')); let f1 = await fz(); await p.reload(); await p.waitForTimeout(300); ok(t('字級放大並記住'), f1 > f0 + 2 && await fz() === f1, f0 + ' ' + f1)
        ok(t('文章頁沒有日夜鈕'), await p.locator('[data-act=mode], .md').count() === 0); let tn = async (k) => { await p.evaluate(() => scrollTo(0, 0)); await hit(p.locator('.sty')); await p.waitForTimeout(300); await hit(p.locator('#style [data-t=' + k + ']')); await p.waitForTimeout(950); await hit(p.locator('#style [data-act=close]')) }; await tn('dusk'); ok(t('文章頁由面板換時段'), await at('tone') === 'dusk' && await at('mode') === 'light'); let b1 = await bg(); await p.reload(); await p.waitForTimeout(500); ok(t('時段記住'), await at('tone') === 'dusk' && await bg() === b1); await go('index.html'); ok(t('首頁也是同一時段'), await at('tone') === 'dusk'); await go(enc(art)); await tn('night'); ok(t('換回夜晚'), await at('mode') === 'dark' && await at('tone') === 'night')
    })
    await step('年份頁之層次', async () => {
        await go(enc(WEEK) + '/index.html'); await p.evaluate(() => document.fonts.ready); let v = await p.evaluate(() => { let f = (q) => { let e = document.querySelector(q), r = document.createRange(), c = getComputedStyle(e); r.selectNodeContents(e); return { x: r.getBoundingClientRect().left, z: parseFloat(c.fontSize), c: c.color } }; return { m: f('.mth h2'), b: f('.mth li b'), e: f('.mth .ex'), n: document.querySelectorAll('.mth').length, k: [...document.querySelectorAll('.mth')].every((s) => parseInt(s.querySelector('h2 small').textContent) === s.querySelectorAll('li').length) } })
        ok(t('文章比月份縮排'), v.b.x - v.m.x >= 18, JSON.stringify(v)); ok(t('標題比摘要大且顏色不同'), v.b.z >= v.e.z * 1.24 && v.b.c !== v.e.c, JSON.stringify(v)); ok(t('各月篇數相符'), v.n > 5 && v.k)
        if (sk === 'luobi' && !T) { await p.evaluate(() => scrollTo(0, 420)); await p.waitForTimeout(150); let y = await p.locator('.mth h2').first().evaluate((e) => e.getBoundingClientRect().top); ok(t('往下讀時月份停住'), y >= 30 && y <= 50, y) }
    })
    await step('隨手一篇', async () => { let us = new Set(); for (let i = 0; i < 3; i++) { await go('index.html'); await p.evaluate(() => { Math.random = () => .5 }); await nav(p.locator('main [data-act=rand]:visible').first()); us.add(p.url()) } ok(t('隨手一篇(3次不同)'), us.size === 3 && ![...us].some((u) => u.endsWith('index.html')), [...us].join(' ')) })
    await step('搜尋目錄前後篇', async () => {
        await go(enc(art)); await hit(p.locator('.top [data-act=find]')); await p.locator('#find input').fill('永慶'); await p.waitForTimeout(700); let m = await p.locator('#find li').count(); await nav(p.locator('#find li a').first()); ok(t('搜尋並打開'), m > 1 && (await p.textContent('main')).includes('永慶'), m)
        await hit(p.locator('.top [data-act=menu]')); await p.waitForTimeout(600); ok(t('目錄標出目前文章'), await p.locator('#menu [aria-current]').count() === 1); await hit(p.locator('#menu [data-act=close]')); await p.waitForTimeout(200)
        let u = p.url(); await nav(p.locator('.pn a').last()); let u2 = p.url(); await nav(p.locator('.pn a').first()); ok(t('下一篇, 上一篇'), u2 !== u && p.url() === u)
        await go(enc(art)); let a = p.locator('.nr a').first(); ok(t('相近文章'), await p.locator('.nr a').count() >= 2); await nav(a); ok(t('相近文章打開'), !p.url().includes(enc(art)))
        await nav(p.locator('.bd').first()); ok(t('站名 → 首頁'), p.url().endsWith('/index.html') && (await h1()).includes('讀書會'))
    })
    await c.close()
}
try { await Promise.all([run('電腦', { viewport: { width: 1440, height: 900 } }), run('手機', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })]) } catch (e) { bad++; console.log('中斷', String(e).slice(0, 400)) } finally { await b.close() }
console.log(sk, '操作', n, '失敗', bad, '主控台錯誤', er.length, er.slice(0, 3))
