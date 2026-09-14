import type { CommunityReaction } from '../api/community'
import type { Translator } from '../../../shared/types'
import styles from './Community.module.css'

type CommunityReactionButtonsProps = {
  dislikeCount: number
  likeCount: number
  myReaction: CommunityReaction | null
  onReact: (reaction: CommunityReaction) => void
  size?: 'compact' | 'default'
  t: Translator
}

export function CommunityReactionButtons({
  dislikeCount,
  likeCount,
  myReaction,
  onReact,
  size = 'default',
  t,
}: CommunityReactionButtonsProps) {
  return (
    <div className={`${styles.reactions} ${size === 'compact' ? styles.compactReactions : ''}`}>
      <button
        aria-label={`${t('community.reaction.like')} ${likeCount}`}
        aria-pressed={myReaction === 'like'}
        onClick={() => onReact('like')}
        type="button"
      >
        <span aria-hidden="true">👍</span>
        <strong>{likeCount}</strong>
      </button>
      <button
        aria-label={`${t('community.reaction.dislike')} ${dislikeCount}`}
        aria-pressed={myReaction === 'dislike'}
        onClick={() => onReact('dislike')}
        type="button"
      >
        <span aria-hidden="true">👎</span>
        <strong>{dislikeCount}</strong>
      </button>
    </div>
  )
}
