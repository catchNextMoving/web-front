import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { boundaryViolation, inspectModuleBoundaries } from './module-boundaries.mjs'

test('source imports respect domain ownership and have no runtime domain cycle', () => {
  const result = inspectModuleBoundaries(fileURLToPath(new URL('../../', import.meta.url)))
  assert.ok(result.files > 0)
  assert.deepEqual(result.violations, [])
})

test('shared and modules cannot reach upward, including through type-only contracts', () => {
  assert.ok(boundaryViolation('src/shared/types.ts', 'src/app/i18n.ts'))
  assert.ok(boundaryViolation('src/shared/ui/Button.tsx', 'src/modules/auth/api.ts'))
  assert.ok(boundaryViolation('src/modules/payment/model/usePayment.ts', 'src/app/App.tsx'))
})

test('public entries do not bypass search/workspace and auth/identity ownership', () => {
  assert.ok(boundaryViolation('src/modules/search/model/useSearch.ts', 'src/modules/workspace/api.ts'))
  assert.ok(boundaryViolation('src/modules/auth/model/useAuthFlow.ts', 'src/modules/identity/hooks.ts'))
  assert.ok(boundaryViolation('src/modules/identity/model/prompt.ts', 'src/modules/auth/api.ts'))
  assert.equal(boundaryViolation('src/app/useApplicationSession.ts', 'src/modules/identity/hooks.ts'), null)
})

test('cross-domain consumers use public entries while routes keep individual lazy pages', () => {
  assert.equal(boundaryViolation('src/modules/account/pages/AccountPage.tsx', 'src/modules/payment/api.ts'), null)
  assert.ok(boundaryViolation('src/modules/account/pages/AccountPage.tsx', 'src/modules/payment/api/payment.ts'))
  assert.equal(boundaryViolation('src/app/AppRoutes.tsx', 'src/modules/payment/pages/PricingPage.tsx'), null)
  assert.ok(boundaryViolation('src/modules/account/pages/AccountPage.tsx', 'src/modules/payment/pages/PricingPage.tsx'))
  assert.equal(boundaryViolation('src/modules/payment/model/usePayment.ts', 'src/modules/payment/api/payment.ts'), null)
})
