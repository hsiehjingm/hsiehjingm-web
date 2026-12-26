//水墨: 逐毫畫出筆觸(濃淡, 飛白), 墨滴暈染, 遠山淡墨. 底為透明, 於瀏覽器內執行
function INK(W, H, seed) {
    let sd = seed * 7919 + 13, rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296 }
    let q = [...Array(256).keys()], P = new Uint16Array(512), GX = [], GY = []
    for (let i = 255; i > 0; i--) { let j = Math.floor(rnd() * (i + 1)); [q[i], q[j]] = [q[j], q[i]] }
    for (let i = 0; i < 512; i++) P[i] = q[i & 255]
    for (let i = 0; i < 256; i++) { let a = rnd() * 6.283; GX.push(Math.cos(a)); GY.push(Math.sin(a)) }
    let n2 = (x, y) => {
        let X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y; X &= 255; Y &= 255
        let u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), d = (h, a, b) => GX[h & 255] * a + GY[h & 255] * b
        let a = d(P[P[X] + Y], fx, fy), b = d(P[P[X + 1] + Y], fx - 1, fy), c = d(P[P[X] + Y + 1], fx, fy - 1), e = d(P[P[X + 1] + Y + 1], fx - 1, fy - 1)
        return (a + u * (b - a) + v * (c + u * (e - c) - a - u * (b - a))) * 1.4
    }
    let fbm = (x, y, k = 4) => { let s = 0, a = .5; for (let i = 0; i < k; i++) { s += a * n2(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5 } return s }
    let ss = (a, b, x) => { let t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
    let cv = new OffscreenCanvas(W, H), g = cv.getContext('2d', { willReadFrequently: true })
    let I = '22,24,27'
    //平滑曲線取樣
    let curve = (pts, n = 420) => { let r = [], m = pts.length - 1; for (let i = 0; i <= n; i++) { let u = i / n * m, k = Math.min(m - 1, Math.floor(u)), t = u - k, p = (j) => pts[Math.max(0, Math.min(m, j))], a = p(k - 1), b = p(k), c = p(k + 1), d = p(k + 2), f = (z) => .5 * (2 * b[z] + (c[z] - a[z]) * t + (2 * a[z] - 5 * b[z] + 4 * c[z] - d[z]) * t * t + (3 * b[z] - a[z] - 3 * c[z] + d[z]) * t ** 3); r.push([f(0), f(1)]) } return r }
    //一筆: w為筆寬(可為函數), dry為飛白起點與程度
    let stroke = (path, w, { dry = [.35, 1], ink = 1, taper = [.03, .05], k = 0 } = {}) => {
        let wf = typeof w === 'function' ? w : () => w, L = 0, s = [0]
        for (let i = 1; i < path.length; i++) s.push(L += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]))
        let wm = Math.max(...path.map((_, i) => wf(i / path.length))), n = Math.round(wm * 1.15)
        g.lineCap = 'round'
        for (let j = 0; j < n; j++) {
            let o = j / (n - 1) - .5, load = .62 + .5 * n2(j * .11 + k, 7.7 + k) + .22 * n2(j * .57, 3.1 + k), prev = null, jit = (rnd() - .5) * 2.4, en = rnd() * .05, ex = 1 - rnd() * .07
            for (let i = 0; i < path.length; i++) {
                let t = s[i] / L, a = path[Math.max(0, i - 2)], b = path[Math.min(path.length - 1, i + 2)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1
                let ww = wf(t) * Math.min(1, (.35 + .65 * ss(0, taper[0] + 1e-6, t))) * (.3 + .7 * ss(0, taper[1] + 1e-6, 1 - t))
                let e = o * ww + jit + n2(t * 9 + k, 1.5) * ww * .05 + n2(t * 34, j * .3) * 1.6, x = path[i][0] - dy / m * e, y = path[i][1] + dx / m * e
                let dr = ss(dry[0], 1, t) * dry[1], v = load - dr * .95 + .42 * n2(j * .16 + k, t * L / 120) + .3 * n2(j * .7, t * L / 26) - Math.max(0, Math.abs(o) * 2 - .86) * 1.5
                if (prev && t > en && t < ex && v > .06) { g.strokeStyle = `rgba(${I},${Math.min(1, v * 2.1) * .78 * ink})`; g.lineWidth = 1.1 + Math.min(1, v) * 1.7; g.beginPath(); g.moveTo(...prev); g.lineTo(x, y); g.stroke() }
                prev = [x, y]
            }
        }
    }
    //逐像素之墨: f(x,y)回傳濃度0~1, 疊加於既有
    let wash = (f, x0 = 0, y0 = 0, x1 = W, y1 = H) => {
        x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1))
        let im = g.getImageData(x0, y0, x1 - x0, y1 - y0), D = im.data
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { let a = Math.min(1, Math.max(0, f(x, y))); if (a < .004) continue; let i = ((y - y0) * (x1 - x0) + x - x0) * 4, p = D[i + 3] / 255, r = 1 - (1 - p) * (1 - a); D[i] = 22; D[i + 1] = 24; D[i + 2] = 27; D[i + 3] = r * 255 }
        g.putImageData(im, x0, y0)
    }
    //墨滴入水: 中心濃, 邊緣有水痕與羽狀
    let bloom = (cx, cy, r, d = .6, k = 0) => wash((x, y) => {
        let dx = (x - cx) / r, dy = (y - cy) / r, p = Math.hypot(dx, dy); if (p > 1.6) return 0
        let w = fbm(dx * 1.7 + k, dy * 1.7 + 5, 5) * .5 + fbm(dx * 7 + k, dy * 7, 3) * .12, z = p + w
        return d * ((1 - ss(.05, .98, z)) * (.55 + .5 * fbm(dx * 2.6 + 9, dy * 2.6 + k, 4)) + .34 * Math.exp(-(((z - .9) / .035) ** 2)) + .16 * Math.exp(-(((z - .62) / .05) ** 2)))
    }, cx - r * 1.6, cy - r * 1.6, cx + r * 1.6, cy + r * 1.6)
    //遠山淡墨: 稜線濃, 往下化開
    let hill = (y0, a, f, d, th, k) => { let ys = new Float32Array(W); for (let x = 0; x < W; x++) { let v = 0, m = 1, z = 0, u = x / H * f + k; for (let i = 0; i < 6; i++) { v += m * (1 - Math.abs(n2(u, i + k)) * 1.7); z += m; m *= .45; u *= 2.07 } ys[x] = y0 - (v / z - .35) * a } wash((x, y) => { let p = y - ys[x]; return p < -1 ? 0 : d * Math.min(1, p + 1) * Math.exp(-p / th * (1 + .5 * fbm(x / 160, y / 60, 3))) * (.78 + .5 * fbm(x / 46, y / 26, 4)) }) }
    let done = (soft = .2) => {
        //紙吸墨: 外圍一圈淡暈
        let o = new OffscreenCanvas(W, H), c = o.getContext('2d'); if (soft) { c.filter = 'blur(7px)'; c.globalAlpha = soft; c.drawImage(cv, 0, 0); c.filter = 'none'; c.globalAlpha = 1 } c.drawImage(cv, 0, 0)
        let im = c.getImageData(0, 0, W, H), D = im.data; for (let i = 3; i < D.length; i += 4) if (D[i]) { let p = i >> 2, x = p % W, y = (p / W) | 0; D[i] *= .93 + .12 * n2(x / 2.1, y / 2.1); D[i - 3] = 22; D[i - 2] = 24; D[i - 1] = 27 } c.putImageData(im, 0, 0)
        return o
    }
    return { W, H, g, rnd, n2, fbm, ss, curve, stroke, wash, bloom, hill, done }
}
