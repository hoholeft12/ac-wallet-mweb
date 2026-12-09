/**
 * Whitelist sanitizer for CMS rich text (`body` / `body_en`) rendered with v-html.
 * Parsed with DOMParser, whose document is inert: scripts don't run and images don't load while we clean it.
 */

const ALLOWED_TAGS = {
  p: [],
  br: [],
  b: [],
  strong: [],
  i: [],
  em: [],
  u: [],
  s: [],
  del: [],
  sub: [],
  sup: [],
  span: [],
  div: [],
  section: [],
  blockquote: [],
  hr: [],
  h1: [],
  h2: [],
  h3: [],
  h4: [],
  h5: [],
  h6: [],
  ul: [],
  ol: [],
  li: [],
  a: ['href', 'title'],
  img: ['src', 'alt', 'width', 'height']
}

/** Removed together with their content; any other unknown tag is unwrapped and keeps its text. */
const DROPPED_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'frame',
  'frameset',
  'object',
  'embed',
  'applet',
  'link',
  'meta',
  'base',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'option',
  'svg',
  'math',
  'template',
  'noscript',
  'audio',
  'video',
  'source',
  'canvas',
  'title',
  'head'
])

const SAFE_DATA_IMAGE = /^data:image\/(png|jpe?g|gif|webp);base64,/i

function safeUrl(value, isImage) {
  const raw = String(value || '').trim()
  // Browsers ignore control chars and whitespace inside the scheme (`java\tscript:`), so compare without them.
  const compact = Array.from(raw)
    .filter((c) => c.charCodeAt(0) > 32)
    .join('')
    .toLowerCase()
  if (compact.startsWith('javascript:') || compact.startsWith('vbscript:')) return null
  if (compact.startsWith('data:')) return isImage && SAFE_DATA_IMAGE.test(compact) ? raw : null
  return raw
}

function clean(node) {
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === 3) continue
    if (child.nodeType !== 1) {
      child.remove()
      continue
    }
    const tag = child.tagName.toLowerCase()
    if (DROPPED_TAGS.has(tag)) {
      child.remove()
      continue
    }
    clean(child)
    const allowed = ALLOWED_TAGS[tag]
    if (!allowed) {
      child.replaceWith(...Array.from(child.childNodes))
      continue
    }
    for (const attr of Array.from(child.attributes)) {
      const name = attr.name.toLowerCase()
      if (!allowed.includes(name)) {
        child.removeAttribute(attr.name)
        continue
      }
      if (name === 'href' || name === 'src') {
        const safe = safeUrl(attr.value, tag === 'img')
        if (safe === null) child.removeAttribute(attr.name)
      }
    }
    if (tag === 'a') {
      child.setAttribute('target', '_blank')
      child.setAttribute('rel', 'noopener noreferrer nofollow')
    }
  }
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function parse(html) {
  return new DOMParser().parseFromString(`<!doctype html><body>${html}</body>`, 'text/html').body
}

export function sanitizeHtml(html) {
  const raw = String(html || '').trim()
  if (!raw) return ''
  if (typeof DOMParser === 'undefined') return escapeHtml(raw)
  const body = parse(raw)
  clean(body)
  return body.innerHTML.trim()
}

/** Plain text of an HTML fragment; `<br>` and block ends become line breaks. */
export function stripHtml(html) {
  const raw = String(html || '').trim()
  if (!raw) return ''
  const marked = raw.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
  if (typeof DOMParser === 'undefined') return marked.replace(/<[^>]*>/g, '').trim()
  const body = parse(marked)
  body.querySelectorAll('script,style').forEach((el) => el.remove())
  return (body.textContent || '')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
