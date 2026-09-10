import { Mark, Node as TiptapNode, mergeAttributes, type Editor, type JSONContent } from '@tiptap/core'
import {
  EditorContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  useEditor,
  type NodeViewProps,
} from '@tiptap/react'
import Placeholder from '@tiptap/extension-placeholder'
import TextAlign from '@tiptap/extension-text-align'
import { TableKit } from '@tiptap/extension-table'
import StarterKit from '@tiptap/starter-kit'
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import type { CommunityImageAttachment } from '../api/community'
import type { Translator } from '../../../shared/types'
import {
  COMMUNITY_BACKGROUND_COLORS,
  COMMUNITY_FONT_SIZES,
  COMMUNITY_IMAGE_MAX_HEIGHT,
  COMMUNITY_IMAGE_MAX_WIDTH,
  COMMUNITY_IMAGE_MIN_HEIGHT,
  COMMUNITY_IMAGE_MIN_WIDTH,
  COMMUNITY_TEXT_COLORS,
  EMPTY_COMMUNITY_DOCUMENT,
  toCommunityDocument,
  type CommunityRichTextDocument,
  type CommunityRichTextNode,
} from '../model/communityRichText'
import styles from './CommunityRichText.module.css'

type CommunityRichTextEditorProps = {
  attachments: CommunityImageAttachment[]
  disabled?: boolean
  initialDocument?: CommunityRichTextDocument | null
  onChange: (document: CommunityRichTextDocument) => void
  onUploadImages: (files: File[]) => Promise<CommunityImageAttachment[]>
  placeholder: string
  t: Translator
}

const FontSizeMark = createStyleMark('fontSize', 'size', 'font-size')
const TextColorMark = createStyleMark('textColor', 'color', 'color')
const BackgroundColorMark = createStyleMark('backgroundColor', 'color', 'background-color')
type EditorPopover = 'blockStyle' | 'textColor' | 'backgroundColor' | 'table'
type EditorBlockStyle = 'paragraph' | 'heading-1' | 'heading-2' | 'heading-3'
type ImageResizeDirection = 'e' | 's' | 'se'
type ImageDimensions = { width: number; height: number }
type ImageResizeSession = ImageDimensions & {
  aspectRatio: number
  direction: ImageResizeDirection
  pointerX: number
  pointerY: number
}

const AttachmentImage = TiptapNode.create<{ resizeLabel: string }>({
  name: 'image',
  inline: true,
  group: 'inline',
  atom: true,
  draggable: true,
  addOptions() {
    return { resizeLabel: 'Resize image' }
  },
  addAttributes() {
    return {
      attachmentId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-community-attachment-id'),
      },
      alt: { default: null },
      title: { default: null },
      width: { default: null, parseHTML: (element) => Number(element.getAttribute('width')) || null },
      height: { default: null, parseHTML: (element) => Number(element.getAttribute('height')) || null },
      src: { default: null },
    }
  },
  parseHTML() {
    return [{ tag: 'img[data-community-attachment-id]' }]
  },
  renderHTML({ HTMLAttributes }) {
    const attachmentId = String(HTMLAttributes.attachmentId ?? '')
    const width = normalizeImageDimension(
      HTMLAttributes.width,
      COMMUNITY_IMAGE_MIN_WIDTH,
      COMMUNITY_IMAGE_MAX_WIDTH,
    )
    const height = normalizeImageDimension(
      HTMLAttributes.height,
      COMMUNITY_IMAGE_MIN_HEIGHT,
      COMMUNITY_IMAGE_MAX_HEIGHT,
    )
    return ['img', mergeAttributes({
      'data-community-attachment-id': attachmentId,
      class: styles.editorImage,
      src: HTMLAttributes.src ?? '',
    }, {
      alt: HTMLAttributes.alt ?? '',
      height: height ?? undefined,
      title: HTMLAttributes.title ?? undefined,
      width: width ?? undefined,
    })]
  },
  addNodeView() {
    return ReactNodeViewRenderer(AttachmentImageNodeView)
  },
})

function AttachmentImageNodeView({
  editor,
  extension,
  getPos,
  node,
  selected,
  updateAttributes,
}: NodeViewProps) {
  const imageRef = useRef<HTMLImageElement>(null)
  const previewDimensionsRef = useRef<ImageDimensions | null>(null)
  const [previewDimensions, setPreviewDimensions] = useState<ImageDimensions | null>(null)
  const [resizeSession, setResizeSession] = useState<ImageResizeSession | null>(null)
  const storedWidth = normalizeImageDimension(
    node.attrs.width,
    COMMUNITY_IMAGE_MIN_WIDTH,
    COMMUNITY_IMAGE_MAX_WIDTH,
  )
  const storedHeight = normalizeImageDimension(
    node.attrs.height,
    COMMUNITY_IMAGE_MIN_HEIGHT,
    COMMUNITY_IMAGE_MAX_HEIGHT,
  )
  const dimensions = previewDimensions ?? (storedWidth && storedHeight
    ? { width: storedWidth, height: storedHeight }
    : null)

  useEffect(() => {
    if (!resizeSession) return
    const activeSession = resizeSession

    function handlePointerMove(event: PointerEvent) {
      const nextDimensions = resizeImage(
        activeSession,
        event.clientX - activeSession.pointerX,
        event.clientY - activeSession.pointerY,
        event.shiftKey,
      )
      previewDimensionsRef.current = nextDimensions
      setPreviewDimensions(nextDimensions)
    }

    function handlePointerUp() {
      const finalDimensions = previewDimensionsRef.current ?? {
        width: activeSession.width,
        height: activeSession.height,
      }
      updateAttributes(finalDimensions)
      previewDimensionsRef.current = null
      setPreviewDimensions(null)
      setResizeSession(null)
    }

    function handlePointerCancel() {
      previewDimensionsRef.current = null
      setPreviewDimensions(null)
      setResizeSession(null)
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp, { once: true })
    window.addEventListener('pointercancel', handlePointerCancel, { once: true })
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
      window.removeEventListener('pointercancel', handlePointerCancel)
    }
  }, [resizeSession, updateAttributes])

  function startResize(direction: ImageResizeDirection, event: ReactPointerEvent<HTMLButtonElement>) {
    if (!editor.isEditable || !imageRef.current) return
    event.preventDefault()
    event.stopPropagation()

    const position = getPos()
    if (typeof position === 'number') {
      editor.commands.setNodeSelection(position)
    }
    const bounds = imageRef.current.getBoundingClientRect()
    const initialDimensions = {
      width: clampImageDimension(bounds.width, COMMUNITY_IMAGE_MIN_WIDTH, COMMUNITY_IMAGE_MAX_WIDTH),
      height: clampImageDimension(bounds.height, COMMUNITY_IMAGE_MIN_HEIGHT, COMMUNITY_IMAGE_MAX_HEIGHT),
    }
    const naturalAspectRatio = imageRef.current.naturalWidth > 0 && imageRef.current.naturalHeight > 0
      ? imageRef.current.naturalWidth / imageRef.current.naturalHeight
      : initialDimensions.width / initialDimensions.height
    previewDimensionsRef.current = initialDimensions
    setPreviewDimensions(initialDimensions)
    setResizeSession({
      ...initialDimensions,
      aspectRatio: naturalAspectRatio,
      direction,
      pointerX: event.clientX,
      pointerY: event.clientY,
    })
  }

  return (
    <NodeViewWrapper
      as="span"
      className={`${styles.imageNodeView} ${dimensions ? styles.imageFrameSized : ''} ${selected ? styles.imageNodeViewSelected : ''}`}
      style={dimensions ? {
        aspectRatio: `${dimensions.width} / ${dimensions.height}`,
        width: `${dimensions.width}px`,
      } : undefined}
    >
      <img
        alt={String(node.attrs.alt ?? '')}
        className={styles.editorImage}
        draggable={false}
        ref={imageRef}
        src={String(node.attrs.src ?? '')}
        title={typeof node.attrs.title === 'string' ? node.attrs.title : undefined}
      />
      {selected && editor.isEditable ? IMAGE_RESIZE_DIRECTIONS.map((direction) => (
        <button
          aria-label={extension.options.resizeLabel}
          className={`${styles.imageResizeHandle} ${styles[`imageResizeHandle_${direction}`]}`}
          key={direction}
          onPointerDown={(event) => startResize(direction, event)}
          type="button"
        />
      )) : null}
    </NodeViewWrapper>
  )
}

const IMAGE_RESIZE_DIRECTIONS: ImageResizeDirection[] = ['e', 's', 'se']

export function CommunityRichTextEditor({
  attachments,
  disabled = false,
  initialDocument,
  onChange,
  onUploadImages,
  placeholder,
  t,
}: CommunityRichTextEditorProps) {
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [isDraggingImage, setIsDraggingImage] = useState(false)
  const [, setToolbarRevision] = useState(0)
  const editor = useEditor({
    content: addEditorImageSources(initialDocument ?? EMPTY_COMMUNITY_DOCUMENT, attachments),
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        link: {
          autolink: false,
          defaultProtocol: 'https',
          linkOnPaste: false,
          openOnClick: false,
        },
      }),
      FontSizeMark,
      TextColorMark,
      BackgroundColorMark,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TableKit.configure({ table: { resizable: false } }),
      AttachmentImage.configure({ resizeLabel: t('community.editor.resizeImage') }),
      Placeholder.configure({ placeholder }),
    ],
    immediatelyRender: false,
    onSelectionUpdate: () => setToolbarRevision((revision) => revision + 1),
    onUpdate: ({ editor: updatedEditor }) => {
      onChange(toCommunityDocument(updatedEditor.getJSON()))
      setToolbarRevision((revision) => revision + 1)
    },
  })

  async function uploadImages(files: File[]) {
    if (files.length === 0 || !editor) return

    setIsUploadingImage(true)
    const uploadedAttachments = await onUploadImages(files)
    setIsUploadingImage(false)
    if (uploadedAttachments.length === 0) return

    editor.chain().focus().insertContent(uploadedAttachments.map((attachment) => ({
      type: 'image',
      attrs: {
        attachmentId: attachment.id,
        alt: attachment.fileName,
        title: attachment.fileName,
        src: attachment.url,
      },
    }))).run()
  }

  function handleImageSelection(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    void uploadImages(files)
  }

  function handleImageDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setIsDraggingImage(false)
    if (disabled || isUploadingImage) return
    void uploadImages(Array.from(event.dataTransfer.files))
  }

  if (!editor) {
    return <div className={styles.editorLoading}>{t('community.editor.loading')}</div>
  }

  return (
    <div className={styles.editorShell} aria-disabled={disabled}>
      <EditorToolbar
        disabled={disabled}
        editor={editor}
        t={t}
      />
      <EditorContent className={styles.editorContent} editor={editor} />
      <div
        aria-label={t('community.editor.imageDropzone')}
        className={`${styles.imageUploadFooter} ${isDraggingImage ? styles.imageUploadFooterDragging : ''}`}
        onDragEnter={(event) => {
          event.preventDefault()
          if (!disabled && !isUploadingImage) setIsDraggingImage(true)
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setIsDraggingImage(false)
          }
        }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleImageDrop}
        role="group"
      >
        <div className={styles.imageUploadDescription}>
          <strong>{t('community.write.imagesLabel')}</strong>
          <span>{t('community.write.richTextImagesHelp')}</span>
        </div>
        <span className={styles.imageUsage}>
          {attachments.length}/5 · {formatAttachmentMegabytes(attachments)}/10MB
        </span>
        <label className={styles.imageUploadButton}>
          {isUploadingImage ? t('community.editor.imageUploading') : t('community.editor.image')}
          <input
            accept="image/jpeg,image/png,image/webp"
            disabled={disabled || isUploadingImage}
            multiple
            onChange={handleImageSelection}
            type="file"
          />
        </label>
      </div>
    </div>
  )
}

function EditorToolbar({
  disabled,
  editor,
  t,
}: {
  disabled: boolean
  editor: Editor
  t: Translator
}) {
  const [tableSize, setTableSize] = useState({ rows: 3, columns: 3 })
  const [openPopover, setOpenPopover] = useState<EditorPopover | null>(null)
  const toolbarRef = useRef<HTMLDivElement>(null)
  const blockType = getActiveBlockType(editor)
  const fontSize = String(editor.getAttributes('fontSize').size ?? '16px')
  const textColor = String(editor.getAttributes('textColor').color ?? '#374151')
  const backgroundColor = String(editor.getAttributes('backgroundColor').color ?? '#ffffff')

  useEffect(() => {
    if (!openPopover) return

    function isInsideActivePopover(target: EventTarget | null) {
      if (!(target instanceof globalThis.Node)) return false
      const activePopover = toolbarRef.current?.querySelector(
        `[data-editor-popover="${openPopover}"]`,
      )
      return Boolean(activePopover?.contains(target))
    }

    function closeOnOutsideInteraction(event: PointerEvent | FocusEvent) {
      if (!isInsideActivePopover(event.target)) setOpenPopover(null)
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpenPopover(null)
    }

    document.addEventListener('pointerdown', closeOnOutsideInteraction, true)
    document.addEventListener('focusin', closeOnOutsideInteraction, true)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideInteraction, true)
      document.removeEventListener('focusin', closeOnOutsideInteraction, true)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [openPopover])

  function setLink() {
    const current = String(editor.getAttributes('link').href ?? '')
    const href = window.prompt(t('community.editor.linkPrompt'), current || 'https://')
    if (href === null) {
      return
    }
    if (!href.trim()) {
      editor.chain().focus().unsetLink().run()
      return
    }
    try {
      const url = new URL(href.trim())
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        throw new Error('invalid protocol')
      }
      editor.chain().focus().extendMarkRange('link').setLink({ href: url.toString() }).run()
    } catch {
      window.alert(t('community.editor.linkInvalid'))
    }
  }

  return (
    <div className={styles.toolbar} ref={toolbarRef} role="toolbar" aria-label={t('community.editor.toolbar')}>
      <div className={styles.toolbarGroup}>
        <ToolbarButton
          disabled={disabled || !editor.can().chain().focus().undo().run()}
          label={t('community.editor.undo')}
          onClick={() => editor.chain().focus().undo().run()}
        >↶</ToolbarButton>
        <ToolbarButton
          disabled={disabled || !editor.can().chain().focus().redo().run()}
          label={t('community.editor.redo')}
          onClick={() => editor.chain().focus().redo().run()}
        >↷</ToolbarButton>
      </div>

      <div className={styles.toolbarGroup}>
        <BlockStylePicker
          activeStyle={blockType}
          disabled={disabled}
          isOpen={openPopover === 'blockStyle'}
          onClose={() => setOpenPopover(null)}
          onSelect={(style) => setBlockType(editor, style)}
          onToggle={() => setOpenPopover((current) => current === 'blockStyle' ? null : 'blockStyle')}
          t={t}
        />
        <select
          aria-label={t('community.editor.fontSize')}
          disabled={disabled}
          onChange={(event) => editor.chain().focus().setMark('fontSize', { size: event.target.value }).run()}
          value={fontSize}
        >
          {COMMUNITY_FONT_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
        </select>
      </div>

      <div className={styles.toolbarGroup}>
        <ToolbarButton active={editor.isActive('bold')} disabled={disabled} label={t('community.editor.bold')} onClick={() => editor.chain().focus().toggleBold().run()}><strong>B</strong></ToolbarButton>
        <ToolbarButton active={editor.isActive('italic')} disabled={disabled} label={t('community.editor.italic')} onClick={() => editor.chain().focus().toggleItalic().run()}><em>I</em></ToolbarButton>
        <ToolbarButton active={editor.isActive('underline')} disabled={disabled} label={t('community.editor.underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}><u>U</u></ToolbarButton>
        <ToolbarButton active={editor.isActive('strike')} disabled={disabled} label={t('community.editor.strike')} onClick={() => editor.chain().focus().toggleStrike().run()}><s>S</s></ToolbarButton>
      </div>

      <div className={styles.toolbarGroup}>
        <ColorPalette
          colors={COMMUNITY_TEXT_COLORS}
          currentColor={textColor}
          disabled={disabled}
          isOpen={openPopover === 'textColor'}
          label={t('community.editor.textColor')}
          onClose={() => setOpenPopover(null)}
          onSelect={(color) => editor.chain().focus().setMark('textColor', { color }).run()}
          onToggle={() => setOpenPopover((current) => current === 'textColor' ? null : 'textColor')}
          popoverId="textColor"
          variant="text"
        />
        <ColorPalette
          colors={COMMUNITY_BACKGROUND_COLORS}
          currentColor={backgroundColor}
          disabled={disabled}
          isOpen={openPopover === 'backgroundColor'}
          label={t('community.editor.backgroundColor')}
          onClose={() => setOpenPopover(null)}
          onSelect={(color) => editor.chain().focus().setMark('backgroundColor', { color }).run()}
          onToggle={() => setOpenPopover((current) => current === 'backgroundColor' ? null : 'backgroundColor')}
          popoverId="backgroundColor"
          variant="background"
        />
      </div>

      <div className={styles.toolbarGroup}>
        {(['left', 'center', 'right', 'justify'] as const).map((alignment) => (
          <ToolbarButton
            active={editor.isActive({ textAlign: alignment })}
            disabled={disabled}
            key={alignment}
            label={t(`community.editor.align.${alignment}`)}
            onClick={() => editor.chain().focus().setTextAlign(alignment).run()}
          >{alignment === 'left' ? '≡' : alignment === 'center' ? '≣' : alignment === 'right' ? '≡' : '▤'}</ToolbarButton>
        ))}
      </div>

      <div className={styles.toolbarGroup}>
        <ToolbarButton active={editor.isActive('bulletList')} disabled={disabled} label={t('community.editor.bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>•≡</ToolbarButton>
        <ToolbarButton active={editor.isActive('orderedList')} disabled={disabled} label={t('community.editor.orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>1≡</ToolbarButton>
        <ToolbarButton active={editor.isActive('blockquote')} disabled={disabled} label={t('community.editor.blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}>❝</ToolbarButton>
        <ToolbarButton active={editor.isActive('link')} disabled={disabled} label={t('community.editor.link')} onClick={setLink}>🔗</ToolbarButton>
        <ToolbarButton disabled={disabled} label={t('community.editor.horizontalRule')} onClick={() => editor.chain().focus().setHorizontalRule().run()}>―</ToolbarButton>
      </div>

      <div className={styles.toolbarGroup}>
        <div className={styles.tablePicker} data-editor-popover="table">
          <button
            aria-label={t('community.editor.insertTable')}
            aria-expanded={openPopover === 'table'}
            className={`${styles.toolbarButton} ${styles.tablePickerButton}`}
            disabled={disabled}
            onClick={() => setOpenPopover((current) => current === 'table' ? null : 'table')}
            title={t('community.editor.insertTable')}
            type="button"
          >
            <span aria-hidden="true">▦</span>
            <span aria-hidden="true" className={styles.paletteChevron}>▾</span>
          </button>
          {openPopover === 'table' ? (
            <div className={styles.tablePickerPopover}>
              <strong>{tableSize.rows} × {tableSize.columns}</strong>
              <div className={styles.tablePickerGrid}>
                {Array.from({ length: 100 }, (_, index) => {
                  const rows = Math.floor(index / 10) + 1
                  const columns = (index % 10) + 1
                  const isSelected = rows <= tableSize.rows && columns <= tableSize.columns
                  return (
                    <button
                      aria-label={`${rows} × ${columns}`}
                      className={isSelected ? styles.tableCellSelected : undefined}
                      key={`${rows}-${columns}`}
                      onClick={() => {
                        editor.chain().focus().insertTable({ rows, cols: columns, withHeaderRow: false }).run()
                        setOpenPopover(null)
                      }}
                      onFocus={() => setTableSize({ rows, columns })}
                      onMouseEnter={() => setTableSize({ rows, columns })}
                      type="button"
                    />
                  )
                })}
              </div>
            </div>
          ) : null}
        </div>
        {editor.isActive('table') ? (
          <>
            <ToolbarButton disabled={disabled} label={t('community.editor.addRow')} onClick={() => editor.chain().focus().addRowAfter().run()}>+↕</ToolbarButton>
            <ToolbarButton disabled={disabled} label={t('community.editor.addColumn')} onClick={() => editor.chain().focus().addColumnAfter().run()}>+↔</ToolbarButton>
            <ToolbarButton disabled={disabled} label={t('community.editor.deleteRow')} onClick={() => editor.chain().focus().deleteRow().run()}>−↕</ToolbarButton>
            <ToolbarButton disabled={disabled} label={t('community.editor.deleteColumn')} onClick={() => editor.chain().focus().deleteColumn().run()}>−↔</ToolbarButton>
            <ToolbarButton disabled={disabled} label={t('community.editor.deleteTable')} onClick={() => editor.chain().focus().deleteTable().run()}>×▦</ToolbarButton>
          </>
        ) : null}
        {editor.isActive('image') ? (
          <ToolbarButton
            disabled={disabled}
            label={t('community.editor.deleteImage')}
            onClick={() => editor.chain().focus().deleteSelection().run()}
          >×🖼</ToolbarButton>
        ) : null}
      </div>
    </div>
  )
}

function BlockStylePicker({
  activeStyle,
  disabled,
  isOpen,
  onClose,
  onSelect,
  onToggle,
  t,
}: {
  activeStyle: EditorBlockStyle
  disabled: boolean
  isOpen: boolean
  onClose: () => void
  onSelect: (style: EditorBlockStyle) => void
  onToggle: () => void
  t: Translator
}) {
  const options: Array<{
    description: Parameters<Translator>[0]
    label: Parameters<Translator>[0]
    style: EditorBlockStyle
  }> = [
    {
      description: 'community.editor.paragraphDescription',
      label: 'community.editor.paragraph',
      style: 'paragraph',
    },
    {
      description: 'community.editor.heading1Description',
      label: 'community.editor.heading1',
      style: 'heading-1',
    },
    {
      description: 'community.editor.heading2Description',
      label: 'community.editor.heading2',
      style: 'heading-2',
    },
    {
      description: 'community.editor.heading3Description',
      label: 'community.editor.heading3',
      style: 'heading-3',
    },
  ]
  const activeOption = options.find((option) => option.style === activeStyle) ?? options[0]

  return (
    <div className={styles.blockStylePicker} data-editor-popover="blockStyle">
      <button
        aria-expanded={isOpen}
        aria-label={t('community.editor.blockType')}
        className={styles.blockStyleButton}
        disabled={disabled}
        onClick={onToggle}
        type="button"
      >
        <span aria-hidden="true" className={styles.blockStyleIcon}>T</span>
        <span>{t(activeOption.label)}</span>
        <span aria-hidden="true" className={styles.paletteChevron}>▾</span>
      </button>
      {isOpen ? (
        <div className={styles.blockStylePopover}>
          {options.map((option) => (
            <button
              aria-pressed={activeStyle === option.style}
              className={styles.blockStyleOption}
              key={option.style}
              onClick={() => {
                onSelect(option.style)
                onClose()
              }}
              type="button"
            >
              <span className={styles[`blockStylePreview_${option.style.replace('-', '_')}`]}>
                {t(option.label)}
              </span>
              <small>{t(option.description)}</small>
              {activeStyle === option.style ? <b aria-hidden="true">✓</b> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function ColorPalette({
  colors,
  currentColor,
  disabled,
  isOpen,
  label,
  onClose,
  onSelect,
  onToggle,
  popoverId,
  variant,
}: {
  colors: readonly string[]
  currentColor: string
  disabled: boolean
  isOpen: boolean
  label: string
  onClose: () => void
  onSelect: (color: string) => void
  onToggle: () => void
  popoverId: Exclude<EditorPopover, 'table'>
  variant: 'text' | 'background'
}) {
  return (
    <div className={styles.colorPalette} data-editor-popover={popoverId}>
      <button
        aria-label={label}
        aria-expanded={isOpen}
        className={styles.colorPaletteButton}
        disabled={disabled}
        onClick={onToggle}
        title={label}
        type="button"
      >
        <span
          className={variant === 'text' ? styles.textColorPreview : styles.backgroundColorPreview}
          style={variant === 'text' ? { color: currentColor } : { backgroundColor: currentColor }}
        >A</span>
        <span aria-hidden="true" className={styles.paletteChevron}>▾</span>
      </button>
      {isOpen ? (
        <div className={styles.colorPalettePopover}>
          <span>{label}</span>
          <div className={styles.colorPaletteGrid}>
            {colors.map((color, index) => (
              <button
                aria-label={`${label} ${index + 1}`}
                aria-pressed={currentColor === color}
                className={styles.colorChip}
                key={color}
                onClick={() => {
                  onSelect(color)
                  onClose()
                }}
                style={{ backgroundColor: color }}
                type="button"
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function formatAttachmentMegabytes(attachments: CommunityImageAttachment[]) {
  const megabytes = attachments.reduce(
    (total, attachment) => total + (attachment.size ?? 0),
    0,
  ) / 1024 / 1024
  return megabytes.toFixed(megabytes > 0 ? 1 : 0)
}

function ToolbarButton({
  active = false,
  children,
  disabled,
  label,
  onClick,
}: {
  active?: boolean
  children: ReactNode
  disabled: boolean
  label: string
  onClick: () => void
}) {
  return (
    <button
      aria-label={label}
      aria-pressed={active}
      className={styles.toolbarButton}
      disabled={disabled}
      onClick={onClick}
      title={label}
      type="button"
    >
      {children}
    </button>
  )
}

function addEditorImageSources(
  document: CommunityRichTextDocument,
  attachments: CommunityImageAttachment[],
): JSONContent {
  const attachmentUrls = new Map(attachments.map((attachment) => [attachment.id, attachment.url]))

  function visit(node: CommunityRichTextNode): JSONContent {
    const attrs = node.type === 'image'
      ? {
          ...node.attrs,
          src: attachmentUrls.get(String(node.attrs?.attachmentId ?? '')) ?? '',
        }
      : node.attrs

    return {
      ...node,
      attrs,
      content: node.content?.map(visit),
    }
  }

  return {
    ...document,
    content: document.content.map(visit),
  }
}

function createStyleMark(name: string, attribute: string, cssProperty: string) {
  return Mark.create({
    name,
    addAttributes() {
      return {
        [attribute]: {
          default: null,
          parseHTML: (element) => element.style.getPropertyValue(cssProperty) || null,
        },
      }
    },
    parseHTML() {
      return [{ tag: `span[style*="${cssProperty}"]` }]
    },
    renderHTML({ HTMLAttributes }) {
      const value = HTMLAttributes[attribute]
      return ['span', { style: value ? `${cssProperty}: ${value}` : undefined }, 0]
    },
  })
}

function getActiveBlockType(editor: Editor): EditorBlockStyle {
  if (editor.isActive('heading', { level: 1 })) return 'heading-1'
  if (editor.isActive('heading', { level: 2 })) return 'heading-2'
  if (editor.isActive('heading', { level: 3 })) return 'heading-3'
  return 'paragraph'
}

function setBlockType(editor: Editor, value: EditorBlockStyle) {
  if (value === 'heading-1') {
    editor.chain().focus().setHeading({ level: 1 }).run()
  } else if (value === 'heading-2') {
    editor.chain().focus().setHeading({ level: 2 }).run()
  } else if (value === 'heading-3') {
    editor.chain().focus().setHeading({ level: 3 }).run()
  } else {
    editor.chain().focus().setParagraph().run()
  }
}

function resizeImage(
  session: ImageResizeSession,
  deltaX: number,
  deltaY: number,
  shiftKey: boolean,
): ImageDimensions {
  const preserveAspectRatio = session.direction === 'se' ? !shiftKey : shiftKey
  if (preserveAspectRatio) {
    return resizeImageWithAspectRatio(session, deltaX, deltaY)
  }

  const width = session.direction === 'e' || session.direction === 'se'
    ? session.width + deltaX
    : session.width
  const height = session.direction === 's' || session.direction === 'se'
    ? session.height + deltaY
    : session.height

  return {
    width: clampImageDimension(width, COMMUNITY_IMAGE_MIN_WIDTH, COMMUNITY_IMAGE_MAX_WIDTH),
    height: clampImageDimension(height, COMMUNITY_IMAGE_MIN_HEIGHT, COMMUNITY_IMAGE_MAX_HEIGHT),
  }
}

function resizeImageWithAspectRatio(
  session: ImageResizeSession,
  deltaX: number,
  deltaY: number,
): ImageDimensions {
  const widthChangeRatio = Math.abs(deltaX / session.width)
  const heightChangeRatio = Math.abs(deltaY / session.height)
  const requestedWidth = session.direction === 's'
    ? (session.height + deltaY) * session.aspectRatio
    : session.direction === 'e'
      ? session.width + deltaX
      : widthChangeRatio >= heightChangeRatio
        ? session.width + deltaX
        : (session.height + deltaY) * session.aspectRatio
  const minimumWidth = Math.max(
    COMMUNITY_IMAGE_MIN_WIDTH,
    COMMUNITY_IMAGE_MIN_HEIGHT * session.aspectRatio,
  )
  const maximumWidth = Math.min(
    COMMUNITY_IMAGE_MAX_WIDTH,
    COMMUNITY_IMAGE_MAX_HEIGHT * session.aspectRatio,
  )
  const width = clampImageDimension(requestedWidth, minimumWidth, maximumWidth)

  return {
    width,
    height: clampImageDimension(
      width / session.aspectRatio,
      COMMUNITY_IMAGE_MIN_HEIGHT,
      COMMUNITY_IMAGE_MAX_HEIGHT,
    ),
  }
}

function normalizeImageDimension(value: unknown, minimum: number, maximum: number) {
  const dimension = Number(value)
  return Number.isFinite(dimension) && dimension >= minimum && dimension <= maximum
    ? Math.round(dimension)
    : null
}

function clampImageDimension(value: number, minimum: number, maximum: number) {
  return Math.round(Math.min(maximum, Math.max(minimum, value)))
}
