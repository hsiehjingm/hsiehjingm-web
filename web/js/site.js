//各版型共用之互動: 搜尋, 目錄, 字級, 這一週, 清單篩選. 索引檔(index.js)於首次使用時才載入
(function () {
    var root = document.documentElement.getAttribute('data-root')
    var here = document.documentElement.getAttribute('data-rel')
    var $ = function (s, p) { return (p || document).querySelector(s) }
    var $$ = function (s, p) { return Array.prototype.slice.call((p || document).querySelectorAll(s)) }
    var esc = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') }
    var url = function (rel) { return root + rel.split('/').map(encodeURIComponent).join('/') }
    var store = { get: function (k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set: function (k, v) { try { localStorage.setItem(k, v) } catch (e) { /*隱私模式不可寫, 不影響閱讀*/ } } }

    //索引: DIRS [名稱, 路徑, 上層序, 篇數], ARTS [標題, 作者, 檔名, 目錄序, 流水號, 日期, 小標題]
    var wait
    function load() {
        if (window.SITE_INDEX) return Promise.resolve(window.SITE_INDEX)
        if (!wait) {
            wait = new Promise(function (ok, no) {
                var s = document.createElement('script')
                s.src = root + 'js/index.js'
                s.onload = function () { ok(window.SITE_INDEX) }
                s.onerror = function () { wait = null; no() }
                document.head.appendChild(s)
            })
        }
        return wait
    }
    function artRel(ix, a) { return ix.dirs[a[3]][1] + '/' + a[2] + '.html' }
    function place(ix, a) { var d = ix.dirs[a[3]], r = [d[0]]; while (d[2] > 0) { d = ix.dirs[d[2]]; r.unshift(d[0]) } return r.join(' / ') }

    //搜尋
    var find = $('#find'), input = $('#find input'), out = $('#find ul'), num = $('#find .n')
    function mark(t, ks) {
        var h = esc(t)
        ks.forEach(function (k) { if (k) h = h.replace(new RegExp(esc(k).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![^<]*>)', 'gi'), '<mark>$&</mark>') })
        return h
    }
    function run() {
        var q = input.value.trim(), ks = q.split(/\s+/).filter(Boolean)
        if (!ks.length) { out.innerHTML = ''; num.textContent = '可輸入作者、題目或小標題'; return }
        load().then(function (ix) {
            if (input.value.trim() !== q) return
            var rs = ix.arts.filter(function (a) { var t = (a[0] + ' ' + a[1] + ' ' + a[6] + ' ' + a[4]).toLowerCase(); return ks.every(function (k) { return t.indexOf(k.toLowerCase()) >= 0 }) })
            rs.sort(function (a, b) { var e = function (v) { return ks.some(function (k) { return v[1].toLowerCase() === k.toLowerCase() }) ? 0 : 1 }; return e(a) - e(b) || (a[5] < b[5] ? 1 : a[5] > b[5] ? -1 : 0) })
            num.textContent = rs.length ? '找到 ' + rs.length + ' 篇' + (rs.length > 100 ? '，列出前 100 篇' : '') : '沒有找到「' + q + '」，換個寫法試試'
            out.innerHTML = rs.slice(0, 100).map(function (a) {
                var hit = a[6].split('\n').filter(function (s) { return ks.some(function (k) { return s.toLowerCase().indexOf(k.toLowerCase()) >= 0 }) }).slice(0, 2)
                return '<li><a href="' + url(artRel(ix, a)) + '"><b>' + mark((a[1] ? a[1] + ' ' : '') + a[0], ks) + '</b><span>' + esc(place(ix, a)) + (a[4] ? ' 第 ' + a[4] + ' 篇' : '') + '</span>' + hit.map(function (s) { return '<span>' + mark(s, ks) + '</span>' }).join('') + '</a></li>'
            }).join('')
        }, function () { num.textContent = '索引讀取失敗，請重新整理後再試' })
    }
    function openFind(q) {
        if (q !== undefined) input.value = q
        if (!find.open) find.showModal()
        input.focus()
        run()
    }
    if (find) {
        input.addEventListener('input', run)
        $('#find form').addEventListener('submit', function (e) { e.preventDefault(); var a = $('a', out); if (a) location.href = a.href })
    }

    //目錄
    var menu = $('#menu'), built = false
    function build(ix) {
        var kids = {}
        ix.dirs.forEach(function (d, i) { if (i) (kids[d[2]] = kids[d[2]] || []).push({ d: i, s: d[4] }) })
        ix.arts.forEach(function (a) { (kids[a[3]] = kids[a[3]] || []).push({ a: a, s: a[7] }) })
        Object.keys(kids).forEach(function (k) { kids[k].sort(function (x, y) { return x.s - y.s }) })
        var arrow = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M4 1l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>'
        function list(i, box) {
            var ul = document.createElement('ul')
            kids[i].forEach(function (k) {
                var li = document.createElement('li')
                if (k.a) {
                    var rel = artRel(ix, k.a)
                    li.innerHTML = '<a href="' + url(rel) + '"' + (rel === here ? ' aria-current="page"' : '') + '>' + esc(k.a[8]) + '</a>'
                }
                else {
                    var d = ix.dirs[k.d], on = here === d[1] || here.indexOf(d[1] + '/') === 0
                    li.innerHTML = '<div><a href="' + url(d[1]) + '/index.html"' + (here === d[1] ? ' aria-current="page"' : '') + '>' + esc(d[0]) + '</a><button type="button" aria-expanded="false" aria-label="展開 ' + esc(d[0]) + '">' + arrow + '</button></div>'
                    var b = $('button', li), sub
                    var tog = function () { var o = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', o); if (o && !sub) sub = list(k.d, li); if (sub) sub.hidden = !o }
                    b.addEventListener('click', tog)
                    if (on) tog()
                }
                ul.appendChild(li)
            })
            box.appendChild(ul)
            return ul
        }
        list(0, $('.tree', menu))
    }
    function openMenu() {
        menu.showModal()
        load().then(function (ix) {
            if (!built) { built = true; $('.tree', menu).innerHTML = ''; build(ix) }
            var c = $('[aria-current]', menu)
            if (c) menu.scrollTop = c.getBoundingClientRect().top - menu.getBoundingClientRect().top + menu.scrollTop - 200
        }, function () { $('.tree', menu).textContent = '目錄讀取失敗，請重新整理後再試' })
    }

    document.addEventListener('click', function (e) {
        var t = e.target.closest && e.target.closest('[data-act]')
        if (e.target.tagName === 'DIALOG') { e.target.close(); return }
        if (!t) return
        var k = t.getAttribute('data-act')
        if (k === 'find') openFind(t.getAttribute('data-q') || undefined)
        if (k === 'menu') openMenu()
        if (k === 'close') t.closest('dialog').close()
    })
    $$('form[data-find]').forEach(function (f) { f.addEventListener('submit', function (e) { e.preventDefault(); openFind($('input', f).value) }) })

    //字級
    var sizes = { s: '17px', m: '19px', l: '23px' }
    function setFs(k) { document.documentElement.style.setProperty('--fs', sizes[k]); $$('.fs button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-fs') === k) }) }
    setFs(sizes[store.get('fs')] ? store.get('fs') : 'm')
    $$('.fs button').forEach(function (b) { b.addEventListener('click', function () { setFs(b.getAttribute('data-fs')); store.set('fs', b.getAttribute('data-fs')) }) })

    //這一週: 依讀者當天日期, 取各類日期不晚於當天者之最後一篇
    var wk = $('#weekly')
    if (wk) {
        var n = new Date(), p2 = function (v) { return (v < 10 ? '0' : '') + v }, today = n.getFullYear() + '/' + p2(n.getMonth() + 1) + '/' + p2(n.getDate())
        var all = JSON.parse(wk.textContent)
        $$('[data-week]').forEach(function (el) {
            var a = all.filter(function (v) { return v.k === el.getAttribute('data-week') && v.d <= today }).pop()
            if (!a) return
            $$('[data-f]', el).forEach(function (x) { x.textContent = a[x.getAttribute('data-f')] || '' })
            $$('[data-href]', el).concat(el.hasAttribute('data-href') ? [el] : []).forEach(function (x) { x.setAttribute('href', url(a.u)) })
        })
    }

    //清單篩選
    $$('input[data-filter]').forEach(function (i) {
        var rows = $$(i.getAttribute('data-filter') + ' > li'), none = $('.none')
        i.addEventListener('input', function () {
            var q = i.value.trim().toLowerCase(), k = 0
            rows.forEach(function (r) { var ok = r.textContent.toLowerCase().indexOf(q) >= 0; r.hidden = !ok; if (ok) k++ })
            if (none) none.hidden = k > 0
        })
    })

    window.XJ = { load: load, url: url, artRel: artRel, place: place, esc: esc, store: store }
})()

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

//風格與時段: 面板, 切換, 記住選擇. 風格清單在 js/style.js, 增減風格不必改這裡
;(function () {
    var X = window.XJ, D = document.documentElement, S = window.STYLES, root = D.getAttribute('data-root'), st = X.store
    var TONES = [['dawn', '清晨'], ['day', '白天'], ['dusk', '黃昏'], ['night', '夜晚']], panel, want
    var q = function (s) { return [].slice.call(document.querySelectorAll(s)) }, at = function (n) { return D.getAttribute('data-' + n) }
    var img = function (k, f) { return root + 'img/' + k + '/' + f }

    //整頁過場: 換時段為淡入, 換風格為自點選處暈開. 不支援者直接換
    function turn(kind, e, fn) {
        if (!document.startViewTransition || document.hidden) { D.setAttribute('data-vt', kind); fn(); setTimeout(function () { D.removeAttribute('data-vt') }, 60); return }
        var r = e && e.getBoundingClientRect(), x = r ? r.left + r.width / 2 : innerWidth / 2, y = r ? r.top + r.height / 2 : 0
        D.style.setProperty('--vx', x + 'px'); D.style.setProperty('--vy', y + 'px'); D.style.setProperty('--vr', Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 'px')
        D.setAttribute('data-vt', kind)
        var end = function () { D.removeAttribute('data-vt') }
        document.startViewTransition(fn).finished.then(end, end)
    }
    function show() {
        q('[data-tones] button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-t') === at('tone')) })
        q('#style .cards button').forEach(function (b) { var k = b.getAttribute('data-s'); b.setAttribute('aria-pressed', k === at('style')); b.querySelector('img').src = img(k, 'cover-' + at('tone') + '.jpg') })
    }

    //時段
    X.setTone = function (t) {
        if (t === at('tone')) return
        st.set('tone', t)
        turn('tone', null, function () { D.setAttribute('data-tone', t); D.setAttribute('data-mode', t === 'night' ? 'dark' : 'light'); show() })
    }

    //換風格後, 讀者正在看的那一段仍留在原來的高度
    function hold() {
        if (scrollY < 80) return function () { scrollTo(0, 0) }
        //不取頁首與小標題清單: 有的風格將其固定於畫面, 不隨內文捲動
        var el = q('main h2, main p, main li').filter(function (v) { var r = v.getBoundingClientRect(); return r.height && r.top >= 60 && !v.closest('.hd, .toc') })[0]
        if (!el) return function () { }
        var y = el.getBoundingClientRect().top
        return function () { scrollTo(0, scrollY + el.getBoundingClientRect().top - y) }
    }
    X.setStyle = function (k, e) {
        var s = S.filter(function (v) { return v.k === k })[0]
        want = k
        if (!s || k === at('style')) return
        var l = document.createElement('link')
        l.rel = 'stylesheet'; l.media = 'not all'; l.href = root + 'css/' + k + '.css'
        l.onerror = function () { l.remove(); say('這個風格讀取失敗，請再按一次') }
        l.onload = function () {
            l.onload = null
            if (want !== k) { l.remove(); return }
            st.set('style', k)
            turn('style', e, function () {
                var back = hold(), old = document.getElementById('skin'), f = document.createElement('link')
                l.media = 'all'; l.id = 'skin'
                if (old) old.remove()
                f.rel = 'stylesheet'; f.href = 'https://fonts.googleapis.com/css2?' + s.f + '&display=swap'; document.head.appendChild(f)
                D.setAttribute('data-style', k); back(); show(); say('')
            })
        }
        document.head.appendChild(l)
    }
    function say(t) { var m = document.querySelector('#style .msg'); if (m) m.textContent = t }

    //先載入會用到的圖, 換過去時不會空一塊
    function warm(s, tones) {
        var hd = document.querySelector('.hd .pic'), ls = hd ? [hd.getAttribute('data-k')] : s.pre
        ls.forEach(function (f) { tones.forEach(function (t) { new Image().src = img(s.k, f.replace('{tone}', t) + '.webp') }) })
    }
    function open() {
        if (!panel) {
            panel = document.createElement('dialog'); panel.id = 'style'; panel.setAttribute('aria-label', '換風格')
            panel.innerHTML = '<div class="dlg-top"><b>換一種風格</b><button type="button" class="dlg-x" data-act="close">關閉</button></div><div class="cards">' + S.map(function (s) { return '<button type="button" data-s="' + s.k + '"><img src="' + img(s.k, 'cover-' + at('tone') + '.jpg') + '" alt="" width="500" height="313"><b>' + X.esc(s.n) + '</b><span>' + X.esc(s.d) + '</span></button>' }).join('') + '</div><div class="tones" data-tones role="group" aria-label="換時段"></div><p class="msg" aria-live="polite"></p>'
            document.body.appendChild(panel); fill()
            S.forEach(function (s) { if (s.k !== at('style')) warm(s, [at('tone')]) })
        }
        show(); panel.showModal()
    }
    function fill() { q('[data-tones]').forEach(function (b) { if (!b.firstChild) b.innerHTML = TONES.map(function (t) { return '<button type="button" data-t="' + t[0] + '">' + t[1] + '</button>' }).join('') }) }
    document.addEventListener('click', function (e) {
        var c = e.target.closest ? function (s) { return e.target.closest(s) } : function () { }, b
        if (c('[data-act=style]')) open()
        if ((b = c('[data-tones] button'))) X.setTone(b.getAttribute('data-t'))
        if ((b = c('#style .cards button'))) X.setStyle(b.getAttribute('data-s'), b)
    })
    fill(); show()

    //首頁: 讀者正在看哪個課題(data-k), 由風格決定怎麼呈現; 頁首在第一屏與其下可有不同樣子
    var lead = document.querySelector('.lead'), head = document.querySelector('.top')
    if (!lead) return
    var ls = q('.tl a'), held = false, n = 0
    function on(k) { lead.setAttribute('data-k', k); ls.forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-k') === k) }) }
    ls.forEach(function (a) { ['pointerenter', 'focus'].forEach(function (v) { a.addEventListener(v, function () { held = true; on(a.getAttribute('data-k')) }) }) })
    //沒有滑鼠之裝置: 自己慢慢換, 讀者碰過或捲走即停
    if (matchMedia('(hover: none)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(function () { if (!held && scrollY < innerHeight * .5 && !document.hidden) on(ls[++n % ls.length].getAttribute('data-k')) }, 4200)
    var f = function () { head.classList.toggle('on', scrollY < innerHeight * .6) }
    addEventListener('scroll', f, { passive: true }); f()
    addEventListener('load', function () { setTimeout(function () { S.forEach(function (s) { if (s.k === at('style')) warm(s, TONES.map(function (t) { return t[0] })) }) }, 1200) })
})()
