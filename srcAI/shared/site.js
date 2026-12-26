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
