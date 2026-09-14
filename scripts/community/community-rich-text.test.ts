import assert from 'node:assert/strict'
import test from 'node:test'
import {
  COMMUNITY_DOCUMENT_MAX_TEXT_LENGTH,
  getCommunityDocumentAttachmentIds,
  toCommunityDocument,
  validateCommunityDocument,
} from '../../src/modules/community/model/communityRichText.ts'

test('editor JSON is reduced to the backend schema allowlist', () => {
  const document = toCommunityDocument({
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        attrs: { textAlign: 'center', unsupported: true },
        content: [{
          type: 'text',
          text: 'formatted',
          marks: [
            { type: 'bold' },
            { type: 'textColor', attrs: { color: '#2563eb', unsupported: true } },
          ],
        }],
      },
      {
        type: 'image',
        attrs: {
          attachmentId: 'attachment-1',
          alt: 'chart',
          height: 240,
          width: 480,
          src: 'blob:must-not-be-sent',
        },
      },
      { type: 'unsupportedNode', attrs: { value: 'discarded' } },
    ],
  })

  assert.deepEqual(document, {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        attrs: { textAlign: 'center' },
        content: [{
          type: 'text',
          text: 'formatted',
          marks: [
            { type: 'bold' },
            { type: 'textColor', attrs: { color: '#2563eb' } },
          ],
        }],
      },
      {
        type: 'image',
        attrs: { attachmentId: 'attachment-1', alt: 'chart', height: 240, width: 480 },
      },
    ],
  })
  assert.deepEqual(getCommunityDocumentAttachmentIds(document), ['attachment-1'])
  assert.equal(validateCommunityDocument(document), null)
})

test('documents exceeding the backend text limit are rejected before submit', () => {
  const document = toCommunityDocument({
    type: 'doc',
    content: [{
      type: 'paragraph',
      content: [{ type: 'text', text: 'a'.repeat(COMMUNITY_DOCUMENT_MAX_TEXT_LENGTH + 1) }],
    }],
  })

  assert.equal(validateCommunityDocument(document), 'textTooLong')
})
