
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
