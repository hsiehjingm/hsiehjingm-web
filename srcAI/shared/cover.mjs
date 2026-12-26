//H版 封面: 依主題定構圖, 依文章定變化, 有幾位回應就有幾圈漣漪. 建置與瀏覽器共用同一函數(以toString輸出), 故內部不可引用外部變數
let cover = function (k, seed, n, W) {
    W = W || 400
    var H = 300, s = seed >>> 0 || 1, id = 'c' + k + s.toString(36) + (W === 400 ? '' : 'w')
    var r = function (a, b) { s = (s * 1664525 + 1013904223) >>> 0; return a + (b - a) * (s / 4294967296) }
    var f = function (v) { return Math.round(v * 10) / 10 }
    var C = {
        self: ['#dfe8e0', '#f5ecd8', '#1f5560', '#e6a540', '#8fb9b1'], mood: ['#cfe0de', '#eef0e2', '#143f55', '#2f8088', '#e98d57'], kin: ['#f0d3ae', '#f9ead2', '#bf5138', '#eeb04a', '#2c5259'],
        love: ['#efc4b4', '#f9e2d2', '#c5483f', '#ec9f4c', '#36566a'], work: ['#cfe0cd', '#f0f1dd', '#28614f', '#e0a238', '#83b39c'], body: ['#cfc9c1', '#f0e4d3', '#3f3a37', '#c0633a', '#94a39b'],
        aware: ['#102c3a', '#2f6670', '#f3e6c0', '#7dbab0', '#e9ad4a'], book: ['#e6dcb8', '#f8f1dc', '#244752', '#cf9a3b', '#9fbda8'], none: ['#d9dfdc', '#f1f0ea', '#46585e', '#d6a75a', '#a9bab5']
    }[k] || []
    //同一主題另有兩組配色, 免得整頁同一個顏色
    var C2 = {
        self: [['#f3dcc0', '#fbeedb', '#7a3f36', '#d9663f', '#e3b08c'], ['#173943', '#2f6a70', '#0e2a33', '#f0c069', '#6fa8a0']], mood: [['#f4dcc6', '#fbefdf', '#5a3440', '#c4604d', '#eeb04a'], ['#15303d', '#33606a', '#0d2430', '#5fa3a0', '#efb765']], kin: [['#d8e5e0', '#f1f0e2', '#28565f', '#e98d57', '#8fb9b1'], ['#23464f', '#4b7a7d', '#f0c27a', '#d9663f', '#122f38']],
        love: [['#d9e4e2', '#f3efe2', '#2f6470', '#e58a6c', '#c5483f'], ['#4a2b38', '#93564f', '#f0a878', '#f6dcae', '#2c1d28']], work: [['#f3e2be', '#fbf3df', '#8a4b2f', '#c5483f', '#dba25f'], ['#1d3d3c', '#48776a', '#0f2b2b', '#efc266', '#86b59b']], body: [['#dbe4e2', '#f3efe4', '#2d4a55', '#d98a4a', '#8a9a94'], ['#2e3034', '#6a5a52', '#15171a', '#e89a5a', '#cbb59f']],
        aware: [['#3b2a3a', '#8a5452', '#fbe3b4', '#e59a6c', '#efc266'], ['#dfe8e2', '#f6eed8', '#e6a540', '#2f7a80', '#c5483f']], book: [['#d5e2dc', '#f0f0e2', '#7a3f36', '#dba03f', '#7fa89a'], ['#1c3a44', '#3f6d70', '#f0d9a0', '#e0a04a', '#8fc0b0']], none: [['#e6ddcf', '#f6f0e4', '#5a4a40', '#c08a5a', '#a9bab5']]
    }[k]
    var pk = (seed >>> 5) % 4; if (C2 && pk > 1) C = C2[(pk - 2) % C2.length]
    var defs = '', gid = 0
    //漸層填色: 由濃到淡, 使形體有光影
    var G = function (c, o1, o2, a) { var g = id + 'g' + gid++; a = a || [0, 0, 0, 1]; defs += '<linearGradient id="' + g + '" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + a[2] + '" y2="' + a[3] + '"><stop stop-color="' + c + '" stop-opacity="' + o1 + '"/><stop offset="1" stop-color="' + c + '" stop-opacity="' + o2 + '"/></linearGradient>'; return 'url(#' + g + ')' }
    var ci = function (x, y, rr, fill, ex) { return '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(rr) + '" fill="' + fill + '"' + (ex || '') + '/>' }
    var pa = function (d, fill, ex) { return '<path d="' + d + '" fill="' + fill + '"' + (ex || '') + '/>' }
    var wave = function (y, a, l, p, base) { var d = 'M-10 ' + f(y + Math.sin(p) * a), q = l / 4; for (var x = -10; x < W + l; x += q) { var y1 = y + Math.sin((x + q + 10) / l * 6.283 + p) * a, m = Math.cos((x + 10) / l * 6.283 + p) * a * 6.283 / l * q / 3, m2 = Math.cos((x + q + 10) / l * 6.283 + p) * a * 6.283 / l * q / 3, y0 = y + Math.sin((x + 10) / l * 6.283 + p) * a; d += 'C' + f(x + q / 3) + ' ' + f(y0 + m) + ' ' + f(x + q * 2 / 3) + ' ' + f(y1 - m2) + ' ' + f(x + q) + ' ' + f(y1) } return d + 'V' + (base || H + 10) + 'H-10Z' }
    var MX = ' style="mix-blend-mode:multiply"', cx = W * r(.36, .64), cy = H * r(.4, .54), b = '', i, x, y, R, t, w, side = r(0, 1) < .5 ? -1 : 1, two = r(0, 1) < (k === 'aware' ? .68 : .5)
    //半圓拱: 中心cx,cy 半徑R 線寬w
    var arch = function (x, y, R, w, fill, ex) { return pa('M' + f(x - R) + ' ' + f(y) + 'A' + f(R) + ' ' + f(R) + ' 0 0 1 ' + f(x + R) + ' ' + f(y) + 'H' + f(x + R - w) + 'A' + f(R - w) + ' ' + f(R - w) + ' 0 0 0 ' + f(x - R + w) + ' ' + f(y) + 'Z', fill, ex) }
    if (k === 'self' && two) {
        //山巔上之一點
        y = H * r(.3, .38); x = r(120, 165)
        b += ci(cx + side * r(60, 100), H * .3, r(34, 52), G(C[3], 1, .7)) + pa('M' + f(cx - x * 1.7) + ' 310L' + f(cx) + ' ' + f(y) + 'L' + f(cx + x * 1.7) + ' 310Z', G(C[4], .95, .35)) + pa('M' + f(cx) + ' ' + f(y) + 'L' + f(cx + x * 1.7) + ' 310H' + f(cx + r(-30, 40)) + 'Z', G(C[2], .95, .6)) + ci(cx, y - 9, 8, C[2])
        cy = y - 9
    }
    else if (k === 'mood' && two) {
        //雲帶間之太陽
        R = r(54, 74); cy = H * .46; b += ci(cx, cy, R, G(C[4], 1, .75))
        for (i = 0; i < 6; i++) { w = W * r(.34, .7); x = cx - w / 2 + r(-70, 70); y = cy - 34 + i * 34; b += '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="17" rx="8.5" fill="' + G(i % 2 ? C[2] : C[3], [.35, .5, .62, .72, .82, .92][i], [.12, .2, .3, .5, .6, .7][i], [0, 0, 1, 0]) + '"/>' }
    }
    else if (k === 'kin' && two) {
        //大拱護小拱
        cy = H * r(.78, .84); R = r(128, 150)
        b += arch(cx, cy, R, 34, G(C[2], 1, .75)) + arch(cx, cy, R - 44, 26, G(C[3], 1, .8)) + arch(cx + side * 8, cy, R - 86, R - 86, G(C[4], 1, .8)) + '<rect x="-5" y="' + f(cy) + '" width="' + (W + 10) + '" height="90" fill="' + G(C[4], .9, .6) + '"/>'
    }
    else if (k === 'love' && two) {
        //兩座相對之山與中間之光
        y = H * r(.7, .78); b += ci(cx, y - r(28, 60), r(38, 54), G(C[3], 1, .75))
        for (t = -1; t < 2; t += 2) { x = cx + t * r(104, 128); w = r(88, 124); b += pa('M' + f(x - w) + ' ' + f(y) + 'Q' + f(x - w * .3) + ' ' + f(y - r(150, 190)) + ' ' + f(x + w) + ' ' + f(y) + 'Z', G(t < 0 ? C[2] : C[4], .95, .62), MX) }
        b += '<rect x="-5" y="' + f(y) + '" width="' + (W + 10) + '" height="120" fill="' + G(C[4], .55, .15) + '"/>'; cy = y + 34
    }
    else if (k === 'body' && two) {
        //枝上剩下之幾片葉
        x = side < 0 ? -10 : W + 10; y = H * r(.5, .66)
        b += ci(W * (side < 0 ? .68 : .32), H * r(.34, .46), r(46, 66), G(C[3], 1, .6)); cx = W * (side < 0 ? .68 : .32); cy = H * .4
        b += '<path d="M' + x + ' ' + f(y + 60) + 'Q' + f(x - side * 150) + ' ' + f(y + 30) + ' ' + f(x - side * 330) + ' ' + f(y - 74) + 'M' + f(x - side * 150) + ' ' + f(y + 20) + 'Q' + f(x - side * 210) + ' ' + f(y - 40) + ' ' + f(x - side * 214) + ' ' + f(y - 106) + '" fill="none" stroke="' + C[2] + '" stroke-width="5" stroke-linecap="round"/>'
        for (i = 0; i < 6; i++) b += '<g transform="translate(' + f(x - side * (120 + i * 40)) + ' ' + f(y + 8 - i * 17 + (i % 2 ? 34 : -26)) + ') rotate(' + f(r(20, 160)) + ') scale(' + f(r(1.2, 1.9)) + ')">' + pa('M-15 0Q0 -11 15 0Q0 11 -15 0Z', i % 3 ? C[2] : C[3], ' opacity=".9"') + '</g>'
    }
    else if (k === 'aware' && two) {
        //由暗處升起之光
        cy = H * r(.66, .74); R = r(50, 66)
        for (i = 5; i > 0; i--) b += arch(cx, cy, R + i * 27, 14, G(C[3], .62 - i * .085, .1))
        b += arch(cx, cy, R, R, G(C[2], 1, .85)) + '<rect x="-5" y="' + f(cy) + '" width="' + (W + 10) + '" height="130" fill="' + G(C[0], 1, .8) + '"/>'
        for (i = 0; i < 4; i++) b += '<rect x="' + f(cx - R * (.86 - i * .2)) + '" y="' + f(cy + 12 + i * 15) + '" width="' + f(R * 2 * (.86 - i * .2)) + '" height="4" rx="2" fill="' + C[2] + '" opacity="' + f(.6 - i * .13) + '"/>'

    }
    else if (k === 'book' && two) {
        //一疊書頁與升起之月
        y = H * r(.78, .85); b += ci(cx + side * r(30, 80), H * r(.26, .36), r(36, 52), G(C[3], 1, .75))
        for (i = 0; i < 6; i++) { w = r(150, 220); b += '<rect x="' + f(cx - w / 2 + r(-16, 16)) + '" y="' + f(y - 22 - i * 21) + '" width="' + f(w) + '" height="' + f(r(14, 19)) + '" rx="2" fill="' + G([C[2], C[4], C[3], C[2], C[4], C[2]][i], 1, .72, [0, 0, 1, 0]) + '"/>' }
        b += '<rect x="-5" y="' + f(y) + '" width="' + (W + 10) + '" height="90" fill="' + G(C[4], .75, .4) + '"/>'; cy = H * .36
    }
    else if (k === 'work' && two) {
        //一階一階往上
        x = cx - side * 150; b += ci(cx + side * r(90, 130), H * r(.2, .27), r(24, 36), G(C[3], 1, .8))
        for (i = 0; i < 6; i++) { w = 58; b += '<rect x="' + f(cx - side * 190 + side * i * w - (side < 0 ? w : 0)) + '" y="' + f(H * .84 - i * 27) + '" width="' + (w + .6) + '" height="260" fill="' + G(i % 2 ? C[2] : C[4], .95, .5) + '"/>' }
        cx += side * 110; cy = H * .24
    }
    else if (k === 'self') {
        R = r(56, 82); y = H * r(.6, .68); cy = y - R * r(.55, 1.1)
        b += ci(cx, cy, R, G(C[3], 1, .75)) + pa(wave(y, r(2, 5), W * r(.8, 1.3), r(0, 6)), G(C[2], .95, .8))
        for (i = 0; i < 7; i++) b += '<rect x="' + f(cx - R * (1 - i * .11) + r(-8, 8)) + '" y="' + f(y + 13 + i * 14) + '" width="' + f(R * 2 * (1 - i * .11)) + '" height="' + f(5.5 - i * .5) + '" rx="3" fill="' + C[3] + '" opacity="' + f(.8 - i * .09) + '"/>'
        cy = y + 30
    }
    if (k === 'mood' && !two) {
        R = r(26, 44); x = W * (side < 0 ? r(.18, .34) : r(.66, .82)); b += ci(x, H * r(.2, .32), R, G(C[4], 1, .7))
        for (i = 0; i < 5; i++) b += pa(wave(H * (.4 + i * .135), (24 - i * 4.2) * r(.7, 1.25), W * r(.42, .8) * (400 / W < 1 ? .5 : 1), r(0, 6)), G(i < 2 ? C[3] : C[2], [.42, .6, .62, .8, .95][i], [.12, .25, .4, .55, .9][i]))
        cx = x; cy = H * .72
    }
    if (k === 'kin' && !two) {
        R = r(98, 122); b += ci(cx, H * .55, R, G(C[2], 1, .72)) + ci(cx + side * R * r(.22, .4), H * .55 + R * r(.2, .4), R * r(.4, .52), G(C[3], 1, .85))
        if (r(0, 1) < .6) b += ci(cx - side * R * r(.35, .5), H * .55 + R * r(.36, .52), R * r(.16, .24), C[1])
        cy = H * .55
    }
    if (k === 'love' && !two) {
        R = r(74, 94); x = R * r(.52, .74); y = r(-14, 14); b += '<g style="isolation:isolate">' + ci(cx - x, H * .5 - y, R, G(C[2], 1, .7)) + ci(cx + x, H * .5 + y, R, G(r(0, 1) < .55 ? C[3] : C[4], .95, .75), MX) + '</g>'
        cy = H * .5
    }
    if (k === 'work' && !two) {
        b += ci(W * (side < 0 ? .24 : .76), H * r(.2, .3), r(20, 32), G(C[3], 1, .8))
        for (i = 0; i < 3; i++) b += pa(wave(H * (.46 + i * .15), r(12, 24), W * r(.9, 1.5), r(0, 6)), G(i ? C[2] : C[4], [.8, .72, 1][i], [.4, .5, .9][i]))
        var L = [], M = [], z = r(0, 6), m = r(5, 7.5); for (i = 0; i <= 26; i++) { t = i / 26; var yy = H * (1.02 - t * .47); w = 30 * Math.pow(1 - t, 1.6) + 1.2; var xx = cx + 64 * Math.sin(t * m + z) * (1 - t * .75); L.push(f(xx - w) + ' ' + f(yy)); M.unshift(f(xx + w) + ' ' + f(yy)) }
        b += pa('M' + L.concat(M).join('L') + 'Z', G(C[1], .6, 1)); cx = W * (side < 0 ? .24 : .76); cy = H * .26
    }
    if (k === 'body' && !two) {
        y = H * r(.68, .76); R = r(72, 100); b += ci(cx, y, R, G(C[3], 1, .55)) + pa(wave(y, r(2, 6), W * 1.4, r(0, 6)), G(C[2], 1, .86))
        for (i = 0; i < 5; i++) { x = cx + side * (R * .4 + i * r(16, 30)); yy = H * .14 + i * H * r(.09, .13); b += '<g transform="translate(' + f(x) + ' ' + f(yy) + ') rotate(' + f(r(0, 180)) + ') scale(' + f(r(.75, 1.25)) + ')">' + pa('M-15 0Q0 -11 15 0Q0 11 -15 0Z', i % 2 ? C[4] : C[2], ' opacity=".86"') + '</g>' }
        cy = y
    }
    if (k === 'aware' && !two) {
        R = r(30, 44); w = Math.min(W * .42, r(150, 176)); y = r(84, 104); cx = W / 2 + r(-24, 24); cy = H * .5
        b += pa('M' + f(cx - w) + ' ' + cy + 'Q' + f(cx) + ' ' + f(cy - y * 1.7) + ' ' + f(cx + w) + ' ' + cy + 'Q' + f(cx) + ' ' + f(cy + y * 1.7) + ' ' + f(cx - w) + ' ' + cy + 'Z', G(C[3], .85, .25)) + ci(cx, cy, R * 1.9, G(C[0], .95, .7)) + ci(cx, cy, R, G(C[2], 1, .9)) + ci(cx + R * .3, cy - R * .3, R * .22, '#fff', ' opacity=".9"')
    }
    if (k === 'book' && !two) {
        cx = W / 2 + r(-50, 50); y = H * .93; m = 3 + Math.floor(r(0, 3))
        b += ci(cx + side * r(40, 80), H * r(.24, .32), r(24, 36), G(C[3], 1, .8))
        for (i = m; i >= 1; i--) for (t = -1; t < 2; t += 2) { var a = i / m, px = cx + t * (46 + 128 * a), py = y - (188 - 118 * a) - r(0, 8); b += pa('M' + f(cx) + ' ' + f(y) + 'C' + f(cx + t * 8) + ' ' + f(y - 76) + ' ' + f(px - t * 56) + ' ' + f(py - 8) + ' ' + f(px) + ' ' + f(py) + 'C' + f(px - t * 8) + ' ' + f(py + 52) + ' ' + f(cx + t * 66 * a) + ' ' + f(y - 12) + ' ' + f(cx) + ' ' + f(y) + 'Z', G(i % 2 ? C[2] : C[4], .92, .55), MX) }
        cy = H * .5
    }
    if (k === 'none' || !b) { for (i = 0; i < 3; i++) b += ci(W * r(.25, .75), H * r(.3, .7), r(36, 92), G(C[2 + i], .8, .4), MX); cy = H * .5 }
    //漣漪: 一位回應一圈
    var rg = '', lum = parseInt(C[0].slice(1, 3), 16), c = lum < 110 || k === 'self' ? '#fff' : C[2]
    for (i = 0; i < Math.min(n || 0, 14); i++) rg += '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(34 + i * 15 + i * i * .7) + '" fill="none" stroke="' + c + '" stroke-width="' + f(1.9 - i * .07) + '" opacity="' + f(Math.max(.14, .62 - i * .04)) + '"/>'
    return '<svg class="cv" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>' + defs + '<linearGradient id="' + id + 'b" x1="0" y1="0" x2=".25" y2="1"><stop stop-color="' + C[0] + '"/><stop offset="1" stop-color="' + C[1] + '"/></linearGradient></defs><rect width="' + W + '" height="300" fill="url(#' + id + 'b)"/>' + b + rg + '</svg>'
}
let seedOf = (t) => [...t].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261)


export { cover, seedOf }
