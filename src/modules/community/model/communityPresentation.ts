import type { Locale } from '../../../shared/i18n/schema'
import type {
  CommunityCategory,
  CommunityPost,
  CommunityPostSummary,
} from '../api/community'
import type { Translator } from '../../../shared/types'

export function getCommunityCategoryLabel(category: CommunityCategory, t: Translator) {
  if (category === 'notices') {
    return t('community.category.notices')
  }
  if (category === 'suggestions') {
    return t('community.category.suggestions')
  }
  return t('community.category.free')
}

export function getCommunityCategoryDescription(category: CommunityCategory, t: Translator) {
  if (category === 'notices') {
    return t('community.category.noticesDescription')
  }
  if (category === 'suggestions') {
    return t('community.category.suggestionsDescription')
  }
  return t('community.category.freeDescription')
}

export function getCommunityPostContent(post: CommunityPost, locale: Locale) {
  if (post.category !== 'notices') {
    return {
      title: post.title ?? '',
      contentDocument: post.contentDocument,
      contentText: post.contentText ?? '',
      isFallback: false,
      locale: null,
    }
  }

  const localized = post.noticeContents[locale]
  if (localized) {
    return {
      ...localized,
      isFallback: false,
      locale,
    }
  }

  const fallbackLocale: Locale = locale === 'ko' ? 'en' : 'ko'
  const fallback = post.noticeContents[fallbackLocale]
  return {
    title: fallback?.title ?? '',
    contentDocument: fallback?.contentDocument ?? null,
    contentText: fallback?.contentText ?? '',
    isFallback: true,
    locale: fallback ? fallbackLocale : null,
  }
}

export function getCommunityPostSummaryContent(post: CommunityPostSummary, locale: Locale) {
  if (post.category !== 'notices') {
    return {
      title: post.title ?? '',
      contentText: post.contentText ?? '',
      isFallback: false,
      locale: null,
    }
  }

  const localized = post.noticeContents[locale]
  if (localized) {
    return {
      ...localized,
      isFallback: false,
      locale,
    }
  }

  const fallbackLocale: Locale = locale === 'ko' ? 'en' : 'ko'
  const fallback = post.noticeContents[fallbackLocale]
  return {
    title: fallback?.title ?? '',
    contentText: fallback?.contentText ?? '',
    isFallback: true,
    locale: fallback ? fallbackLocale : null,
  }
}

export function isCommunityCategory(value: string | undefined): value is CommunityCategory {
  return value === 'notices' || value === 'suggestions' || value === 'free'
}

export function isAdminRole(role: string | undefined) {
  return role?.toLowerCase() === 'admin'
}
