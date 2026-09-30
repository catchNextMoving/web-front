import { useState, type FormEvent } from 'react'
import type { Translator } from '../../../../shared/types'
import type { AdminJournalEntitlement, AdminJournalTier, AdminUserSummary, UpdateAdminJournalEntitlementInput } from '../api/adminUsers.ts'
import { formatDateTime, formatEmail, formatMessage, formatNumber } from '../model/adminUsersPresentation.ts'
import styles from '../../pages/AdminUsersPage.module.css'

export function AdminJournalEntitlementDetail({ entitlement, onSave, onSaved, saveError, saved, saving, t, user }: {
  entitlement: AdminJournalEntitlement
  onSave: (input: UpdateAdminJournalEntitlementInput) => Promise<boolean>
  onSaved: () => void
  saveError: boolean
  saved: boolean
  saving: boolean
  t: Translator
  user: AdminUserSummary
}) {
  const [tier, setTier] = useState<AdminJournalTier | ''>(entitlement.configuredTier ?? '')
  const [validFrom, setValidFrom] = useState(toDateTimeLocal(entitlement.validFrom))
  const [validUntil, setValidUntil] = useState(toDateTimeLocal(entitlement.validUntil))
  const [source, setSource] = useState(entitlement.source ?? '')
  const [confirmed, setConfirmed] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const invalidRange = Boolean(validFrom && validUntil && Date.parse(validUntil) <= Date.parse(validFrom))

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (!tier || invalidRange || !confirmed || saving) return
    const savedSuccessfully = await onSave({
      tier,
      validFrom: validFrom ? new Date(validFrom).toISOString() : null,
      validUntil: validUntil ? new Date(validUntil).toISOString() : null,
      ...(source.trim() ? { source: source.trim() } : {}),
    })
    if (savedSuccessfully) { setConfirmed(false); onSaved() }
  }

  const confirmation = formatMessage(t('adminUsers.confirmTarget'), { userId: user.userId, email: user.email })

  return <div className={styles.detailBody}>
    <header className={styles.entitlementHeader}>
      <h2>{t('adminUsers.entitlementTitle')} <span>ID {user.userId}</span></h2>
      <dl className={styles.tierSummary}>
        <div><dt>{t('adminUsers.configuredTier')}</dt><dd>{entitlement.configuredTier ? tierLabel(entitlement.configuredTier, t) : t('adminUsers.notConfigured')}</dd></div>
        <div><dt>{t('adminUsers.effectiveTier')}</dt><dd>{tierLabel(entitlement.effectiveJournalTier, t)}</dd></div>
      </dl>
    </header>
    <dl className={styles.policySummary}>
      <div><dt>{t('adminUsers.historyLimit')}</dt><dd>{formatMessage(t('adminUsers.years'), { years: entitlement.limits.historyYears })}</dd></div>
      <div><dt>{t('adminUsers.fillLimit')}</dt><dd>{formatNumber(entitlement.limits.maxFills)}</dd></div>
      <div><dt>{t('adminUsers.ledgerLimit')}</dt><dd>{formatNumber(entitlement.limits.maxLedgerEvents)}</dd></div>
    </dl>
    {user.role === 'ADMIN' ? <p className={styles.adminNotice}>{t('adminUsers.adminEffective')}</p> : null}
    <form className={styles.editForm} onSubmit={submit}>
      <div className={styles.editFields}>
        <label><span>{t('adminUsers.tierLabel')}</span><select aria-invalid={submitted && !tier || undefined} onChange={(event) => setTier(event.target.value as AdminJournalTier | '')} value={tier}>
          <option value="">{t('adminUsers.chooseTier')}</option><option value="FREE">{t('adminUsers.free')}</option><option value="PAID">{t('adminUsers.paid')}</option>
        </select></label>
        <label><span>{t('adminUsers.validFromInput')}</span><input onChange={(event) => setValidFrom(event.target.value)} type="datetime-local" value={validFrom} /></label>
        <label><span>{t('adminUsers.validUntilInput')}</span><input aria-invalid={invalidRange || undefined} onChange={(event) => setValidUntil(event.target.value)} type="datetime-local" value={validUntil} /></label>
        <label><span>{t('adminUsers.sourceInput')}</span><input maxLength={40} onChange={(event) => setSource(event.target.value)} placeholder={t('adminUsers.sourcePlaceholder')} value={source} /></label>
      </div>
      {submitted && !tier ? <p className={styles.error} role="alert">{t('adminUsers.tierValidation')}</p> : null}
      {invalidRange ? <p className={styles.error} role="alert">{t('adminUsers.timeValidation')}</p> : null}
      <div className={styles.editActions}>
        <label className={styles.confirmation} title={confirmation}><input aria-label={confirmation} checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} type="checkbox" />
          <span>{formatMessage(t('adminUsers.confirmTarget'), { userId: user.userId, email: formatEmail(user.email) })}</span></label>
        <button disabled={!confirmed || saving || invalidRange} type="submit">{t(saving ? 'adminUsers.saving' : 'adminUsers.save')}</button>
      </div>
      {saved ? <p className={styles.success} role="status">{t('adminUsers.saveSuccess')}</p> : null}
      {saveError ? <p className={styles.error} role="alert">{t('adminUsers.saveError')}</p> : null}
    </form>
    <footer className={styles.entitlementFooter}>
      <p>{t('adminUsers.policySummary')}</p>
      <details className={styles.policyDetails}>
        <summary>{t('adminUsers.entitlementDetails')}</summary>
        <dl>
          <div><dt>{t('adminUsers.validFrom')}</dt><dd>{formatDateTime(entitlement.validFrom)}</dd></div>
          <div><dt>{t('adminUsers.validUntil')}</dt><dd>{formatDateTime(entitlement.validUntil)}</dd></div>
          <div><dt>{t('adminUsers.source')}</dt><dd>{entitlement.source ?? '—'}</dd></div>
          <div><dt>{t('adminUsers.updatedBy')}</dt><dd>{entitlement.updatedByUserId ?? '—'}</dd></div>
          <div><dt>{t('adminUsers.updatedAt')}</dt><dd>{formatDateTime(entitlement.updatedAt)}</dd></div>
        </dl>
        <p>{t('adminUsers.policyNotice')}</p>
      </details>
    </footer>
  </div>
}


function tierLabel(tier: AdminJournalTier, t: Translator) { return t(tier === 'PAID' ? 'adminUsers.paidTier' : 'adminUsers.freeTier') }
function toDateTimeLocal(value: string | null) { if (!value) return ''; const date = new Date(value); return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16) }
