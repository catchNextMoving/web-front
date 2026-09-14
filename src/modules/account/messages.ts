import type { LocalizedMessages } from '../../shared/i18n/schema'

export type AccountMessageKey =
  | 'account.title'
  | 'account.tier'
  | 'account.tier.free'
  | 'account.tier.paid'
  | 'account.loginRequiredDescription'
  | 'account.heroEyebrow'
  | 'account.heroDescription'
  | 'account.tokenBalance'
  | 'account.verificationEyebrow'
  | 'account.verificationTitle'
  | 'account.verificationCompleteDescription'
  | 'account.verificationIncompleteDescription'
  | 'account.verificationCompleteStatus'
  | 'account.verificationIncompleteStatus'
  | 'account.verificationCta'
  | 'account.profileEyebrow'
  | 'account.profileTitle'
  | 'account.name'
  | 'account.email'
  | 'account.nickname'
  | 'account.nicknamePlaceholder'
  | 'account.nicknameHint'
  | 'account.nicknameAvailableAt'
  | 'account.nicknameRequired'
  | 'account.nicknameTooLong'
  | 'account.nicknameInvalid'
  | 'account.nicknameCooldown'
  | 'account.nicknameAlreadyExists'
  | 'account.phoneNumber'
  | 'account.phoneCountryCode'
  | 'account.phoneCountryCodeCustom'
  | 'account.phoneNumberPlaceholder'
  | 'account.phoneNumberInternationalPlaceholder'
  | 'account.phoneNumberHint'
  | 'account.phoneNumberRequired'
  | 'account.phoneNumberInvalid'
  | 'account.profileSave'
  | 'account.profileSaving'
  | 'account.profileSaveSuccess'
  | 'account.profileSaveError'
  | 'account.temporarilyUnavailable'
  | 'account.communityEyebrow'
  | 'account.communityTitle'
  | 'account.communityDescription'
  | 'account.communityMyPosts'
  | 'account.communityMyComments'
  | 'account.communityLikedPosts'
  | 'account.communityLikedComments'
  | 'account.communitySavedPosts'
  | 'account.communityMyPostsEmpty'
  | 'account.communityMyCommentsEmpty'
  | 'account.communityLikedPostsEmpty'
  | 'account.communityLikedCommentsEmpty'
  | 'account.communitySavedPostsEmpty'
  | 'account.communityLoading'
  | 'account.communityErrorTitle'
  | 'account.communityErrorDescription'
  | 'account.communityRetry'
  | 'account.communityTotal'
  | 'account.communityDeletedPost'
  | 'account.communityComment'
  | 'account.communityDeletedComment'
  | 'account.communityOriginalPostDeleted'
  | 'account.communityEdited'
  | 'account.communityViews'
  | 'account.communityComments'
  | 'account.communityLikes'
  | 'account.communityDislikes'
  | 'account.communityPagination'
  | 'account.communityPrevious'
  | 'account.communityNext'
  | 'account.communityPage'
  | 'account.paymentEyebrow'
  | 'account.paymentTitle'
  | 'account.usageEyebrow'

export const accountMessages: LocalizedMessages<AccountMessageKey> = {
  ko: {
    'account.title': '마이페이지',
    'account.loginRequiredDescription': '본인 정보와 결제 내역을 확인하려면 로그인이 필요합니다.',
    'account.heroEyebrow': 'My account',
    'account.heroDescription': '인증 상태, 보유 토큰, 결제 정보를 한 곳에서 확인합니다.',
    'account.tokenBalance': '보유 토큰',
    'account.tier': '이용 등급',
    'account.tier.free': '무료',
    'account.tier.paid': '유료',
    'account.verificationEyebrow': 'Phone verification',
    'account.verificationTitle': '휴대폰 본인인증',
    'account.verificationCompleteDescription': '본인인증이 완료된 계정입니다.',
    'account.verificationIncompleteDescription': '인증을 완료하면 무료 토큰 3개를 받을 수 있습니다.',
    'account.verificationCompleteStatus': '인증 완료',
    'account.verificationIncompleteStatus': '미인증',
    'account.verificationCta': '본인인증하고 토큰 받기',
    'account.profileEyebrow': 'Profile',
    'account.profileTitle': '기본 정보',
    'account.name': '이름',
    'account.email': '이메일',
    'account.nickname': '닉네임',
    'account.nicknamePlaceholder': '닉네임을 입력하세요.',
    'account.nicknameHint': '1~15자, 7일에 한 번 변경할 수 있습니다.',
    'account.nicknameAvailableAt': '{date}부터 다시 변경할 수 있습니다.',
    'account.nicknameRequired': '닉네임을 입력해 주세요.',
    'account.nicknameTooLong': '닉네임은 15자 이하여야 합니다.',
    'account.nicknameInvalid': '닉네임을 확인해 주세요.',
    'account.nicknameCooldown': '닉네임은 7일에 한 번 변경할 수 있습니다.',
    'account.nicknameAlreadyExists': '이미 사용 중인 닉네임입니다.',
    'account.phoneNumber': '전화번호',
    'account.phoneCountryCode': '국가번호',
    'account.phoneCountryCodeCustom': '기타 국가번호 직접 입력',
    'account.phoneNumberPlaceholder': '01012345678',
    'account.phoneNumberInternationalPlaceholder': '+442079460958',
    'account.phoneNumberHint': '국가번호를 선택하고 하이픈(-) 없이 숫자만 입력하세요.',
    'account.phoneNumberRequired': '전화번호를 입력해 주세요.',
    'account.phoneNumberInvalid': '국가번호를 포함한 올바른 전화번호를 입력해 주세요.',
    'account.profileSave': '변경사항 저장',
    'account.profileSaving': '저장 중',
    'account.profileSaveSuccess': '프로필 정보가 변경되었습니다.',
    'account.profileSaveError': '프로필 정보를 변경하지 못했습니다. 잠시 후 다시 시도하세요.',
    'account.temporarilyUnavailable': '현재 이용 불가',
    'account.communityEyebrow': 'Community',
    'account.communityTitle': '커뮤니티 활동',
    'account.communityDescription': '내가 작성하거나 반응한 커뮤니티 활동을 모아봅니다.',
    'account.communityMyPosts': '작성한 글',
    'account.communityMyComments': '작성한 댓글',
    'account.communityLikedPosts': '좋아요한 글',
    'account.communityLikedComments': '좋아요한 댓글',
    'account.communitySavedPosts': '스크랩한 글',
    'account.communityMyPostsEmpty': '표시할 작성 글이 없습니다.',
    'account.communityMyCommentsEmpty': '표시할 작성 댓글이 없습니다.',
    'account.communityLikedPostsEmpty': '표시할 좋아요한 글이 없습니다.',
    'account.communityLikedCommentsEmpty': '표시할 좋아요한 댓글이 없습니다.',
    'account.communitySavedPostsEmpty': '표시할 스크랩한 글이 없습니다.',
    'account.communityLoading': '커뮤니티 활동을 불러오는 중입니다.',
    'account.communityErrorTitle': '커뮤니티 활동을 불러오지 못했습니다.',
    'account.communityErrorDescription': '잠시 후 다시 시도해 주세요. 문제가 계속되면 고객 지원에 알려주세요.',
    'account.communityRetry': '다시 시도',
    'account.communityTotal': '전체 활동',
    'account.communityDeletedPost': '삭제된 글입니다.',
    'account.communityComment': '작성 댓글',
    'account.communityDeletedComment': '삭제된 댓글입니다.',
    'account.communityOriginalPostDeleted': '삭제된 글의 댓글',
    'account.communityEdited': '수정됨',
    'account.communityViews': '조회',
    'account.communityComments': '댓글',
    'account.communityLikes': '좋아요',
    'account.communityDislikes': '싫어요',
    'account.communityPagination': '커뮤니티 활동 페이지',
    'account.communityPrevious': '이전',
    'account.communityNext': '다음',
    'account.communityPage': '페이지',
    'account.paymentEyebrow': 'Payment',
    'account.paymentTitle': '결제 정보',
    'account.usageEyebrow': 'Usage',
  },
  en: {
    'account.title': 'My Page',
    'account.loginRequiredDescription': 'Sign in to review your profile and payment history.',
    'account.heroEyebrow': 'My account',
    'account.heroDescription': 'Review verification status, token balance, and payment information in one place.',
    'account.tokenBalance': 'Token balance',
    'account.tier': 'Account tier',
    'account.tier.free': 'Free',
    'account.tier.paid': 'Paid',
    'account.verificationEyebrow': 'Phone verification',
    'account.verificationTitle': 'Phone verification',
    'account.verificationCompleteDescription': 'Identity verification is complete for this account.',
    'account.verificationIncompleteDescription': 'Complete verification to receive 3 free tokens.',
    'account.verificationCompleteStatus': 'Verified',
    'account.verificationIncompleteStatus': 'Not verified',
    'account.verificationCta': 'Verify and receive tokens',
    'account.profileEyebrow': 'Profile',
    'account.profileTitle': 'Profile',
    'account.name': 'Name',
    'account.email': 'Email',
    'account.nickname': 'Nickname',
    'account.nicknamePlaceholder': 'Enter a nickname.',
    'account.nicknameHint': 'Use 1–15 characters. You can change it once every 7 days.',
    'account.nicknameAvailableAt': 'You can change your nickname again after {date}.',
    'account.nicknameRequired': 'Enter a nickname.',
    'account.nicknameTooLong': 'Nicknames must be 15 characters or fewer.',
    'account.nicknameInvalid': 'Check your nickname and try again.',
    'account.nicknameCooldown': 'You can change your nickname once every 7 days.',
    'account.nicknameAlreadyExists': 'That nickname is already in use.',
    'account.phoneNumber': 'Phone number',
    'account.phoneCountryCode': 'Country calling code',
    'account.phoneCountryCodeCustom': 'Other country code',
    'account.phoneNumberPlaceholder': '4155552671',
    'account.phoneNumberInternationalPlaceholder': '+442079460958',
    'account.phoneNumberHint': 'Select a country code and enter digits without hyphens (-).',
    'account.phoneNumberRequired': 'Enter a phone number.',
    'account.phoneNumberInvalid': 'Enter a valid phone number with a country code.',
    'account.profileSave': 'Save changes',
    'account.profileSaving': 'Saving',
    'account.profileSaveSuccess': 'Your profile has been updated.',
    'account.profileSaveError': 'Could not update your profile. Please try again in a moment.',
    'account.temporarilyUnavailable': 'Currently unavailable',
    'account.communityEyebrow': 'Community',
    'account.communityTitle': 'Community activity',
    'account.communityDescription': 'Review the community posts and comments you created or reacted to.',
    'account.communityMyPosts': 'My posts',
    'account.communityMyComments': 'My comments',
    'account.communityLikedPosts': 'Liked posts',
    'account.communityLikedComments': 'Liked comments',
    'account.communitySavedPosts': 'Saved posts',
    'account.communityMyPostsEmpty': 'There are no posts to display.',
    'account.communityMyCommentsEmpty': 'There are no comments to display.',
    'account.communityLikedPostsEmpty': 'There are no liked posts to display.',
    'account.communityLikedCommentsEmpty': 'There are no liked comments to display.',
    'account.communitySavedPostsEmpty': 'There are no saved posts to display.',
    'account.communityLoading': 'Loading your community activity.',
    'account.communityErrorTitle': 'Could not load your community activity.',
    'account.communityErrorDescription': 'Try again shortly. If the issue continues, contact support.',
    'account.communityRetry': 'Try again',
    'account.communityTotal': 'Total activity',
    'account.communityDeletedPost': 'This post has been deleted.',
    'account.communityComment': 'Comment',
    'account.communityDeletedComment': 'This comment has been deleted.',
    'account.communityOriginalPostDeleted': 'Comment on a deleted post',
    'account.communityEdited': 'Edited',
    'account.communityViews': 'Views',
    'account.communityComments': 'Comments',
    'account.communityLikes': 'Likes',
    'account.communityDislikes': 'Dislikes',
    'account.communityPagination': 'Community activity pages',
    'account.communityPrevious': 'Previous',
    'account.communityNext': 'Next',
    'account.communityPage': 'Page',
    'account.paymentEyebrow': 'Payment',
    'account.paymentTitle': 'Payment information',
    'account.usageEyebrow': 'Usage',
  },
}
