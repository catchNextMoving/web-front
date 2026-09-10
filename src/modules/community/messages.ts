import type { LocalizedMessages } from '../../shared/i18n/schema'

export type CommunityMessageKey =
  | 'community.eyebrow'
  | 'community.title'
  | 'community.description'
  | 'community.category.notices'
  | 'community.category.suggestions'
  | 'community.category.free'
  | 'community.category.noticesDescription'
  | 'community.category.suggestionsDescription'
  | 'community.category.freeDescription'
  | 'community.list.total'
  | 'community.list.write'
  | 'community.list.pinned'
  | 'community.list.views'
  | 'community.list.comments'
  | 'community.list.likes'
  | 'community.list.dislikes'
  | 'community.list.imageAttached'
  | 'community.list.titleColumn'
  | 'community.list.authorColumn'
  | 'community.list.reactionColumn'
  | 'community.list.createdAtColumn'
  | 'community.list.loading'
  | 'community.list.errorTitle'
  | 'community.list.errorDescription'
  | 'community.list.retry'
  | 'community.list.emptyTitle'
  | 'community.list.emptyDescription'
  | 'community.pagination.label'
  | 'community.pagination.previous'
  | 'community.pagination.next'
  | 'community.pagination.page'
  | 'community.post.backToList'
  | 'community.post.loading'
  | 'community.post.notFoundTitle'
  | 'community.post.notFoundDescription'
  | 'community.post.translationFallback'
  | 'community.post.originalLanguage'
  | 'community.post.reactionLoginRequired'
  | 'community.post.edit'
  | 'community.post.delete'
  | 'community.post.deleteTitle'
  | 'community.post.deleteDescription'
  | 'community.post.deleteConfirm'
  | 'community.post.deleting'
  | 'community.post.deleteSuccess'
  | 'community.post.deleteError'
  | 'community.reaction.like'
  | 'community.reaction.dislike'
  | 'community.comments.title'
  | 'community.comments.empty'
  | 'community.comments.placeholder'
  | 'community.comments.replyPlaceholder'
  | 'community.comments.submit'
  | 'community.comments.submitting'
  | 'community.comments.reply'
  | 'community.comments.cancelReply'
  | 'community.comments.replyingTo'
  | 'community.comments.deleted'
  | 'community.comments.edited'
  | 'community.comments.edit'
  | 'community.comments.delete'
  | 'community.comments.editPlaceholder'
  | 'community.comments.save'
  | 'community.comments.saving'
  | 'community.comments.cancelEdit'
  | 'community.comments.deleteTitle'
  | 'community.comments.deleteDescription'
  | 'community.comments.deleteConfirm'
  | 'community.comments.deleting'
  | 'community.comments.updateSuccess'
  | 'community.comments.updateError'
  | 'community.comments.deleteSuccess'
  | 'community.comments.deleteError'
  | 'community.comments.loginRequired'
  | 'community.comments.submitError'
  | 'community.write.eyebrow'
  | 'community.write.title'
  | 'community.write.description'
  | 'community.write.titleLabel'
  | 'community.write.contentLabel'
  | 'community.write.contentPlaceholder'
  | 'community.write.noticeContentPlaceholder'
  | 'community.write.categoryLabel'
  | 'community.write.korean'
  | 'community.write.english'
  | 'community.write.localizedNoticeHelp'
  | 'community.write.submit'
  | 'community.write.submitting'
  | 'community.write.cancel'
  | 'community.write.required'
  | 'community.write.documentTooLarge'
  | 'community.write.textTooLong'
  | 'community.write.documentTooComplex'
  | 'community.write.tableTooLarge'
  | 'community.write.loginTitle'
  | 'community.write.loginDescription'
  | 'community.write.loginAction'
  | 'community.write.permissionTitle'
  | 'community.write.permissionDescription'
  | 'community.write.success'
  | 'community.write.error'
  | 'community.write.imagesLabel'
  | 'community.write.imagesHelp'
  | 'community.write.imagesSelect'
  | 'community.write.imagesRemove'
  | 'community.write.imagesInvalid'
  | 'community.write.imagesTooMany'
  | 'community.write.imagesTotalTooLarge'
  | 'community.write.imageUploadError'
  | 'community.write.imageRemoveError'
  | 'community.write.imageReferenceError'
  | 'community.write.richTextImagesHelp'
  | 'community.write.moderationWarning'
  | 'community.editor.loading'
  | 'community.editor.toolbar'
  | 'community.editor.undo'
  | 'community.editor.redo'
  | 'community.editor.blockType'
  | 'community.editor.paragraph'
  | 'community.editor.paragraphDescription'
  | 'community.editor.heading1'
  | 'community.editor.heading1Description'
  | 'community.editor.heading2'
  | 'community.editor.heading2Description'
  | 'community.editor.heading3'
  | 'community.editor.heading3Description'
  | 'community.editor.fontSize'
  | 'community.editor.bold'
  | 'community.editor.italic'
  | 'community.editor.underline'
  | 'community.editor.strike'
  | 'community.editor.textColor'
  | 'community.editor.backgroundColor'
  | 'community.editor.align.left'
  | 'community.editor.align.center'
  | 'community.editor.align.right'
  | 'community.editor.align.justify'
  | 'community.editor.bulletList'
  | 'community.editor.orderedList'
  | 'community.editor.blockquote'
  | 'community.editor.link'
  | 'community.editor.linkPrompt'
  | 'community.editor.linkInvalid'
  | 'community.editor.horizontalRule'
  | 'community.editor.insertTable'
  | 'community.editor.addRow'
  | 'community.editor.addColumn'
  | 'community.editor.deleteRow'
  | 'community.editor.deleteColumn'
  | 'community.editor.deleteTable'
  | 'community.editor.image'
  | 'community.editor.imageUploading'
  | 'community.editor.imageDropzone'
  | 'community.editor.resizeImage'
  | 'community.editor.deleteImage'
  | 'community.edit.eyebrow'
  | 'community.edit.title'
  | 'community.edit.description'
  | 'community.edit.loading'
  | 'community.edit.notFoundTitle'
  | 'community.edit.notFoundDescription'
  | 'community.edit.permissionTitle'
  | 'community.edit.permissionDescription'
  | 'community.edit.submit'
  | 'community.edit.submitting'
  | 'community.edit.success'
  | 'community.edit.error'

export const communityMessages: LocalizedMessages<CommunityMessageKey> = {
  ko: {
    'community.eyebrow': 'CATCH NEXT COMMUNITY',
    'community.title': '함께 만드는 커뮤니티',
    'community.description': '업데이트 소식을 확인하고, 더 나은 서비스를 위한 의견과 차트 이야기를 나눠보세요.',
    'community.category.notices': '운영자의 글',
    'community.category.suggestions': '건의게시판',
    'community.category.free': '자유게시판',
    'community.category.noticesDescription': '서비스 업데이트와 개발 과정의 이야기를 전합니다.',
    'community.category.suggestionsDescription': '서비스를 더 좋게 만들 아이디어와 불편 사항을 들려주세요.',
    'community.category.freeDescription': '차트와 시장에 관한 생각을 자유롭게 나눠보세요.',
    'community.list.total': '전체 게시글',
    'community.list.write': '글쓰기',
    'community.list.pinned': '고정',
    'community.list.views': '조회',
    'community.list.comments': '댓글',
    'community.list.likes': '좋아요',
    'community.list.dislikes': '싫어요',
    'community.list.imageAttached': '이미지 첨부',
    'community.list.titleColumn': '제목',
    'community.list.authorColumn': '작성자',
    'community.list.reactionColumn': '반응',
    'community.list.createdAtColumn': '작성일',
    'community.list.loading': '게시글을 불러오는 중입니다.',
    'community.list.errorTitle': '게시글을 불러오지 못했습니다.',
    'community.list.errorDescription': '잠시 후 다시 시도해 주세요. 문제가 계속되면 고객 지원에 알려주세요.',
    'community.list.retry': '다시 시도',
    'community.list.emptyTitle': '아직 게시글이 없습니다.',
    'community.list.emptyDescription': '첫 번째 이야기를 남겨보세요.',
    'community.pagination.label': '게시글 페이지',
    'community.pagination.previous': '이전',
    'community.pagination.next': '다음',
    'community.pagination.page': '페이지',
    'community.post.backToList': '목록으로',
    'community.post.loading': '게시글과 댓글을 불러오는 중입니다.',
    'community.post.notFoundTitle': '게시글을 찾을 수 없습니다.',
    'community.post.notFoundDescription': '삭제되었거나 주소가 변경되었을 수 있습니다. 목록에서 다시 확인해 주세요.',
    'community.post.translationFallback': '선택한 언어의 번역이 없어 원문을 표시합니다.',
    'community.post.originalLanguage': '원문',
    'community.post.reactionLoginRequired': '게시글에 반응하려면 로그인해 주세요.',
    'community.post.edit': '수정',
    'community.post.delete': '삭제',
    'community.post.deleteTitle': '게시글을 삭제할까요?',
    'community.post.deleteDescription': '삭제한 게시글은 복구할 수 없습니다. 댓글과 첨부 이미지도 더 이상 표시되지 않습니다.',
    'community.post.deleteConfirm': '삭제하기',
    'community.post.deleting': '삭제 중...',
    'community.post.deleteSuccess': '게시글을 삭제했습니다.',
    'community.post.deleteError': '게시글을 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    'community.reaction.like': '좋아요',
    'community.reaction.dislike': '싫어요',
    'community.comments.title': '댓글',
    'community.comments.empty': '아직 댓글이 없습니다. 첫 댓글을 남겨보세요.',
    'community.comments.placeholder': '서로를 존중하는 댓글을 남겨주세요.',
    'community.comments.replyPlaceholder': '대댓글을 입력해 주세요.',
    'community.comments.submit': '댓글 등록',
    'community.comments.submitting': '등록 중...',
    'community.comments.reply': '답글',
    'community.comments.cancelReply': '답글 취소',
    'community.comments.replyingTo': '답글 작성 중',
    'community.comments.deleted': '삭제된 댓글입니다.',
    'community.comments.edited': '수정됨',
    'community.comments.edit': '수정',
    'community.comments.delete': '삭제',
    'community.comments.editPlaceholder': '수정할 댓글 내용을 입력해 주세요.',
    'community.comments.save': '저장',
    'community.comments.saving': '저장 중...',
    'community.comments.cancelEdit': '취소',
    'community.comments.deleteTitle': '댓글을 삭제할까요?',
    'community.comments.deleteDescription': '댓글 내용은 삭제 문구로 대체되며, 달린 대댓글은 그대로 유지됩니다.',
    'community.comments.deleteConfirm': '삭제하기',
    'community.comments.deleting': '삭제 중...',
    'community.comments.updateSuccess': '댓글을 수정했습니다.',
    'community.comments.updateError': '댓글을 수정하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    'community.comments.deleteSuccess': '댓글을 삭제했습니다.',
    'community.comments.deleteError': '댓글을 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    'community.comments.loginRequired': '댓글을 작성하거나 반응하려면 로그인해 주세요.',
    'community.comments.submitError': '댓글을 등록하지 못했습니다. 내용을 확인하고 다시 시도해 주세요.',
    'community.write.eyebrow': 'NEW POST',
    'community.write.title': '새 글 작성',
    'community.write.description': '커뮤니티 운영 원칙을 지키며 생각을 나눠주세요.',
    'community.write.titleLabel': '제목',
    'community.write.contentLabel': '내용',
    'community.write.contentPlaceholder': '욕설, 비방, 혐오 표현을 삼가고 서로를 존중하는 내용을 작성해 주세요.',
    'community.write.noticeContentPlaceholder': '업데이트 내용이나 사용자에게 전달할 내용을 작성해 주세요.',
    'community.write.categoryLabel': '게시판 분류',
    'community.write.korean': '한국어',
    'community.write.english': 'English',
    'community.write.localizedNoticeHelp': '운영자의 글은 한국어와 영어 내용을 함께 입력해 게시할 수 있습니다.',
    'community.write.submit': '게시하기',
    'community.write.submitting': '게시 중...',
    'community.write.cancel': '취소',
    'community.write.required': '제목과 내용을 모두 입력해 주세요.',
    'community.write.documentTooLarge': '본문 서식 데이터가 너무 큽니다. 일부 내용이나 서식을 줄여 주세요.',
    'community.write.textTooLong': '본문은 최대 10,000자까지 작성할 수 있습니다.',
    'community.write.documentTooComplex': '본문 구조가 너무 복잡합니다. 중첩된 목록이나 서식을 줄여 주세요.',
    'community.write.tableTooLarge': '표는 최대 50행, 20열까지 만들 수 있습니다.',
    'community.write.loginTitle': '로그인이 필요합니다.',
    'community.write.loginDescription': '글을 작성하려면 먼저 로그인해 주세요.',
    'community.write.loginAction': 'Google로 로그인',
    'community.write.permissionTitle': '작성 권한이 없습니다.',
    'community.write.permissionDescription': '운영자의 글은 관리자만 작성할 수 있습니다.',
    'community.write.success': '게시글을 등록했습니다.',
    'community.write.error': '게시글을 등록하지 못했습니다. 입력 내용을 확인하고 다시 시도해 주세요.',
    'community.write.imagesLabel': '이미지 첨부',
    'community.write.imagesHelp': 'PNG, JPG, WebP 이미지를 최대 5개까지 첨부할 수 있습니다. 전체 이미지 합계는 10MB 이하여야 합니다.',
    'community.write.imagesSelect': '이미지 선택',
    'community.write.imagesRemove': '삭제',
    'community.write.imagesInvalid': 'PNG, JPG, WebP 이미지만 첨부할 수 있습니다.',
    'community.write.imagesTooMany': '이미지는 최대 5개까지 첨부할 수 있습니다.',
    'community.write.imagesTotalTooLarge': '첨부 이미지의 전체 용량은 10MB 이하여야 합니다.',
    'community.write.imageUploadError': '이미지를 업로드하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    'community.write.imageRemoveError': '이미지를 제거하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    'community.write.imageReferenceError': '본문 이미지 정보가 올바르지 않습니다. 이미지를 다시 첨부해 주세요.',
    'community.write.richTextImagesHelp': '현재 커서 위치에 삽입됩니다. 최대 5개, 합산 10MB입니다.',
    'community.write.moderationWarning': '욕설·혐오·명예훼손·도배 등 부적절한 콘텐츠 작성이나 서비스 악용 시 게시물 삭제, 서비스 이용 제한 등의 불이익을 받을 수 있습니다.',
    'community.editor.loading': '편집기를 불러오는 중입니다.',
    'community.editor.toolbar': '본문 서식 도구',
    'community.editor.undo': '실행 취소',
    'community.editor.redo': '다시 실행',
    'community.editor.blockType': '텍스트 스타일',
    'community.editor.paragraph': '본문',
    'community.editor.paragraphDescription': '일반적인 본문 텍스트',
    'community.editor.heading1': '제목 1',
    'community.editor.heading1Description': '문서의 가장 큰 제목',
    'community.editor.heading2': '제목 2',
    'community.editor.heading2Description': '주요 단락을 나누는 제목',
    'community.editor.heading3': '제목 3',
    'community.editor.heading3Description': '세부 내용을 나누는 작은 제목',
    'community.editor.fontSize': '글씨 크기',
    'community.editor.bold': '굵게',
    'community.editor.italic': '기울임',
    'community.editor.underline': '밑줄',
    'community.editor.strike': '취소선',
    'community.editor.textColor': '글자색',
    'community.editor.backgroundColor': '배경색',
    'community.editor.align.left': '왼쪽 정렬',
    'community.editor.align.center': '가운데 정렬',
    'community.editor.align.right': '오른쪽 정렬',
    'community.editor.align.justify': '양쪽 정렬',
    'community.editor.bulletList': '글머리표 목록',
    'community.editor.orderedList': '번호 목록',
    'community.editor.blockquote': '인용문',
    'community.editor.link': '링크',
    'community.editor.linkPrompt': 'http 또는 https로 시작하는 링크 주소를 입력해 주세요.',
    'community.editor.linkInvalid': '올바른 http 또는 https 주소를 입력해 주세요.',
    'community.editor.horizontalRule': '구분선',
    'community.editor.insertTable': '표 크기 선택',
    'community.editor.addRow': '아래 행 추가',
    'community.editor.addColumn': '오른쪽 열 추가',
    'community.editor.deleteRow': '현재 행 삭제',
    'community.editor.deleteColumn': '현재 열 삭제',
    'community.editor.deleteTable': '표 삭제',
    'community.editor.image': '이미지 선택',
    'community.editor.imageUploading': '업로드 중…',
    'community.editor.imageDropzone': '본문 이미지 첨부 영역',
    'community.editor.resizeImage': '이미지 크기 조절',
    'community.editor.deleteImage': '선택한 이미지 삭제',
    'community.edit.eyebrow': 'EDIT POST',
    'community.edit.title': '게시글 수정',
    'community.edit.description': '작성한 내용을 수정하고 변경 사항을 저장하세요.',
    'community.edit.loading': '수정할 게시글을 불러오는 중입니다.',
    'community.edit.notFoundTitle': '수정할 게시글을 찾을 수 없습니다.',
    'community.edit.notFoundDescription': '게시글이 삭제되었거나 주소가 변경되었을 수 있습니다.',
    'community.edit.permissionTitle': '수정 권한이 없습니다.',
    'community.edit.permissionDescription': '본인이 작성한 게시글만 수정할 수 있습니다.',
    'community.edit.submit': '변경사항 저장',
    'community.edit.submitting': '저장 중...',
    'community.edit.success': '게시글을 수정했습니다.',
    'community.edit.error': '게시글을 수정하지 못했습니다. 입력 내용을 확인하고 다시 시도해 주세요.',
  },
  en: {
    'community.eyebrow': 'CATCH NEXT COMMUNITY',
    'community.title': 'A community we build together',
    'community.description': 'Follow product updates, suggest improvements, and share your thoughts about charts.',
    'community.category.notices': 'Operator Notes',
    'community.category.suggestions': 'Suggestions',
    'community.category.free': 'General',
    'community.category.noticesDescription': 'Updates and stories from the product development process.',
    'community.category.suggestionsDescription': 'Tell us your ideas and what could make the service better.',
    'community.category.freeDescription': 'Freely share thoughts about charts and markets.',
    'community.list.total': 'Total posts',
    'community.list.write': 'Write a post',
    'community.list.pinned': 'Pinned',
    'community.list.views': 'Views',
    'community.list.comments': 'Comments',
    'community.list.likes': 'Likes',
    'community.list.dislikes': 'Dislikes',
    'community.list.imageAttached': 'Image attached',
    'community.list.titleColumn': 'Title',
    'community.list.authorColumn': 'Author',
    'community.list.reactionColumn': 'Reactions',
    'community.list.createdAtColumn': 'Created',
    'community.list.loading': 'Loading posts.',
    'community.list.errorTitle': 'Could not load posts.',
    'community.list.errorDescription': 'Please try again shortly. Contact support if the problem continues.',
    'community.list.retry': 'Try again',
    'community.list.emptyTitle': 'There are no posts yet.',
    'community.list.emptyDescription': 'Start the first conversation.',
    'community.pagination.label': 'Post pages',
    'community.pagination.previous': 'Previous',
    'community.pagination.next': 'Next',
    'community.pagination.page': 'Page',
    'community.post.backToList': 'Back to list',
    'community.post.loading': 'Loading the post and comments.',
    'community.post.notFoundTitle': 'Post not found.',
    'community.post.notFoundDescription': 'It may have been removed or moved. Please check the board again.',
    'community.post.translationFallback': 'A translation is not available, so the original is shown.',
    'community.post.originalLanguage': 'Original',
    'community.post.reactionLoginRequired': 'Please sign in to react to this post.',
    'community.post.edit': 'Edit',
    'community.post.delete': 'Delete',
    'community.post.deleteTitle': 'Delete this post?',
    'community.post.deleteDescription': 'Deleted posts cannot be restored. Comments and attached images will no longer be shown.',
    'community.post.deleteConfirm': 'Delete post',
    'community.post.deleting': 'Deleting...',
    'community.post.deleteSuccess': 'Your post has been deleted.',
    'community.post.deleteError': 'Could not delete the post. Please try again shortly.',
    'community.reaction.like': 'Like',
    'community.reaction.dislike': 'Dislike',
    'community.comments.title': 'Comments',
    'community.comments.empty': 'No comments yet. Start the conversation.',
    'community.comments.placeholder': 'Leave a respectful comment.',
    'community.comments.replyPlaceholder': 'Write a reply.',
    'community.comments.submit': 'Post comment',
    'community.comments.submitting': 'Posting...',
    'community.comments.reply': 'Reply',
    'community.comments.cancelReply': 'Cancel reply',
    'community.comments.replyingTo': 'Replying to',
    'community.comments.deleted': 'This comment has been deleted.',
    'community.comments.edited': 'Edited',
    'community.comments.edit': 'Edit',
    'community.comments.delete': 'Delete',
    'community.comments.editPlaceholder': 'Enter the updated comment.',
    'community.comments.save': 'Save',
    'community.comments.saving': 'Saving...',
    'community.comments.cancelEdit': 'Cancel',
    'community.comments.deleteTitle': 'Delete this comment?',
    'community.comments.deleteDescription': 'The content will be replaced with a deletion notice, while replies will remain.',
    'community.comments.deleteConfirm': 'Delete',
    'community.comments.deleting': 'Deleting...',
    'community.comments.updateSuccess': 'Your comment has been updated.',
    'community.comments.updateError': 'Could not update the comment. Please try again shortly.',
    'community.comments.deleteSuccess': 'Your comment has been deleted.',
    'community.comments.deleteError': 'Could not delete the comment. Please try again shortly.',
    'community.comments.loginRequired': 'Please sign in to comment or react.',
    'community.comments.submitError': 'Could not post your comment. Check the content and try again.',
    'community.write.eyebrow': 'NEW POST',
    'community.write.title': 'Create a post',
    'community.write.description': 'Share your thoughts while following our community guidelines.',
    'community.write.titleLabel': 'Title',
    'community.write.contentLabel': 'Content',
    'community.write.contentPlaceholder': 'Please avoid abusive, defamatory, or hateful language and write with respect for others.',
    'community.write.noticeContentPlaceholder': 'Write an update or message you would like to share with users.',
    'community.write.categoryLabel': 'Board',
    'community.write.korean': '한국어',
    'community.write.english': 'English',
    'community.write.localizedNoticeHelp': 'Operator notes can be published with Korean and English versions together.',
    'community.write.submit': 'Publish',
    'community.write.submitting': 'Publishing...',
    'community.write.cancel': 'Cancel',
    'community.write.required': 'Enter both a title and content.',
    'community.write.documentTooLarge': 'The formatted document is too large. Reduce some content or formatting.',
    'community.write.textTooLong': 'Post content can contain up to 10,000 characters.',
    'community.write.documentTooComplex': 'The document structure is too complex. Reduce nested lists or formatting.',
    'community.write.tableTooLarge': 'Tables can contain up to 50 rows and 20 columns.',
    'community.write.loginTitle': 'Sign-in required.',
    'community.write.loginDescription': 'Please sign in before writing a post.',
    'community.write.loginAction': 'Continue with Google',
    'community.write.permissionTitle': 'You do not have permission.',
    'community.write.permissionDescription': 'Only administrators can publish operator notes.',
    'community.write.success': 'Your post has been published.',
    'community.write.error': 'Could not publish the post. Check your input and try again.',
    'community.write.imagesLabel': 'Image attachments',
    'community.write.imagesHelp': 'Attach up to 5 PNG, JPG, or WebP images with a combined size of up to 10 MB.',
    'community.write.imagesSelect': 'Select images',
    'community.write.imagesRemove': 'Remove',
    'community.write.imagesInvalid': 'Only PNG, JPG, or WebP images can be attached.',
    'community.write.imagesTooMany': 'You can attach up to 5 images.',
    'community.write.imagesTotalTooLarge': 'The combined size of attached images must not exceed 10 MB.',
    'community.write.imageUploadError': 'Could not upload the image. Please try again shortly.',
    'community.write.imageRemoveError': 'Could not remove the image. Please try again shortly.',
    'community.write.imageReferenceError': 'The inline image data is invalid. Please attach the image again.',
    'community.write.richTextImagesHelp': 'Images are inserted at the current cursor position. Up to 5 images and 10 MB total.',
    'community.write.moderationWarning': 'Inappropriate content or misuse—including abuse, hate speech, defamation, or spam—may result in content removal or restrictions on service access.',
    'community.editor.loading': 'Loading the editor.',
    'community.editor.toolbar': 'Content formatting tools',
    'community.editor.undo': 'Undo',
    'community.editor.redo': 'Redo',
    'community.editor.blockType': 'Text style',
    'community.editor.paragraph': 'Paragraph',
    'community.editor.paragraphDescription': 'Regular body text',
    'community.editor.heading1': 'Heading 1',
    'community.editor.heading1Description': 'The largest heading in the document',
    'community.editor.heading2': 'Heading 2',
    'community.editor.heading2Description': 'A heading for major sections',
    'community.editor.heading3': 'Heading 3',
    'community.editor.heading3Description': 'A smaller heading for subsections',
    'community.editor.fontSize': 'Font size',
    'community.editor.bold': 'Bold',
    'community.editor.italic': 'Italic',
    'community.editor.underline': 'Underline',
    'community.editor.strike': 'Strikethrough',
    'community.editor.textColor': 'Text color',
    'community.editor.backgroundColor': 'Background color',
    'community.editor.align.left': 'Align left',
    'community.editor.align.center': 'Align center',
    'community.editor.align.right': 'Align right',
    'community.editor.align.justify': 'Justify',
    'community.editor.bulletList': 'Bullet list',
    'community.editor.orderedList': 'Numbered list',
    'community.editor.blockquote': 'Blockquote',
    'community.editor.link': 'Link',
    'community.editor.linkPrompt': 'Enter an absolute link starting with http or https.',
    'community.editor.linkInvalid': 'Enter a valid http or https URL.',
    'community.editor.horizontalRule': 'Horizontal rule',
    'community.editor.insertTable': 'Choose table size',
    'community.editor.addRow': 'Add row below',
    'community.editor.addColumn': 'Add column right',
    'community.editor.deleteRow': 'Delete current row',
    'community.editor.deleteColumn': 'Delete current column',
    'community.editor.deleteTable': 'Delete table',
    'community.editor.image': 'Choose image',
    'community.editor.imageUploading': 'Uploading…',
    'community.editor.imageDropzone': 'Inline image upload area',
    'community.editor.resizeImage': 'Resize image',
    'community.editor.deleteImage': 'Delete selected image',
    'community.edit.eyebrow': 'EDIT POST',
    'community.edit.title': 'Edit post',
    'community.edit.description': 'Update your post and save the changes.',
    'community.edit.loading': 'Loading the post for editing.',
    'community.edit.notFoundTitle': 'Post not found.',
    'community.edit.notFoundDescription': 'The post may have been deleted or moved.',
    'community.edit.permissionTitle': 'You do not have permission to edit this post.',
    'community.edit.permissionDescription': 'You can edit only posts that you created.',
    'community.edit.submit': 'Save changes',
    'community.edit.submitting': 'Saving...',
    'community.edit.success': 'Your post has been updated.',
    'community.edit.error': 'Could not update the post. Check your input and try again.',
  },
}
