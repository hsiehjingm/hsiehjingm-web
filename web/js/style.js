//放在<head>, 畫面出現前先決定風格與時段. 讀者選過者照其選擇, 否則照網頁<html>所標之預設(第一套風格, 黃昏; 寫在 parts.mjs)
;(function () {
    var S = [{"k":"shanyue","n":"山月","d":"有山有湖，一幅畫是一個課題","f":"family=Noto+Serif+TC:wght@400;600;700&family=Iansui","pre":["{tone}"]},{"k":"luobi","n":"落筆","d":"一筆水墨，紅點是正在讀的你","f":"family=Noto+Serif+TC:wght@300;500;700&family=Iansui","pre":["self"]}], D = document.documentElement, get = function (k) { try { return localStorage.getItem(k) } catch (e) { return null } }
    var s = S.filter(function (v) { return v.k === get('style') })[0] || S[0], t = get('tone')
    if (['dawn', 'day', 'dusk', 'night'].indexOf(t) < 0) t = D.getAttribute('data-tone')
    D.setAttribute('data-style', s.k); D.setAttribute('data-tone', t); D.setAttribute('data-mode', t === 'night' ? 'dark' : 'light')
    //document.write之樣式表會擋住繪製, 載入前不會露出未套樣式之畫面
    document.write('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?' + s.f + '&display=swap"><link rel="stylesheet" id="skin" href="' + D.getAttribute('data-root') + 'css/' + s.k + '.css">')
    window.STYLES = S
})()
