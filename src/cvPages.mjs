import path from 'path'
import w from 'wsemi'
import cvPage from './cvPage.mjs'


let fdPages = './pages'

//將pages內之底稿轉成html, 圖片內嵌; drafts為copyDrafts之回傳, src用以尋找本機圖片; 底稿未變者略過, all為true則全部重轉; 回傳[rel]
let cvPages = async(drafts, { all = false } = {}) => {
    let rs = []
    await w.pmSeries(drafts, async(v) => {
        let rel = v.rel.replace('.html-conv.txt', '.html')
        if (all || !v.same) {
            await cvPage(v.src, path.join(fdPages, v.rel), path.join(fdPages, rel))
        }
        rs.push(rel)
    })
    return rs
}


export default cvPages
