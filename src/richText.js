// Text fields can stay plain or become simple formatted text.
// Only a short list of tags is kept, so a backup cannot carry scripts.
// Part and tool balloons keep their data attributes so a step stays linked
// to the imported BOM and the master tool list.

const ALLOWED = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'UL', 'OL', 'LI', 'BR', 'P', 'DIV', 'SPAN'])

export function looksLikeHtml(value) {
  return /<\/?[a-z][\s\S]*>/i.test(String(value ?? ''))
}

export function isRefId(value) {
  return /^[A-Za-z0-9_-]{1,80}$/.test(String(value || ''))
}

function wrapChildren(node, tag) {
  const wrapper = node.ownerDocument.createElement(tag)
  wrapper.append(...node.childNodes)
  node.append(wrapper)
}

function keepRefSpan(node) {
  const bomLineId = node.getAttribute('data-bom-line') || ''
  const toolId = node.getAttribute('data-tool') || ''
  if (!isRefId(bomLineId) && !isRefId(toolId)) return false
  const span = node.ownerDocument.createElement('span')
  if (isRefId(bomLineId)) {
    span.setAttribute('data-bom-line', bomLineId)
    span.setAttribute('class', 'part-ref')
  } else {
    span.setAttribute('data-tool', toolId)
    span.setAttribute('class', 'tool-ref')
  }
  span.setAttribute('contenteditable', 'false')
  span.textContent = (node.textContent || '').replace(/\s+/g, ' ').trim()
  node.replaceWith(span)
  return true
}

function sanitizeNode(node) {
  for (const child of [...node.childNodes]) {
    if (child.nodeType === Node.TEXT_NODE) continue
    if (child.nodeType !== Node.ELEMENT_NODE) {
      child.remove()
      continue
    }
    if (child.tagName === 'SPAN' && keepRefSpan(child)) continue
    sanitizeNode(child)
    if (child.tagName === 'SPAN') {
      if (keepRefSpan(child)) continue
      const style = child.getAttribute('style') || ''
      if (/text-decoration:[^;"]*underline/i.test(style)) wrapChildren(child, 'u')
      if (/font-style:\s*italic/i.test(style)) wrapChildren(child, 'i')
      if (/font-weight:\s*(bold|[6-9]00)/i.test(style)) wrapChildren(child, 'b')
      child.replaceWith(...child.childNodes)
      continue
    }
    if (!ALLOWED.has(child.tagName)) {
      child.replaceWith(...child.childNodes)
      continue
    }
    for (const attr of [...child.attributes]) child.removeAttribute(attr.name)
  }
}

export function sanitizeHtml(value) {
  const text = String(value ?? '')
  if (!looksLikeHtml(text) || typeof DOMParser === 'undefined') return text
  const doc = new DOMParser().parseFromString(text, 'text/html')
  sanitizeNode(doc.body)
  return doc.body.innerHTML
}

export function plainText(value) {
  const text = String(value ?? '').replace(/\u00a0/g, ' ')
  if (!looksLikeHtml(text) || typeof DOMParser === 'undefined') return text.trim()
  const doc = new DOMParser().parseFromString(sanitizeHtml(text), 'text/html')
  return (doc.body.textContent || '').replace(/\u00a0/g, ' ').trim()
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function rewriteAttr(html, attribute, className, items) {
  const pattern = new RegExp(`<span\\b[^>]*\\b${attribute}="([^"]+)"[^>]*>[\\s\\S]*?<\\/span>`, 'gi')
  return String(html || '').replace(pattern, (match, id) => {
    const item = items.get(id)
    if (!item) return ''
    return `<span ${attribute}="${id}" class="${className}" contenteditable="false">${item.balloon}</span>`
  })
}

export function rewriteLinkedHtml(html, parts, tools) {
  return rewriteAttr(
    rewriteAttr(html, 'data-bom-line', 'part-ref', parts || new Map()),
    'data-tool',
    'tool-ref',
    tools || new Map(),
  )
}

export function toEditorHtml(value, parts, tools) {
  const text = String(value ?? '')
  if (!text.trim()) return ''
  const html = looksLikeHtml(text) ? sanitizeHtml(text) : escapeHtml(text).replaceAll('\n', '<br>')
  if (!parts && !tools) return html
  return rewriteLinkedHtml(html, parts, tools)
}
