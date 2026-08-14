import type { JSONContent } from '@tiptap/core'

export const COMMUNITY_RICH_TEXT_SCHEMA_VERSION = 1 as const
export const COMMUNITY_DOCUMENT_MAX_BYTES = 256 * 1024
export const COMMUNITY_DOCUMENT_MAX_TEXT_LENGTH = 10_000
export const COMMUNITY_DOCUMENT_MAX_NODES = 2_000
export const COMMUNITY_DOCUMENT_MAX_DEPTH = 20
export const COMMUNITY_TABLE_MAX_ROWS = 50
export const COMMUNITY_TABLE_MAX_COLUMNS = 20
export const COMMUNITY_IMAGE_MIN_WIDTH = 80
export const COMMUNITY_IMAGE_MAX_WIDTH = 1_600
export const COMMUNITY_IMAGE_MIN_HEIGHT = 60
export const COMMUNITY_IMAGE_MAX_HEIGHT = 1_200

export const COMMUNITY_FONT_SIZES = [
  '12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px',
] as const
export const COMMUNITY_TEXT_COLORS = [
  '#000000', '#374151', '#6b7280', '#ffffff', '#dc2626', '#ea580c',
  '#ca8a04', '#16a34a', '#2563eb', '#7c3aed', '#db2777',
] as const
export const COMMUNITY_BACKGROUND_COLORS = [
  '#fef2f2', '#fff7ed', '#fefce8', '#f0fdf4', '#eff6ff', '#f5f3ff',
  '#fdf2f8', '#f3f4f6', '#ffffff',
] as const

export type CommunityFontSize = typeof COMMUNITY_FONT_SIZES[number]
export type CommunityTextColor = typeof COMMUNITY_TEXT_COLORS[number]
export type CommunityBackgroundColor = typeof COMMUNITY_BACKGROUND_COLORS[number]
export type CommunityTextAlign = 'left' | 'center' | 'right' | 'justify'

export type CommunityRichTextMark =
  | { type: 'bold' | 'italic' | 'underline' | 'strike' }
  | { type: 'fontSize'; attrs: { size: CommunityFontSize } }
  | { type: 'textColor'; attrs: { color: CommunityTextColor } }
  | { type: 'backgroundColor'; attrs: { color: CommunityBackgroundColor } }
  | { type: 'link'; attrs: { href: string } }

export type CommunityRichTextNode = {
  type: string
  attrs?: Record<string, unknown>
  content?: CommunityRichTextNode[]
  marks?: CommunityRichTextMark[]
  text?: string
}

export type CommunityRichTextDocument = {
  type: 'doc'
  content: CommunityRichTextNode[]
}

export type CommunityDocumentValidationError =
  | 'documentTooLarge'
  | 'textTooLong'
  | 'documentTooComplex'
  | 'tableTooLarge'

export const EMPTY_COMMUNITY_DOCUMENT: CommunityRichTextDocument = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
}

const allowedSimpleMarks = new Set(['bold', 'italic', 'underline', 'strike'])
const allowedTextAlignments = new Set<CommunityTextAlign>(['left', 'center', 'right', 'justify'])
const allowedNodeTypes = new Set([
  'paragraph', 'heading', 'text', 'bulletList', 'orderedList', 'listItem', 'blockquote',
  'horizontalRule', 'table', 'tableRow', 'tableHeader', 'tableCell', 'image',
])

export function toCommunityDocument(value: JSONContent): CommunityRichTextDocument {
  const content = (value.content ?? [])
    .map(sanitizeNode)
    .filter((node): node is CommunityRichTextNode => Boolean(node))

  return {
    type: 'doc',
    content: content.length > 0 ? content : [{ type: 'paragraph' }],
  }
}

export function hasCommunityDocumentContent(document: CommunityRichTextDocument) {
  return getCommunityDocumentText(document).trim().length > 0
    || getCommunityDocumentAttachmentIds(document).length > 0
}

export function getCommunityDocumentText(document: CommunityRichTextDocument) {
  const parts: string[] = []
  walkNodes(document.content, (node) => {
    if (node.type === 'text' && node.text) {
      parts.push(node.text)
    } else if (isBlockBoundary(node.type) && parts.at(-1) !== '\n') {
      parts.push('\n')
    }
  })
  return parts.join('').replace(/\n{3,}/g, '\n\n').trim()
}

export function getCommunityDocumentAttachmentIds(document: CommunityRichTextDocument) {
  const attachmentIds = new Set<string>()
  walkNodes(document.content, (node) => {
    if (node.type === 'image' && typeof node.attrs?.attachmentId === 'string') {
      attachmentIds.add(node.attrs.attachmentId)
    }
  })
  return [...attachmentIds]
}

export function removeCommunityDocumentImage(
  document: CommunityRichTextDocument,
  attachmentId: string,
): CommunityRichTextDocument {
  return {
    type: 'doc',
    content: removeImageNodes(document.content, attachmentId),
  }
}

export function validateCommunityDocument(
  document: CommunityRichTextDocument,
): CommunityDocumentValidationError | null {
  if (new TextEncoder().encode(JSON.stringify(document)).byteLength > COMMUNITY_DOCUMENT_MAX_BYTES) {
    return 'documentTooLarge'
  }
  if (getCommunityDocumentText(document).length > COMMUNITY_DOCUMENT_MAX_TEXT_LENGTH) {
    return 'textTooLong'
  }

  let nodeCount = 0
  let maxDepth = 0
  let tableTooLarge = false
  function inspect(nodes: CommunityRichTextNode[], depth: number) {
    maxDepth = Math.max(maxDepth, depth)
    nodes.forEach((node) => {
      nodeCount += 1
      if (node.type === 'table') {
        const rows = node.content ?? []
        const columnCount = rows.reduce(
          (largest, row) => Math.max(largest, row.content?.length ?? 0),
          0,
        )
        tableTooLarge ||= rows.length > COMMUNITY_TABLE_MAX_ROWS
          || columnCount > COMMUNITY_TABLE_MAX_COLUMNS
      }
      if (node.content) inspect(node.content, depth + 1)
    })
  }
  inspect(document.content, 1)

  if (tableTooLarge) return 'tableTooLarge'
  if (nodeCount > COMMUNITY_DOCUMENT_MAX_NODES || maxDepth > COMMUNITY_DOCUMENT_MAX_DEPTH) {
    return 'documentTooComplex'
  }
  return null
}

function sanitizeNode(node: JSONContent): CommunityRichTextNode | null {
  const type = node.type
  if (!type || !allowedNodeTypes.has(type)) {
    return null
  }
  if (type === 'text') {
    if (!node.text) {
      return null
    }
    const marks = (node.marks ?? [])
      .map(sanitizeMark)
      .filter((mark): mark is CommunityRichTextMark => Boolean(mark))
    return { type, text: node.text, ...(marks.length > 0 ? { marks } : {}) }
  }

  const content = (node.content ?? [])
    .map(sanitizeNode)
    .filter((child): child is CommunityRichTextNode => Boolean(child))
  const attrs = sanitizeNodeAttrs(type, node.attrs ?? {})
  return {
    type,
    ...(Object.keys(attrs).length > 0 ? { attrs } : {}),
    ...(content.length > 0 ? { content } : {}),
  }
}

function sanitizeMark(mark: JSONContent): CommunityRichTextMark | null {
  if (!mark.type) {
    return null
  }
  if (allowedSimpleMarks.has(mark.type)) {
    return { type: mark.type as 'bold' | 'italic' | 'underline' | 'strike' }
  }
  if (mark.type === 'fontSize' && COMMUNITY_FONT_SIZES.includes(mark.attrs?.size as CommunityFontSize)) {
    return { type: 'fontSize', attrs: { size: mark.attrs?.size as CommunityFontSize } }
  }
  if (mark.type === 'textColor' && COMMUNITY_TEXT_COLORS.includes(mark.attrs?.color as CommunityTextColor)) {
    return { type: 'textColor', attrs: { color: mark.attrs?.color as CommunityTextColor } }
  }
  if (
    mark.type === 'backgroundColor'
    && COMMUNITY_BACKGROUND_COLORS.includes(mark.attrs?.color as CommunityBackgroundColor)
  ) {
    return {
      type: 'backgroundColor',
      attrs: { color: mark.attrs?.color as CommunityBackgroundColor },
    }
  }
  if (mark.type === 'link' && typeof mark.attrs?.href === 'string' && isSafeHttpUrl(mark.attrs.href)) {
    return { type: 'link', attrs: { href: mark.attrs.href } }
  }
  return null
}

function sanitizeNodeAttrs(type: string, attrs: Record<string, unknown>) {
  if (type === 'heading') {
    const level = Number(attrs.level)
    return {
      level: Number.isInteger(level) && level >= 1 && level <= 6 ? level : 2,
      ...sanitizeTextAlign(attrs.textAlign),
    }
  }
  if (type === 'paragraph') {
    return sanitizeTextAlign(attrs.textAlign)
  }
  if (type === 'orderedList') {
    const start = Number(attrs.start)
    return Number.isInteger(start) && start >= 1 && start <= 999 ? { start } : {}
  }
  if (type === 'image' && typeof attrs.attachmentId === 'string') {
    const width = sanitizeImageDimension(
      attrs.width,
      COMMUNITY_IMAGE_MIN_WIDTH,
      COMMUNITY_IMAGE_MAX_WIDTH,
    )
    const height = sanitizeImageDimension(
      attrs.height,
      COMMUNITY_IMAGE_MIN_HEIGHT,
      COMMUNITY_IMAGE_MAX_HEIGHT,
    )
    const dimensions = width !== null && height !== null ? { width, height } : {}
    return {
      attachmentId: attrs.attachmentId,
      ...(typeof attrs.alt === 'string' && attrs.alt ? { alt: attrs.alt.slice(0, 300) } : {}),
      ...(typeof attrs.title === 'string' && attrs.title ? { title: attrs.title.slice(0, 300) } : {}),
      ...dimensions,
    }
  }
  return {}
}

function sanitizeImageDimension(value: unknown, minimum: number, maximum: number) {
  const dimension = Number(value)
  return Number.isInteger(dimension) && dimension >= minimum && dimension <= maximum
    ? dimension
    : null
}

function sanitizeTextAlign(value: unknown) {
  return typeof value === 'string' && allowedTextAlignments.has(value as CommunityTextAlign)
    ? { textAlign: value as CommunityTextAlign }
    : {}
}

function isSafeHttpUrl(value: string) {
  try {
    const url = new URL(value)
    return (url.protocol === 'http:' || url.protocol === 'https:') && Boolean(url.host)
  } catch {
    return false
  }
}

function walkNodes(nodes: CommunityRichTextNode[], visit: (node: CommunityRichTextNode) => void) {
  nodes.forEach((node) => {
    visit(node)
    if (node.content) {
      walkNodes(node.content, visit)
    }
  })
}

function removeImageNodes(nodes: CommunityRichTextNode[], attachmentId: string): CommunityRichTextNode[] {
  return nodes
    .filter((node) => !(node.type === 'image' && node.attrs?.attachmentId === attachmentId))
    .map((node) => node.content
      ? { ...node, content: removeImageNodes(node.content, attachmentId) }
      : node)
}

function isBlockBoundary(type: string) {
  return type === 'paragraph' || type === 'heading' || type === 'listItem'
    || type === 'blockquote' || type === 'tableRow' || type === 'horizontalRule'
}
