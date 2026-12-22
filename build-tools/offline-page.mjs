import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const output = resolve('dist')
let page = await readFile(resolve(output, 'index.html'), 'utf8')

// Vite emits one module and one stylesheet. The original dist build also remains usable.
const moduleTag = /<script\b[^>]*\bsrc="([^"#]+)"[^>]*><\/script>/
const moduleMatch = page.match(moduleTag)
if (!moduleMatch) throw new Error('缺少构建的页面入口')
const script = await readFile(resolve(output, moduleMatch[1]), 'utf8')
page = page.replace(moduleTag, () => `<script type="module">${script.replace(/<\/script/gi, '<\\/script')}</script>`)

const styleTag = /<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"#]+)"[^>]*>/
const styleMatch = page.match(styleTag)
if (styleMatch) {
  const css = await readFile(resolve(output, styleMatch[1]), 'utf8')
  page = page.replace(styleTag, () => `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`)
}
await writeFile(resolve('教材目录.html'), page)
console.log('已生成独立离线预览：教材目录.html')
