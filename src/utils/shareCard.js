import placeholder from '@/assets/images/home/token_placeholder_dark.svg'

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null)
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

async function safeImage(src) {
  const img = await loadImage(src)
  if (img) {
    try {
      const c = document.createElement('canvas')
      c.width = 1
      c.height = 1
      c.getContext('2d').drawImage(img, 0, 0, 1, 1)
      c.getContext('2d').getImageData(0, 0, 1, 1)
      return img
    } catch (e) {
      // cross-origin image would taint the canvas
    }
  }
  return src === placeholder ? null : loadImage(placeholder)
}

function roundedPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function parseGradient(value, ctx, x, y, w, h) {
  const match = /linear-gradient\(([^,]+),(.*)\)/.exec(value || '')
  if (!match) return null
  const angleMatch = /(-?[\d.]+)deg/.exec(match[1])
  const angle = angleMatch ? (Number(angleMatch[1]) * Math.PI) / 180 : Math.PI
  const cx = x + w / 2
  const cy = y + h / 2
  const len = Math.abs(w * Math.sin(angle)) + Math.abs(h * Math.cos(angle))
  const dx = (Math.sin(angle) * len) / 2
  const dy = (-Math.cos(angle) * len) / 2
  const gradient = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy)
  const stops = match[2].match(/(rgba?\([^)]*\)|#[0-9a-fA-F]+)(?:\s+([\d.]+)%)?/g) || []
  stops.forEach((stop, i) => {
    const color = /(rgba?\([^)]*\)|#[0-9a-fA-F]+)/.exec(stop)[1]
    const pos = /([\d.]+)%/.exec(stop)
    gradient.addColorStop(pos ? Number(pos[1]) / 100 : i / Math.max(1, stops.length - 1), color)
  })
  return gradient
}

function drawTextNode(ctx, node, origin) {
  const text = node.textContent.replace(/\s+/g, ' ')
  if (!text.trim()) return
  const parent = node.parentElement
  const style = getComputedStyle(parent)
  const range = document.createRange()
  range.selectNodeContents(node)
  const rects = Array.from(range.getClientRects())
  if (!rects.length) return
  ctx.save()
  ctx.fillStyle = style.color
  ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  ctx.textBaseline = 'middle'
  const fontSize = parseFloat(style.fontSize)
  if (rects.length === 1) {
    const r = rects[0]
    let content = text
    if (style.textAlign === 'center') {
      ctx.textAlign = 'center'
      ctx.fillText(content, r.left - origin.left + r.width / 2, r.top - origin.top + r.height / 2)
    } else {
      ctx.fillText(content.replace(/^\s+/, ''), r.left - origin.left, r.top - origin.top + r.height / 2 + fontSize * 0.02)
    }
  } else {
    // 多行文本按字符测量换行位置
    let line = 0
    let start = rects[0].left
    for (let i = 0; i < node.textContent.length; i++) {
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      const r = range.getBoundingClientRect()
      if (!r.width && !r.height) continue
      const idx = rects.findIndex((rect) => Math.abs(rect.top - r.top) < 2)
      line = idx >= 0 ? idx : line
      const rect = rects[line]
      if (i === 0 || r.left <= start + 0.5) start = rect.left
      ctx.fillText(node.textContent[i], r.left - origin.left, rect.top - origin.top + rect.height / 2)
    }
  }
  ctx.restore()
}

async function drawElement(ctx, el, origin, root) {
  const style = getComputedStyle(el)
  if (style.display === 'none' || style.visibility === 'hidden') return
  const rect = el.getBoundingClientRect()
  const x = rect.left - origin.left
  const y = rect.top - origin.top
  const opacity = Number(style.opacity)

  ctx.save()
  ctx.globalAlpha *= Number.isFinite(opacity) ? opacity : 1

  if (el !== root && style.overflow === 'hidden') {
    roundedPath(ctx, x, y, rect.width, rect.height, parseFloat(style.borderTopLeftRadius) || 0)
    ctx.clip()
  }

  const transform = style.transform
  if (transform && transform !== 'none') {
    const m = new DOMMatrix(transform)
    const cx = x + rect.width / 2
    const cy = y + rect.height / 2
    // getBoundingClientRect already reflects transformed bounds; undo by drawing around original box center
    const originX = x + (parseFloat(style.transformOrigin) || rect.width / 2)
    void cx
    void cy
    void originX
    void m
  }

  const bg = style.backgroundColor
  if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent' && rect.width && rect.height) {
    roundedPath(ctx, x, y, rect.width, rect.height, parseFloat(style.borderTopLeftRadius) || 0)
    ctx.fillStyle = bg
    ctx.fill()
  }

  if (el.tagName === 'IMG') {
    const img = await safeImage(el.currentSrc || el.src)
    if (img) {
      if (transform && transform !== 'none') {
        const m = new DOMMatrix(transform)
        const w = el.offsetWidth
        const h = el.offsetHeight
        const left = el.offsetLeft
        const top = el.offsetTop
        const parentRect = el.offsetParent ? el.offsetParent.getBoundingClientRect() : origin
        const px = parentRect.left - origin.left + left
        const py = parentRect.top - origin.top + top
        ctx.translate(px + w / 2, py + h / 2)
        ctx.transform(m.a, m.b, m.c, m.d, 0, 0)
        if (style.objectFit === 'cover') ctx.drawImage(img, -w / 2, -h / 2, w, h)
        else ctx.drawImage(img, -w / 2, -h / 2, w, h)
      } else {
        const radius = parseFloat(style.borderTopLeftRadius) || 0
        if (radius) {
          roundedPath(ctx, x, y, rect.width, rect.height, radius)
          ctx.clip()
        }
        ctx.drawImage(img, x, y, rect.width, rect.height)
      }
    }
    ctx.restore()
    return
  }

  if (el.tagName.toLowerCase() === 'path') {
    const d = el.getAttribute('d')
    if (d) {
      const svg = el.ownerSVGElement
      const vb = svg.viewBox.baseVal
      const sr = svg.getBoundingClientRect()
      ctx.save()
      ctx.translate(sr.left - origin.left, sr.top - origin.top)
      ctx.scale(sr.width / (vb.width || sr.width), sr.height / (vb.height || sr.height))
      const path = new Path2D(d)
      const stroke = el.getAttribute('stroke')
      if (stroke && stroke !== 'none') {
        ctx.strokeStyle = stroke
        ctx.lineWidth = Number(el.getAttribute('stroke-width')) || 1
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.stroke(path)
      }
      ctx.restore()
    }
    ctx.restore()
    return
  }

  for (const child of el.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) drawTextNode(ctx, child, origin)
    else if (child.nodeType === Node.ELEMENT_NODE) await drawElement(ctx, child, origin, root)
  }
  ctx.restore()
}

/** 按页面上分享卡片的实际布局绘制 PNG，避免 foreignObject 截断。 */
export async function renderShareCard(node, scale = 3) {
  if (!node) return null
  const rect = node.getBoundingClientRect()
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(rect.width * scale)
  canvas.height = Math.round(rect.height * scale)
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)
  const style = getComputedStyle(node)
  roundedPath(ctx, 0, 0, rect.width, rect.height, parseFloat(style.borderTopLeftRadius) || 0)
  ctx.clip()
  const gradient = parseGradient(style.backgroundImage, ctx, 0, 0, rect.width, rect.height)
  ctx.fillStyle = gradient || style.backgroundColor || '#111'
  ctx.fillRect(0, 0, rect.width, rect.height)
  for (const child of node.children) {
    await drawElement(ctx, child, rect, node)
  }
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}
