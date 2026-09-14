# 커뮤니티 프론트엔드 구현 및 백엔드 연동 명세

## 1. 목적과 기준

이 문서는 커뮤니티 프론트엔드 구현과 Spring Boot 백엔드 API 사이의 현재 계약을 정리한다.

- API 기준 경로: `/api/v1/community`
- 인증 방식: 세션 쿠키, 모든 요청에 `credentials: 'include'`
- 날짜 형식: UTC ISO-8601 문자열
- 현재 게시판: `notices`, `suggestions`, `free`
- 기본 진입 게시판: `free`
- 일반 게시글 목록: 페이지당 최대 15개
- 운영자의 글 목록: 페이지당 최대 10개
- 페이지 번호 그룹: 프론트에서 최대 10개

과거의 `sourceLocale`, `translations`, `translationStatus`, `isOriginal`, 평문 `content` 게시글
계약은 사용하지 않는다. 게시글 본문은 리치 텍스트 JSON schema version 1로 저장한다.

사용자 작성 게시글과 댓글은 번역하지 않으며 작성된 언어 그대로 표시한다. 운영자의 글만 서비스 UI
언어에 맞춰 보여주기 위해 `ko`, `en` 콘텐츠를 함께 관리한다.

## 2. 게시판 정책

### 2.1 운영자의 글 (`notices`)

- 관리자만 작성, 수정, 삭제, 고정할 수 있다.
- 게시글 자체에는 좋아요와 싫어요를 제공하지 않는다.
- 일반 사용자는 댓글과 대댓글을 작성하고 반응할 수 있다.
- 작성 시 `noticeContents.ko`, `noticeContents.en`을 모두 보낸다.
- 현재 UI locale 콘텐츠가 없으면 반대 locale 콘텐츠로 대체한다.

### 2.2 건의게시판 (`suggestions`)

- 로그인한 회원이 작성할 수 있다.
- 별도의 `완료`, `반영 예정` 처리 상태는 사용하지 않는다.
- 게시글, 댓글, 대댓글에 좋아요와 싫어요를 제공한다.

### 2.3 자유게시판 (`free`)

- 로그인한 회원이 작성할 수 있다.
- 게시글, 댓글, 대댓글에 좋아요와 싫어요를 제공한다.

### 2.4 댓글

- `depth=0`: 댓글
- `depth=1`: 대댓글
- 최대 2단계까지만 허용한다.
- 수정된 댓글은 `editedAt !== null`이면 `수정됨`을 표시한다.
- 삭제된 댓글은 `content=null`, `isDeleted=true`이며 `삭제된 댓글입니다.`를 표시한다.
- 삭제된 댓글은 수정, 반응, 답글 동작을 제공하지 않는다.

## 3. 공통 응답 타입

```ts
type CommunityCategory = 'notices' | 'suggestions' | 'free'
type CommunityReaction = 'like' | 'dislike'

type CommunityAuthor = {
  id: string
  name: string
  role: 'admin' | 'member'
}

type CommunityNoticeContent = {
  title: string
  contentDocument: CommunityRichTextDocument
  contentText: string
  contentSchemaVersion: 1
}

type CommunityImageAttachment = {
  id: string
  fileName: string
  url: string
  contentType?: string
  size?: number
  sortOrder?: number
}

type CommunityPost = {
  id: string
  category: CommunityCategory
  author: CommunityAuthor
  title: string | null
  contentDocument: CommunityRichTextDocument | null
  contentText: string | null
  contentSchemaVersion: 1 | null
  noticeContents: Partial<Record<'ko' | 'en', CommunityNoticeContent>>
  createdAt: string
  updatedAt: string
  viewCount: number
  commentCount: number
  likeCount: number
  dislikeCount: number
  myReaction: CommunityReaction | null
  isAuthor: boolean
  isPinned: boolean
  imageAttachments: CommunityImageAttachment[]
}

type CommunityNoticeSummary = {
  title: string
  contentText: string
}

type CommunityPostSummary = {
  id: string
  category: CommunityCategory
  author: CommunityAuthor
  title: string | null
  contentText: string | null
  noticeContents: Partial<Record<'ko' | 'en', CommunityNoticeSummary>>
  createdAt: string
  updatedAt: string
  viewCount: number
  commentCount: number
  imageAttachmentCount: number
  likeCount: number
  dislikeCount: number
  myReaction: CommunityReaction | null
  isAuthor: boolean
  isPinned: boolean
}

type CommunityComment = {
  id: string
  postId: string
  parentCommentId: string | null
  depth: 0 | 1
  author: CommunityAuthor
  content: string | null
  createdAt: string
  editedAt: string | null
  likeCount: number
  dislikeCount: number
  myReaction: CommunityReaction | null
  isAuthor: boolean
  isDeleted: boolean
}
```

`CommunityPostSummary`는 목록 전용이고 `CommunityPost`는 상세, 작성 결과, 수정 초기 데이터용이다.
프론트는 두 타입을 섞어 사용하지 않는다.

## 4. 목록 계약

```http
GET /api/v1/community/posts?category=free&page=1&size=15
```

```ts
type CommunityPostListResponse = {
  items: CommunityPostSummary[]
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}
```

- 목록에는 `contentDocument`, `contentSchemaVersion`, `imageAttachments`가 포함되지 않는다.
- 일반 글 제목과 미리보기는 top-level `title`, `contentText`를 사용한다.
- 운영자의 글은 `noticeContents[locale].title`, `contentText`를 사용한다.
- 일반 게시판 목록에는 조회 수, 제목, 댓글 수, 작성자, 반응 수, 작성일을 표시한다.
- 제목은 화면에서 최대 30자까지 표시하고 초과분은 말줄임표로 처리한다.
- `imageAttachmentCount > 0`이면 제목 옆에 이미지 첨부 아이콘을 표시한다.
- `commentCount === 0`이면 댓글 수 뱃지를 표시하지 않는다.

## 5. 상세 및 작성자 권한

```http
GET /api/v1/community/posts/{postId}
GET /api/v1/community/posts/{postId}/edit
```

- 상세 조회 API만 조회 수를 1 증가시킨다.
- React 개발 환경에서 effect가 재실행되면 동일 게시글의 진행 중인 상세 요청을 공유해 조회 수가
  중복 증가하지 않게 한다.
- 수정 초기 데이터 API는 조회 수를 증가시키지 않는다.
- `isAuthor=true`인 게시글과 댓글에 수정·삭제 UI를 표시한다.
- 인증 응답의 `accountId`와 작성자 ID 비교는 하위 호환 안전장치로만 사용한다.
- 서버는 모든 수정·삭제 요청에서 권한을 다시 검증한다.

## 6. 리치 텍스트 schema version 1

HTML 문자열을 저장하거나 `dangerouslySetInnerHTML`로 렌더링하지 않는다. 프론트는 허용된 JSON
노드만 생성하고 React renderer가 노드별로 출력한다.

### 6.1 허용 노드

| 노드 | 주요 속성 |
| --- | --- |
| `doc` | `content` |
| `paragraph` | 선택 `attrs.textAlign`, `content` |
| `heading` | `attrs.level`, 선택 `attrs.textAlign`, `content` |
| `text` | `text`, 선택 `marks` |
| `bulletList`, `orderedList`, `listItem` | 목록 구조 |
| `blockquote` | `content` |
| `horizontalRule` | 없음 |
| `table`, `tableRow`, `tableHeader`, `tableCell` | 표 구조 |
| `image` | `attrs.attachmentId`, 선택 `alt`, `title`, `width`, `height` |

정렬 값은 `left`, `center`, `right`, `justify`만 허용한다. 표 셀 병합과 임의 너비 속성은
version 1에서 지원하지 않는다.
이미지 크기를 지정할 때는 정수 픽셀 값인 `width`와 `height`를 함께 저장한다. 허용 범위는
너비 80~1600px, 높이 60~1200px이며 두 속성을 모두 생략한 이미지는 원본 비율로 표시한다.

### 6.2 허용 서식

- `bold`, `italic`, `underline`, `strike`
- 글씨 크기: `12px`, `14px`, `16px`, `18px`, `20px`, `24px`, `28px`, `32px`
- 글자색과 배경색: 프론트와 백엔드가 공유하는 allowlist 값만 사용
- 링크: host가 있는 절대 `http`, `https` URL만 허용

에디터는 블록 스타일, 글씨 크기, 굵기, 기울임, 밑줄, 취소선, 색상, 정렬, 목록, 인용,
링크, 구분선, 최대 10×10 선택 UI의 표 삽입을 제공한다. 서버의 표 한계는 50행×20열이다.
이미지를 선택하면 오른쪽·아래쪽·우하단에 드래그 핸들이 나타난다. 각 핸들로 가로·세로·대각선
크기를 직접 조절하고, 결과 크기를 `width`와 `height`로 저장한다.

### 6.3 문서 제한

- UTF-8 JSON 최대 256KiB
- 추출 평문 최대 10,000자
- 최대 2,000노드
- 최대 깊이 20
- 표 최대 50행×20열
- 텍스트 또는 이미지가 하나 이상 필요
- `contentSchemaVersion=1`

프론트는 제출 전에 같은 제한을 검증하며, 서버도 이를 최종 검증한다.

## 7. 게시글 생성과 수정

### 7.1 일반 게시글

```json
{
  "category": "free",
  "title": "게시글 제목",
  "contentDocument": {
    "type": "doc",
    "content": [
      {
        "type": "paragraph",
        "content": [{ "type": "text", "text": "본문" }]
      }
    ]
  },
  "contentSchemaVersion": 1,
  "attachmentIds": []
}
```

일반 글은 작성 언어나 번역 정보를 보내지 않는다. `contentText`는 서버가 추출하는 읽기 전용
필드이므로 요청에 포함하지 않는다.

### 7.2 운영자의 글

```json
{
  "category": "notices",
  "noticeContents": {
    "ko": {
      "title": "업데이트 안내",
      "contentDocument": {
        "type": "doc",
        "content": [{ "type": "paragraph", "content": [{ "type": "text", "text": "내용" }] }]
      },
      "contentSchemaVersion": 1
    },
    "en": {
      "title": "Product update",
      "contentDocument": {
        "type": "doc",
        "content": [{ "type": "paragraph", "content": [{ "type": "text", "text": "Content" }] }]
      },
      "contentSchemaVersion": 1
    }
  },
  "attachmentIds": []
}
```

### 7.3 엔드포인트

```http
POST   /api/v1/community/posts
PATCH  /api/v1/community/posts/{postId}
DELETE /api/v1/community/posts/{postId}
PATCH  /api/v1/community/posts/{postId}/pin
```

- 글쓰기 화면에서 `suggestions`, `free` 분류를 선택할 수 있다.
- 수정 요청에는 `category`를 보내지 않는다.
- `attachmentIds`는 수정 후 유지할 전체 첨부 ID 배열이다.
- 삭제는 서버의 soft delete 정책을 따른다.

## 8. 이미지 첨부

```http
POST   /api/v1/community/attachments/images
DELETE /api/v1/community/attachments/images/{attachmentId}
GET    /api/v1/community/attachments/images/{attachmentId}/content
```

- multipart 필드명: `file`
- 허용 형식: JPEG, PNG, WebP
- 최대 5개
- 합산 최대 10MiB
- 개별 파일도 최대 10MiB
- 파일 선택과 드래그 앤 드롭 지원
- 업로드된 ID는 본문의 `image.attrs.attachmentId`와 요청의 `attachmentIds`에 함께 포함
- 외부 이미지 URL, `data:` URL, 클라이언트 `blob:` URL은 서버 문서에 저장하지 않음
- 새 글 등록 실패 시 이번 작성 과정에서 임시 업로드한 파일을 정리
- 수정 시 제거한 기존 첨부는 PATCH의 전체 `attachmentIds`에서 제외

## 9. 댓글과 반응 API

```http
GET    /api/v1/community/posts/{postId}/comments
POST   /api/v1/community/posts/{postId}/comments
PATCH  /api/v1/community/comments/{commentId}
DELETE /api/v1/community/comments/{commentId}

PUT    /api/v1/community/posts/{postId}/reaction
DELETE /api/v1/community/posts/{postId}/reaction
PUT    /api/v1/community/comments/{commentId}/reaction
DELETE /api/v1/community/comments/{commentId}/reaction
```

댓글 생성 요청:

```json
{
  "content": "댓글 내용",
  "parentCommentId": null
}
```

반응 요청:

```json
{ "reaction": "like" }
```

같은 반응을 다시 선택하면 취소한다. 운영자의 글 본문에는 반응 API를 사용하지 않는다.

## 10. 오류 처리

```json
{
  "code": "COMMUNITY_INVALID_RICH_TEXT",
  "message": "게시글 본문 형식을 확인해 주세요.",
  "fieldErrors": [
    {
      "field": "contentDocument.content[0].attrs.style",
      "reason": "허용되지 않은 필드입니다."
    }
  ],
  "traceId": "request-id"
}
```

- 프론트 API 계층은 `code`, `message`, `fieldErrors`, `traceId`, HTTP status를 보존한다.
- 작성 화면은 첫 번째 필드 오류 사유를 우선 표시한다.
- 서버 오류의 `traceId`를 사용자 메시지에 포함해 운영 로그와 연결할 수 있게 한다.
- 401 응답은 공통 세션 만료 처리로 전달한다.
- 비동기 화면은 loading, error, empty, success 상태를 모두 제공한다.

## 11. 프론트 모듈 경계

- `src/modules/community/api/community.ts`: 요청, 응답 타입, API 호출, 오류 정규화
- `src/modules/community/pages/CommunityBoardPage.tsx`: 목록 Summary 렌더링과 페이지네이션
- `src/modules/community/pages/CommunityPostPage.tsx`: 상세, 조회 수, 게시글 반응과 소유자 동작
- `src/modules/community/pages/CommunityWritePage.tsx`: 생성·수정, 문서 검증, 첨부 생명주기
- `src/modules/community/components/CommunityCommentThread.tsx`: 2단계 댓글, 수정·삭제·반응
- `src/modules/community/components/CommunityRichTextEditor.tsx`: schema 기반 편집기
- `src/modules/community/components/CommunityRichTextRenderer.tsx`: 안전한 상세 본문 렌더링
- `src/modules/community/model/communityRichText.ts`: allowlist 정규화와 클라이언트 검증
- `src/modules/community/messages.ts`: 사용자 UI 한국어·영어 메시지

사용자 작성 콘텐츠 자체는 i18n 메시지로 처리하거나 자동 번역하지 않는다.

## 12. 검증

커뮤니티 변경 후 다음 명령을 실행한다.

```bash
npm run typecheck
npm run lint
npm run test:community
npm run build
```

계약 테스트는 다음을 보장한다.

- 목록 Summary가 상세 전용 필드 없이 렌더링됨
- 운영자의 글 Summary locale fallback
- 에디터 JSON이 서버 allowlist로 정규화됨
- 서버 본문 길이 제한을 제출 전에 차단함
