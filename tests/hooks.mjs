// node --test 用的加载钩子：认 @/ 别名和省略后缀，.vue 取 <script>，图片换成空串。只换掉 vant 的弹提示和子组件，其余都是真代码。
import { registerHooks } from 'node:module'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src')
const isFile = (p) => existsSync(p) && statSync(p).isFile()
const mod = (source) => ({ format: 'module', source, shortCircuit: true })

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === 'vant') return { url: 'stub:vant', shortCircuit: true }
    const from = ctx.parentURL && ctx.parentURL.startsWith('file:') ? fileURLToPath(ctx.parentURL.split('?')[0]) : ''
    let file = ''
    if (spec.startsWith('@/')) file = path.join(SRC, spec.slice(2))
    else if (spec.startsWith('.') && from.startsWith(SRC)) file = path.resolve(path.dirname(from), spec)
    if (!file) return next(spec, ctx)
    const hit = [file, `${file}.js`, path.join(file, 'index.js')].find(isFile)
    if (!hit) throw new Error(`找不到 ${spec}（${from}）`)
    // 组件引用的子组件不加载；测试自己 import 的才是真组件
    const child = hit.endsWith('.vue') && from.startsWith(SRC)
    return { url: pathToFileURL(hit).href + (child ? '?child' : ''), shortCircuit: true }
  },
  load(url, ctx, next) {
    if (url === 'stub:vant') {
      return mod(`export const toasts = []
        export const showToast = (t) => toasts.push(typeof t === 'string' ? t : t.message)
        export const showConfirmDialog = async () => {}
        export const showLoadingToast = () => ({ close() {} }), closeToast = () => {}
        export const Popup = { name: 'van-popup' }, Slider = {}, Loading = {}, Toast = {}`)
    }
    if (url.endsWith('?child')) return mod('export default {}')
    if (!url.startsWith('file:') || !fileURLToPath(url).startsWith(SRC)) return next(url, ctx)
    const file = fileURLToPath(url)
    if (/\.(svg|png|jpe?g|webp|gif)$/.test(file)) return mod('export default ""')
    const text = readFileSync(file, 'utf8')
    return mod(file.endsWith('.vue') ? /<script>([\s\S]*?)<\/script>/.exec(text)[1] : text)
  }
})
