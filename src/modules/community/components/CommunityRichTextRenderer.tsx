import { Fragment, type CSSProperties, type ReactNode } from 'react'
import type { CommunityImageAttachment } from '../api/community'
import type {
  CommunityRichTextMark,
  CommunityRichTextNode,
  CommunityRichTextDocument,
} from '../model/communityRichText'
import styles from './CommunityRichText.module.css'

export function CommunityRichTextRenderer({
  attachments,
  document,
}: {
  attachments: CommunityImageAttachment[]
  document: CommunityRichTextDocument
}) {
  const attachmentMap = new Map(attachments.map((attachment) => [attachment.id, attachment]))
  return (
    <div className={styles.richTextDocument}>
      {renderNodes(document.content, attachmentMap)}
    </div>
  )
}

function renderNodes(
  nodes: CommunityRichTextNode[] | undefined,
  attachments: Map<string, CommunityImageAttachment>,
): ReactNode {
  return nodes?.map((node, index) => (
    <Fragment key={`${node.type}-${index}`}>{renderNode(node, attachments)}</Fragment>
  ))
}

function renderNode(node: CommunityRichTextNode, attachments: Map<string, CommunityImageAttachment>): ReactNode {
  const children = renderNodes(node.content, attachments)
  const alignStyle = getAlignmentStyle(node)

  switch (node.type) {
    case 'text':
      return applyMarks(node.text ?? '', node.marks ?? [])
    case 'paragraph':
      return <p style={alignStyle}>{children}</p>
    case 'heading': {
      const level = Number(node.attrs?.level)
      if (level === 1) return <h1 style={alignStyle}>{children}</h1>
      if (level === 2) return <h2 style={alignStyle}>{children}</h2>
      if (level === 3) return <h3 style={alignStyle}>{children}</h3>
      if (level === 4) return <h4 style={alignStyle}>{children}</h4>
      if (level === 5) return <h5 style={alignStyle}>{children}</h5>
      return <h6 style={alignStyle}>{children}</h6>
    }
    case 'bulletList':
      return <ul>{children}</ul>
    case 'orderedList':
      return <ol start={typeof node.attrs?.start === 'number' ? node.attrs.start : undefined}>{children}</ol>
    case 'listItem':
      return <li>{children}</li>
    case 'blockquote':
      return <blockquote>{children}</blockquote>
    case 'horizontalRule':
      return <hr />
    case 'table':
      return <div className={styles.tableScroll}><table><tbody>{children}</tbody></table></div>
    case 'tableRow':
      return <tr>{children}</tr>
    case 'tableHeader':
      return <th>{children}</th>
    case 'tableCell':
      return <td>{children}</td>
    case 'image': {
      const attachmentId = typeof node.attrs?.attachmentId === 'string' ? node.attrs.attachmentId : ''
      const attachment = attachments.get(attachmentId)
      if (!attachment) return null
      const dimensions = getImageDimensions(node)
      return (
        <span
          className={`${styles.richTextImageFrame} ${dimensions ? styles.imageFrameSized : ''}`}
          style={dimensions ? {
            aspectRatio: `${dimensions.width} / ${dimensions.height}`,
            width: `min(100%, ${dimensions.width}px)`,
          } : undefined}
        >
          <img
            alt={typeof node.attrs?.alt === 'string' ? node.attrs.alt : attachment.fileName}
            src={attachment.url}
            title={typeof node.attrs?.title === 'string' ? node.attrs.title : undefined}
          />
        </span>
      )
    }
    default:
      return null
  }
}

function getImageDimensions(node: CommunityRichTextNode) {
  const width = Number(node.attrs?.width)
  const height = Number(node.attrs?.height)
  return Number.isInteger(width) && Number.isInteger(height) && width > 0 && height > 0
    ? { width, height }
    : null
}

function applyMarks(value: ReactNode, marks: CommunityRichTextMark[]) {
  return marks.reduce<ReactNode>((content, mark, index) => {
    const key = `${mark.type}-${index}`
    switch (mark.type) {
      case 'bold': return <strong key={key}>{content}</strong>
      case 'italic': return <em key={key}>{content}</em>
      case 'underline': return <u key={key}>{content}</u>
      case 'strike': return <s key={key}>{content}</s>
      case 'fontSize': return <span key={key} style={{ fontSize: mark.attrs.size }}>{content}</span>
      case 'textColor': return <span key={key} style={{ color: mark.attrs.color }}>{content}</span>
      case 'backgroundColor': return <span key={key} style={{ backgroundColor: mark.attrs.color }}>{content}</span>
      case 'link': return isSafeHttpUrl(mark.attrs.href)
        ? <a href={mark.attrs.href} key={key} rel="noopener noreferrer" target="_blank">{content}</a>
        : <Fragment key={key}>{content}</Fragment>
    }
  }, value)
}

function isSafeHttpUrl(value: string) {
  try {
    const url = new URL(value)
    return (url.protocol === 'http:' || url.protocol === 'https:') && Boolean(url.host)
  } catch {
    return false
  }
}

function getAlignmentStyle(node: CommunityRichTextNode): CSSProperties | undefined {
  const alignment = node.attrs?.textAlign
  return alignment === 'left' || alignment === 'center' || alignment === 'right' || alignment === 'justify'
    ? { textAlign: alignment }
    : undefined
}
