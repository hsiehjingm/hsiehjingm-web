import path from 'path'
import fs from 'fs'
import _ from 'lodash-es'
import w from 'wsemi'
import kpm from './kpMapping.mjs'


let fdPages = './pages'
let ext = '.html-conv.txt'

//複製底稿(<名稱>.html-conv.txt)至pages, 相對路徑不變; 回傳[{ rel, src, same }], same為與前次相同且已有html
let copyDrafts = async(fdSrc) => {
    let rs = []
    _.each(w.fsTreeFolder(fdSrc, null), (v) => {
        if (v.isFolder || !v.name.endsWith(ext)) {
            return
        }
        let rel = path.relative(fdSrc, v.path).replaceAll('\\', '/')
        if (kpm.ndrp(rel)) {
            return
        }
        let fpTar = path.join(fdPages, rel)
        fs.mkdirSync(path.dirname(fpTar), { recursive: true })
        let same = fs.existsSync(fpTar) && fs.existsSync(fpTar.replace(ext, '.html')) && fs.readFileSync(fpTar).equals(fs.readFileSync(v.path))
        if (!same) {
            fs.copyFileSync(v.path, fpTar)
        }
        rs.push({ rel, src: v.path, same })
    })
    return rs
}


export default copyDrafts
