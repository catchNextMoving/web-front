import { describe, expect, test } from 'vitest'
import {
  composePhoneNumber,
  normalizePhoneNumber,
  splitPhoneNumber,
} from '../../src/modules/account/pages/accountPhoneNumber.ts'

describe('account phone number normalization', () => {
  test('normalizes Korean local mobile numbers to E.164', () => {
    expect(normalizePhoneNumber('01012345678')).toBe('+821012345678')
  })

  test('validates international numbers using their country rules', () => {
    expect(normalizePhoneNumber('+44 20 7946 0958')).toBe('+442079460958')
    expect(normalizePhoneNumber('+44 123')).toBeNull()
  })

  test('splits and recomposes a stored E.164 number for the profile form', () => {
    const draft = splitPhoneNumber('+821012345678', 'ko')

    expect(draft).toEqual({
      countryCallingCode: '+82',
      nationalNumber: '01012345678',
    })
    expect(normalizePhoneNumber(composePhoneNumber(draft))).toBe('+821012345678')
  })
})
