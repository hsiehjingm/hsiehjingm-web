//山水: 逐像素畫出天色, 雲, 遠近山巒, 霧與水面倒影. 於瀏覽器內執行
function LAND(o) {
    let W = o.w, H = o.h
    //雜訊
    let sd = o.seed * 7919 + 13, rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296 }
    let P = new Uint16Array(512), q = [...Array(256).keys()]
    for (let i = 255; i > 0; i--) { let j = Math.floor(rnd() * (i + 1)); [q[i], q[j]] = [q[j], q[i]] }
    for (let i = 0; i < 512; i++) P[i] = q[i & 255]
    let GX = [], GY = []
    for (let i = 0; i < 256; i++) { let a = rnd() * 6.283; GX.push(Math.cos(a)); GY.push(Math.sin(a)) }
    let n2 = (x, y) => {
        let X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y; X &= 255; Y &= 255
        let u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10)
        let d = (h, a, b) => GX[h & 255] * a + GY[h & 255] * b
        let a = d(P[P[X] + Y], fx, fy), b = d(P[P[X + 1] + Y], fx - 1, fy), c = d(P[P[X] + Y + 1], fx, fy - 1), e = d(P[P[X + 1] + Y + 1], fx - 1, fy - 1)
        return (a + u * (b - a) + v * (c + u * (e - c) - a - u * (b - a))) * 1.4
    }
    let fbm = (x, y, k = 4) => { let s = 0, a = .5; for (let i = 0; i < k; i++) { s += a * n2(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5 } return s }
    let ss = (a, b, x) => { let t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
    //顏色: 於OKLab混色, 中間色不會變灰濁
    let hex = (h) => [1, 3, 5].map((i) => { let v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 })
    let lab = (h) => { let [r, g, b] = hex(h), l = Math.cbrt(.4122 * r + .5363 * g + .0515 * b), m = Math.cbrt(.2119 * r + .6807 * g + .1074 * b), s = Math.cbrt(.0883 * r + .2817 * g + .63 * b); return [.2105 * l + .7936 * m - .0041 * s, 1.978 * l - 2.4286 * m + .4506 * s, .0259 * l + .7828 * m - .8087 * s] }
    let mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
    let toRgb = (L, A, B) => {
        let l = (L + .3963 * A + .2158 * B) ** 3, m = (L - .1056 * A - .0639 * B) ** 3, s = (L - .0895 * A - 1.2915 * B) ** 3
        let g = (v) => 255 * (v <= .0031308 ? 12.92 * Math.max(0, v) : 1.055 * v ** (1 / 2.4) - .055)
        return [g(4.0767 * l - 3.3077 * m + .231 * s), g(-1.2684 * l + 2.6098 * m - .3413 * s), g(-.0042 * l - .7034 * m + 1.7076 * s)]
    }
    let sky = o.sky.map(([p, c]) => [p, lab(c)]), haze = lab(o.haze), near = lab(o.near), glow = lab(o.sun.glow), disc = lab(o.sun.color), cloud = lab(o.cloud || o.haze)
    let hz = (o.horizon || .62) * H, wl = o.water ? o.water * H : H * 9, top = Math.min(H, Math.ceil(wl) + 1)
    let LUT = [...Array(1024)].map((_, i) => { let p = i / 1023, k = sky.findIndex((s) => s[0] >= p); if (k <= 0) return sky[k < 0 ? sky.length - 1 : 0][1]; let a = sky[k - 1], b = sky[k]; return mix(a[1], b[1], (p - a[0]) / (b[0] - a[0])) })
    let sx = o.sun.x * W, sy = o.sun.y * H, sr = o.sun.r * H, U = H / 900
    //山稜線
    let R = o.ridges.map((r, i) => {
        let t = o.ridges.length > 1 ? i / (o.ridges.length - 1) : 1, d = r.depth ?? t, ys = new Float32Array(W + 8), sm = new Float32Array(W + 8)
        for (let x = 0; x < W + 8; x++) {
            let u = x / H * (r.f || 1.4) + i * 31.7 + (r.off || 0), v = 0, a = 1, f = 1, z = 0
            for (let k = 0; k < 7; k++) { let e = n2(u * f, i * 5.3 + k); v += a * (k < 4 ? (1 - Math.abs(e) * 1.7) : e); z += a; a *= (r.rough || .46); f *= 2.05 }
            let h = v / z
            for (let p of r.peaks || []) h += p[2] * Math.exp(-(((x / W - p[0]) / p[1]) ** 2)) * (1 + .22 * n2(u * 6, 3.3))
            sm[x] = r.y * H - (h - .35) * r.a * H
            ys[x] = sm[x] - (d > .55 ? Math.max(0, n2(x / (3.4 * U), i)) * 7 * U * d * (r.tree ?? 1) : 0)
        }
        //受光面以平順之稜線計算, 否則樹影會拉成直條
        let sl = new Float32Array(W), n = Math.round(9 * H / 900)
        for (let x = 0; x < W; x++) { let a = Math.max(0, x - n), b = Math.min(W + 7, x + n); sl[x] = (sm[b] - sm[a]) / (b - a) }
        return { ys, sm, sl, d, thick: (r.mist || .16) * H, m: r.ms ?? .92 }
    })
    let F = new Float32Array(W * H * 3)
    for (let y = 0; y < top; y++) {
        for (let x = 0; x < W; x++) {
            let c = LUT[Math.min(1023, Math.floor(y / hz * 1023))], [L, A, B] = c
            if (o.clouds) {
                let v = fbm(x / H * 1.5 + 4, y / H * 8 + fbm(x / H * 1.2, y / H * 2, 2) * 1.6, 5), k = ss(-.05, .42, v) * o.clouds * ss(0, .25, y / hz)
                L += (cloud[0] - L) * k; A += (cloud[1] - A) * k; B += (cloud[2] - B) * k
            }
            let dd = Math.hypot(x - sx, y - sy), gk = (o.sun.gs ?? .8) * (Math.exp(-dd / (H * (o.sun.gw || .22))) * .75 + Math.exp(-dd / (H * (o.sun.gw || .22) * 3.2)) * .35)
            L += (glow[0] - L) * gk; A += (glow[1] - A) * gk; B += (glow[2] - B) * gk
            if (dd < sr + 3 * U) { let k = ss(sr + 1.5 * U, sr - 1.5 * U, dd) * (o.sun.op ?? 1); let e = o.moon ? fbm(x / sr * 1.3, y / sr * 1.3, 3) * .06 : 0; L += (disc[0] + e - L) * k; A += (disc[1] - A) * k; B += (disc[2] - B) * k }
            for (let i = 0; i < R.length; i++) {
                let r = R[i], yy = y - r.ys[x]
                if (yy < -1) continue
                let cov = Math.min(1, yy + 1), t = r.d, base = mix(haze, near, t ** 1.25 * .96 + .1)
                let w = fbm(x / (150 * U) + i * 7, y / (46 * U), 3), low = mix(haze, near, Math.max(0, t ** 1.6 * .62 - .05))
                let ym = y - r.sm[x], mk = ss(0, r.thick, ym + w * r.thick * .7) * r.m
                let [l, a, b] = mix(base, low, mk)
                //皴法般之細紋與受光面
                let tx = fbm(x / (26 * U) + ym / (60 * U), y / (17 * U) - x / (90 * U), 3) * .1 * (.25 + t) * (1 - mk * .75)
                let sl = r.sl[x] * Math.max(-1, Math.min(1, (x - sx) / (90 * U)))
                l += tx + Math.max(-.05, Math.min(.09, sl * .11)) * Math.exp(-Math.max(0, ym) / (90 * U)) * (o.rim ?? 1)
                let g2 = gk * (1 - t * .8) * .62
                l += (glow[0] - l) * g2; a += (glow[1] - a) * g2; b += (glow[2] - b) * g2
                L += (l - L) * cov; A += (a - A) * cov; B += (b - B) * cov
            }
            let i = (y * W + x) * 3; F[i] = L; F[i + 1] = A; F[i + 2] = B
        }
    }
    let cv = new OffscreenCanvas(W, H), g = cv.getContext('2d', { willReadFrequently: true }), im = g.createImageData(W, H), D = im.data
    for (let y = 0; y < top; y++) for (let x = 0; x < W; x++) { let i = (y * W + x), c = toRgb(F[i * 3], F[i * 3 + 1], F[i * 3 + 2]); D[i * 4] = c[0]; D[i * 4 + 1] = c[1]; D[i * 4 + 2] = c[2]; D[i * 4 + 3] = 255 }
    g.putImageData(im, 0, 0)
    //星
    if (o.stars) for (let i = 0; i < o.stars; i++) { let x = rnd() * W, y = rnd() ** 1.4 * hz * .8, r = (.5 + rnd() ** 4 * 1.6) * U; if (R[0] && y > R[0].ys[Math.floor(x)] - 12) continue; g.fillStyle = `rgba(255,250,232,${.25 + rnd() * .65})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
    if (o.draw) o.draw(g, W, H, { rnd, n2, fbm, U, R })
    //水面: 倒影, 水紋, 光
    if (o.water) {
        let src = g.getImageData(0, 0, W, top).data, out = g.createImageData(W, H - top), O = out.data, wc = hex(o.waterColor || o.near).map((v) => 255 * v ** (1 / 2.2)), gc = hex(o.sun.color).map((v) => 255 * v ** (1 / 2.2))
        for (let y = top; y < H; y++) {
            let dy = y - top, k = dy / (H - top), my = Math.max(0, top - 1 - Math.floor(dy * (o.squash || 1.15) + n2(3, y / (5 * U)) * 3 * U))
            for (let x = 0; x < W; x++) {
                let rp = n2(x / ((60 + 130 * k) * U), y / ((2.6 + 8 * k) * U)), dx = rp * (3 + 26 * k) * U, mx = Math.min(W - 1, Math.max(0, Math.round(x + dx))), my2 = Math.min(top - 1, Math.max(0, Math.round(my + rp * 7 * U)))
                let i = (my2 * W + mx) * 4, j = ((y - top) * W + x) * 4, f = .1 + .42 * k ** 1.4
                let gl = o.glint ? Math.max(0, ss(.05, .5, rp + .16 * (1 - k))) * Math.exp(-(((x - sx) / ((sr * .8 + (H - top) * .28 * (0.3 + k)))) ** 2)) * o.glint : 0
                for (let c = 0; c < 3; c++) { let v = src[i + c] + (wc[c] - src[i + c]) * f; O[j + c] = v + (gc[c] - v) * Math.min(.95, gl) }
                O[j + 3] = 255
            }
        }
        g.putImageData(out, 0, top)
        if (o.over) o.over(g, W, H, { rnd, n2, fbm, U, R })
    }
    //紙紋與顆粒
    let fin = g.getImageData(0, 0, W, H), Z = fin.data
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let i = (y * W + x) * 4, e = (rnd() + rnd() - 1) * (o.grain ?? 5) + n2(x / 2.2, y / 2.2) * 3; Z[i] += e; Z[i + 1] += e; Z[i + 2] += e }
    g.putImageData(fin, 0, 0)
    return cv
}
