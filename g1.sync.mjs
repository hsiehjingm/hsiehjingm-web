import path from 'path'
import fs from 'fs'
import w from 'wsemi'
import copyDrafts from './src/copyDrafts.mjs'
import copyHtmls from './src/copyHtmls.mjs'
import cvPages from './src/cvPages.mjs'


//步驟1: 文稿同步至pages. pages內容全由此產生, 不手動修改

let fdDrafts = '../data' //歷年底稿
let fdHtmls = '../謝錦讀書會程式處理網站內容' //年度文與實戰文切分後之html
let maxDel = 100 //來源已無者會自pages刪除, 超過此數即停止, 避免來源路徑錯誤時整批刪除

let all = process.argv.includes('--all') //改過src/cvPage.mjs時須全部重轉, 約半分鐘

async function main() {

    let drafts = await copyDrafts(fdDrafts)
    console.log(`底稿 ${drafts.length} 篇`)

    let fromHtmls = await copyHtmls(fdHtmls)
    console.log(`年度文與實戰文 ${fromHtmls.length} 篇`)

    let fromDrafts = await cvPages(drafts, { all })
    console.log(`底稿轉html ${fromDrafts.length} 篇, 其中未變動而略過 ${all ? 0 : drafts.filter((v) => v.same).length} 篇`)

    let keep = new Set([...drafts.map((v) => v.rel), ...fromHtmls, ...fromDrafts])
    let olds = w.fsTreeFolder('./pages', null)
        .filter((v) => !v.isFolder)
        .map((v) => path.relative('./pages', v.path).replaceAll('\\', '/'))
        .filter((rel) => !keep.has(rel))
    if (olds.length > maxDel) {
        throw new Error(`來源已無者有 ${olds.length} 個, 超過 ${maxDel}, 請先確認來源路徑: ${olds.slice(0, 3).join(', ')}`)
    }
    olds.forEach((rel) => {
        fs.unlinkSync(path.join('./pages', rel))
        console.log(`已刪除(來源已無): ${rel}`)
    })

    console.log(`完成, 網站文章共 ${fromHtmls.length + fromDrafts.length} 篇`)

}
main()
    .catch((err) => {
        console.log('catch', err)
        process.exitCode = 1
    })


//node g1.sync.mjs
//node g1.sync.mjs --all
