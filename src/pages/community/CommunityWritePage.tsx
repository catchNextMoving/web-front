import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import {
  CommunityLayout,
  type CommunityChromeProps,
} from '../../features/community/CommunityLayout'
import { CommunityRichTextEditor } from '../../features/community/CommunityRichTextEditor'
import {
  COMMUNITY_RICH_TEXT_SCHEMA_VERSION,
  EMPTY_COMMUNITY_DOCUMENT,
  getCommunityDocumentAttachmentIds,
  hasCommunityDocumentContent,
  validateCommunityDocument,
  type CommunityDocumentValidationError,
  type CommunityRichTextDocument,
} from '../../features/community/communityRichText'
import {
  getCommunityCategoryLabel,
  isAdminRole,
  isCommunityCategory,
} from '../../features/community/communityPresentation'
import {
  CommunityApiError,
  createCommunityPost,
  deleteCommunityImage,
  getCommunityPostForEdit,
  isCommunityPostAuthor,
  uploadCommunityImage,
  updateCommunityPost,
  type CommunityImageAttachment,
  type CommunityPost,
} from '../../lib/api/community'
import type { Locale } from '../../i18n/messages'
import styles from '../../features/community/Community.module.css'

type CommunityWritePageProps = CommunityChromeProps & {
  showToast: (message: string, tone?: 'error' | 'info' | 'success') => void
}

type Draft = {
  title: string
  document: CommunityRichTextDocument
}

type DraftKey = 'main' | Locale
type EditLoadStatus = 'idle' | 'loading' | 'ready' | 'error' | 'notFound' | 'forbidden'

const maxAttachmentTotalBytes = 10 * 1024 * 1024
const maxAttachmentCount = 5
const acceptedAttachmentTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
const pendingEditPostRequests = new Map<string, Promise<CommunityPost | null>>()

function createEmptyDrafts(): Record<DraftKey, Draft> {
  return {
    main: { title: '', document: structuredClone(EMPTY_COMMUNITY_DOCUMENT) },
    ko: { title: '', document: structuredClone(EMPTY_COMMUNITY_DOCUMENT) },
    en: { title: '', document: structuredClone(EMPTY_COMMUNITY_DOCUMENT) },
  }
}

function loadCommunityPostForEdit(postId: string) {
  const pendingRequest = pendingEditPostRequests.get(postId)
  if (pendingRequest) {
    return pendingRequest
  }

  const request = getCommunityPostForEdit(postId)
  pendingEditPostRequests.set(postId, request)
  const clearPendingRequest = () => {
    if (pendingEditPostRequests.get(postId) === request) {
      pendingEditPostRequests.delete(postId)
    }
  }
  void request.then(clearPendingRequest, clearPendingRequest)
  return request
}

function getSubmitErrorMessage(error: unknown, fallback: string) {
  if (!(error instanceof CommunityApiError)) return fallback

  const fieldReason = error.fieldErrors
    .map(({ reason }) => reason.trim())
    .find(Boolean)
  const serverMessage = error.message.trim()
  const message = fieldReason
    || (error.status < 500 && serverMessage && serverMessage !== 'Community request failed'
      ? serverMessage
      : fallback)

  return error.traceId ? `${message} (traceId: ${error.traceId})` : message
}

export function CommunityWritePage(props: CommunityWritePageProps) {
  const { category: categoryParam, postId } = useParams()
  const category = isCommunityCategory(categoryParam) ? categoryParam : null
  const isNoticeCategory = category === 'notices'
  const isEditing = Boolean(postId)
  const navigate = useNavigate()
  const [drafts, setDrafts] = useState(createEmptyDrafts)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [attachments, setAttachments] = useState<CommunityImageAttachment[]>([])
  const [editorRevision, setEditorRevision] = useState(0)
  const [editLoadStatus, setEditLoadStatus] = useState<EditLoadStatus>(isEditing ? 'loading' : 'idle')
  const [editLoadAttempt, setEditLoadAttempt] = useState(0)
  const newAttachmentIdsRef = useRef(new Set<string>())
  const pendingImageInsertionIdsRef = useRef(new Set<string>())
  const userId = props.user?.id

  useEffect(() => () => {
    const temporaryAttachmentIds = [...newAttachmentIdsRef.current]
    newAttachmentIdsRef.current.clear()
    temporaryAttachmentIds.forEach((attachmentId) => {
      void deleteCommunityImage(attachmentId)
    })
  }, [])

  useEffect(() => {
    const activeDrafts = isNoticeCategory ? [drafts.ko, drafts.en] : [drafts.main]
    const referencedIds = new Set(activeDrafts.flatMap((draft) => (
      getCommunityDocumentAttachmentIds(draft.document)
    )))
    referencedIds.forEach((attachmentId) => pendingImageInsertionIdsRef.current.delete(attachmentId))

    const removedAttachments = attachments.filter((attachment) => (
      !referencedIds.has(attachment.id)
      && !pendingImageInsertionIdsRef.current.has(attachment.id)
    ))
    if (removedAttachments.length === 0) return

    setAttachments((current) => current.filter((attachment) => (
      !removedAttachments.some((removed) => removed.id === attachment.id)
    )))
    removedAttachments.forEach((attachment) => {
      if (!newAttachmentIdsRef.current.has(attachment.id)) return
      newAttachmentIdsRef.current.delete(attachment.id)
      void deleteCommunityImage(attachment.id)
    })
  }, [attachments, drafts, isNoticeCategory])

  useEffect(() => {
    if (!postId || !category || !userId) {
      return
    }

    let isCurrent = true
    loadCommunityPostForEdit(postId)
      .then((post) => {
        if (!isCurrent) return
        if (!post || post.category !== category) {
          setEditLoadStatus('notFound')
          return
        }
        if (!isCommunityPostAuthor(post, props.user?.accountId)) {
          setEditLoadStatus('forbidden')
          return
        }

        setDrafts({
          main: {
            title: post.title ?? '',
            document: post.contentDocument ?? structuredClone(EMPTY_COMMUNITY_DOCUMENT),
          },
          ko: {
            title: post.noticeContents.ko?.title ?? '',
            document: post.noticeContents.ko?.contentDocument
              ?? structuredClone(EMPTY_COMMUNITY_DOCUMENT),
          },
          en: {
            title: post.noticeContents.en?.title ?? '',
            document: post.noticeContents.en?.contentDocument
              ?? structuredClone(EMPTY_COMMUNITY_DOCUMENT),
          },
        })
        setAttachments(post.imageAttachments)
        setEditorRevision((revision) => revision + 1)
        setEditLoadStatus('ready')
      })
      .catch((error: unknown) => {
        if (!isCurrent) return
        if (error instanceof CommunityApiError && error.status === 404) {
          setEditLoadStatus('notFound')
        } else if (error instanceof CommunityApiError && error.status === 403) {
          setEditLoadStatus('forbidden')
        } else {
          setEditLoadStatus('error')
        }
      })

    return () => {
      isCurrent = false
    }
  }, [category, editLoadAttempt, postId, props.user?.accountId, userId])

  if (!category) {
    return <Navigate replace to="/community/free" />
  }

  const activeCategory = category
  const isNotice = isNoticeCategory
  const canWriteNotice = isAdminRole(props.user?.role)
  const attachmentTotalBytes = attachments.reduce(
    (totalBytes, attachment) => totalBytes + (attachment.size ?? 0),
    0,
  )

  function updateDraft(key: DraftKey, next: Partial<Draft>) {
    setDrafts((currentDrafts) => ({
      ...currentDrafts,
      [key]: { ...currentDrafts[key], ...next },
    }))
  }

  async function uploadEditorImages(files: File[]) {
    const uploadedAttachments: CommunityImageAttachment[] = []
    let nextAttachmentCount = attachments.length
    let nextAttachmentBytes = attachmentTotalBytes

    for (const file of files) {
      if (nextAttachmentCount >= maxAttachmentCount) {
        props.showToast(props.t('community.write.imagesTooMany'), 'error')
        break
      }
      if (!acceptedAttachmentTypes.has(file.type)) {
        props.showToast(props.t('community.write.imagesInvalid'), 'error')
        continue
      }
      if (nextAttachmentBytes + file.size > maxAttachmentTotalBytes) {
        props.showToast(props.t('community.write.imagesTotalTooLarge'), 'error')
        continue
      }

      try {
        const attachment = await uploadCommunityImage(file)
        newAttachmentIdsRef.current.add(attachment.id)
        pendingImageInsertionIdsRef.current.add(attachment.id)
        uploadedAttachments.push(attachment)
        nextAttachmentCount += 1
        nextAttachmentBytes += attachment.size ?? file.size
      } catch {
        props.showToast(props.t('community.write.imageUploadError'), 'error')
      }
    }

    if (uploadedAttachments.length > 0) {
      setAttachments((current) => [...current, ...uploadedAttachments])
    }
    return uploadedAttachments
  }

  async function handleCancel() {
    await Promise.allSettled([...newAttachmentIdsRef.current].map(deleteCommunityImage))
    newAttachmentIdsRef.current.clear()
    navigate(isEditing && postId
      ? `/community/${activeCategory}/${postId}`
      : `/community/${activeCategory}`)
  }

  async function handleSubmit() {
    if (!props.user) {
      props.showToast(props.t('community.comments.loginRequired'), 'info')
      return
    }
    if (isEditing && editLoadStatus !== 'ready') return

    const requiredDrafts = isNotice ? [drafts.ko, drafts.en] : [drafts.main]
    if (requiredDrafts.some((draft) => !draft.title.trim() || !hasCommunityDocumentContent(draft.document))) {
      props.showToast(props.t('community.write.required'), 'error')
      return
    }
    const documentError = requiredDrafts
      .map((draft) => validateCommunityDocument(draft.document))
      .find((error): error is CommunityDocumentValidationError => Boolean(error))
    if (documentError) {
      props.showToast(props.t(`community.write.${documentError}`), 'error')
      return
    }

    const attachmentIds = [...new Set(requiredDrafts.flatMap((draft) => (
      getCommunityDocumentAttachmentIds(draft.document)
    )))]
    if (attachmentIds.some((id) => !attachments.some((attachment) => attachment.id === id))) {
      props.showToast(props.t('community.write.imageReferenceError'), 'error')
      return
    }

    setIsSubmitting(true)
    try {
      let post: CommunityPost
      if (activeCategory === 'notices') {
        const contentPayload = {
          noticeContents: {
            ko: richTextRequest(drafts.ko),
            en: richTextRequest(drafts.en),
          },
          attachmentIds,
        }
        post = isEditing && postId
          ? await updateCommunityPost(postId, contentPayload)
          : await createCommunityPost({ category: 'notices', ...contentPayload })
      } else {
        const contentPayload = { ...richTextRequest(drafts.main), attachmentIds }
        post = isEditing && postId
          ? await updateCommunityPost(postId, contentPayload)
          : await createCommunityPost({ category: activeCategory, ...contentPayload })
      }

      const unusedTemporaryIds = [...newAttachmentIdsRef.current]
        .filter((attachmentId) => !attachmentIds.includes(attachmentId))
      await Promise.allSettled(unusedTemporaryIds.map(deleteCommunityImage))
      newAttachmentIdsRef.current.clear()
      props.showToast(props.t(isEditing ? 'community.edit.success' : 'community.write.success'), 'success')
      navigate(`/community/${activeCategory}/${post.id}`)
    } catch (error) {
      const fallbackMessage = props.t(isEditing ? 'community.edit.error' : 'community.write.error')
      props.showToast(getSubmitErrorMessage(error, fallbackMessage), 'error')
      setIsSubmitting(false)
    }
  }

  return (
    <CommunityLayout {...props} hideCategoryTabs>
      <section className={styles.writePanel}>
        <header className={styles.writeHeader}>
          <p className="eyebrow">{props.t(isEditing ? 'community.edit.eyebrow' : 'community.write.eyebrow')}</p>
          <h1>{props.t(isEditing ? 'community.edit.title' : 'community.write.title')}</h1>
          <p>
            {getCommunityCategoryLabel(activeCategory, props.t)} ·{' '}
            {props.t(isEditing ? 'community.edit.description' : 'community.write.description')}
          </p>
        </header>

        {!props.user ? (
          <AccessCard
            actionLabel={props.t('community.write.loginAction')}
            description={props.t('community.write.loginDescription')}
            onAction={props.onGoogleLogin}
            title={props.t('community.write.loginTitle')}
          />
        ) : null}
        {props.user && isNotice && !canWriteNotice ? (
          <AccessCard
            description={props.t('community.write.permissionDescription')}
            title={props.t('community.write.permissionTitle')}
          />
        ) : null}
        {props.user && isEditing && editLoadStatus === 'loading' ? (
          <AccessCard title={props.t('community.edit.loading')} />
        ) : null}
        {props.user && isEditing && editLoadStatus === 'error' ? (
          <AccessCard
            actionLabel={props.t('community.list.retry')}
            description={props.t('community.list.errorDescription')}
            onAction={() => {
              setEditLoadStatus('loading')
              setEditLoadAttempt((currentAttempt) => currentAttempt + 1)
            }}
            title={props.t('community.list.errorTitle')}
          />
        ) : null}
        {props.user && isEditing && editLoadStatus === 'notFound' ? (
          <AccessCard
            description={props.t('community.edit.notFoundDescription')}
            title={props.t('community.edit.notFoundTitle')}
          />
        ) : null}
        {props.user && isEditing && editLoadStatus === 'forbidden' ? (
          <AccessCard
            description={props.t('community.edit.permissionDescription')}
            title={props.t('community.edit.permissionTitle')}
          />
        ) : null}

        {props.user && (!isNotice || canWriteNotice) && (!isEditing || editLoadStatus === 'ready') ? (
          <form
            className={styles.writeForm}
            onSubmit={(event) => {
              event.preventDefault()
              void handleSubmit()
            }}
          >
            {!isNotice ? (
              <label className={styles.categorySelectField}>
                <span>{props.t('community.write.categoryLabel')}</span>
                <select
                  disabled={isSubmitting || isEditing}
                  onChange={(event) => navigate(`/community/${event.target.value}/write`, { replace: true })}
                  value={activeCategory}
                >
                  <option value="suggestions">{props.t('community.category.suggestions')}</option>
                  <option value="free">{props.t('community.category.free')}</option>
                </select>
              </label>
            ) : (
              <p className={styles.formHelp}>{props.t('community.write.localizedNoticeHelp')}</p>
            )}

            {isNotice ? (
              (['ko', 'en'] as const).map((locale) => (
                <RichTextFields
                  attachments={attachments}
                  disabled={isSubmitting}
                  draft={drafts[locale]}
                  editorKey={`${locale}-${editorRevision}`}
                  key={locale}
                  languageLabel={locale === 'ko'
                    ? props.t('community.write.korean')
                    : props.t('community.write.english')}
                  onChange={(next) => updateDraft(locale, next)}
                  onUploadImages={uploadEditorImages}
                  placeholder={props.t('community.write.noticeContentPlaceholder')}
                  t={props.t}
                />
              ))
            ) : (
              <RichTextFields
                attachments={attachments}
                disabled={isSubmitting}
                draft={drafts.main}
                editorKey={`main-${editorRevision}`}
                onChange={(next) => updateDraft('main', next)}
                onUploadImages={uploadEditorImages}
                placeholder={props.t('community.write.contentPlaceholder')}
                t={props.t}
              />
            )}

            <p className={styles.contentPolicyNotice} role="note">
              <span aria-hidden="true">!</span>
              {props.t('community.write.moderationWarning')}
            </p>

            <div className={styles.formActions}>
              <button
                className={styles.secondaryButton}
                disabled={isSubmitting}
                onClick={() => void handleCancel()}
                type="button"
              >
                {props.t('community.write.cancel')}
              </button>
              <button className={styles.primaryButton} disabled={isSubmitting} type="submit">
                {props.t(isEditing
                  ? isSubmitting ? 'community.edit.submitting' : 'community.edit.submit'
                  : isSubmitting ? 'community.write.submitting' : 'community.write.submit')}
              </button>
            </div>
          </form>
        ) : null}
      </section>
    </CommunityLayout>
  )
}

function RichTextFields({
  attachments,
  disabled,
  draft,
  editorKey,
  languageLabel,
  onChange,
  onUploadImages,
  placeholder,
  t,
}: {
  attachments: CommunityImageAttachment[]
  disabled: boolean
  draft: Draft
  editorKey: string
  languageLabel?: string
  onChange: (draft: Partial<Draft>) => void
  onUploadImages: (files: File[]) => Promise<CommunityImageAttachment[]>
  placeholder: string
  t: CommunityWritePageProps['t']
}) {
  return (
    <fieldset className={styles.localizedFields}>
      {languageLabel ? <legend>{languageLabel}</legend> : null}
      <label>
        <span>{t('community.write.titleLabel')}</span>
        <input
          disabled={disabled}
          maxLength={160}
          onChange={(event) => onChange({ title: event.target.value })}
          required
          value={draft.title}
        />
      </label>
      <div className={styles.richTextField}>
        <span>{t('community.write.contentLabel')}</span>
        <CommunityRichTextEditor
          attachments={attachments}
          disabled={disabled}
          initialDocument={draft.document}
          key={editorKey}
          onChange={(document) => onChange({ document })}
          onUploadImages={onUploadImages}
          placeholder={placeholder}
          t={t}
        />
      </div>
    </fieldset>
  )
}

function AccessCard({
  actionLabel,
  description,
  onAction,
  title,
}: {
  actionLabel?: string
  description?: string
  onAction?: () => void
  title: string
}) {
  return (
    <div className={styles.accessCard}>
      <strong>{title}</strong>
      {description ? <p>{description}</p> : null}
      {actionLabel && onAction ? (
        <button className={styles.primaryButton} onClick={onAction} type="button">{actionLabel}</button>
      ) : null}
    </div>
  )
}

function richTextRequest(draft: Draft) {
  return {
    title: draft.title.trim(),
    contentDocument: draft.document,
    contentSchemaVersion: COMMUNITY_RICH_TEXT_SCHEMA_VERSION,
  }
}
