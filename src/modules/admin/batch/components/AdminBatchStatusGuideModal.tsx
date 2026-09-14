import type { Translator } from '../../../../shared/types'
import modalStyles from './AdminBatchStatusGuideModal.module.css'
import {
  dataFileStatuses,
  executionPlanningStatuses,
  executionStageDescription,
  executionStages,
  executionStatusDescription,
  executionStatuses,
  executionTargetStatusDescription,
  lifecycleCategories,
  historicalRecoveryStatusDescription,
  historicalRecoveryTaskStatuses,
  jobEffectiveStatusDescription,
  manualRequestStatusDescription,
  manualRequestStatuses,
  runStatuses,
  sourceFileStatuses,
  statusDescription,
} from '../model/adminBatchPresentation'
import { StatusBadge } from './AdminBatchUi'
import { AdminBatchModal } from './AdminBatchModal'

export function AdminBatchStatusGuideModal({
  onClose,
  t,
}: {
  onClose: () => void
  t: Translator
}) {
  const groups = [
    {
      describe: (status: string) => jobEffectiveStatusDescription(
        status as Parameters<typeof jobEffectiveStatusDescription>[0],
        t,
      ),
      statuses: [...executionStatuses, 'COMPLETED_WITH_WARNINGS'] as const,
      title: t('adminBatch.jobExecutionStatusesTitle'),
    },
    {
      describe: (status: string) => historicalRecoveryStatusDescription(
        status as typeof historicalRecoveryTaskStatuses[number],
        t,
      ),
      statuses: historicalRecoveryTaskStatuses,
      title: t('adminBatch.historicalRecoveryStatusesTitle'),
    },
    {
      describe: (status: string) => manualRequestStatusDescription(
        status as typeof manualRequestStatuses[number],
        t,
      ),
      statuses: manualRequestStatuses,
      title: t('adminBatch.manualRequestStatusesTitle'),
    },
    {
      describe: (status: string) => executionStatusDescription(
        status as typeof executionStatuses[number],
        t,
      ),
      statuses: executionStatuses,
      title: t('adminBatch.executionStatusesTitle'),
    },
    {
      describe: (status: string) => executionStageDescription(
        status as typeof executionStages[number],
        t,
      ),
      statuses: executionStages,
      title: t('adminBatch.executionStagesTitle'),
    },
    {
      describe: (status: string) => executionTargetStatusDescription(
        status as typeof executionPlanningStatuses[number],
        t,
      ),
      statuses: executionPlanningStatuses,
      title: t('adminBatch.executionTargetStatusesTitle'),
    },
    {
      describe: (status: string) => statusDescription(status, t),
      statuses: runStatuses,
      title: t('adminBatch.runStatusesTitle'),
    },
    {
      describe: (status: string) => statusDescription(status, t),
      statuses: sourceFileStatuses,
      title: t('adminBatch.sourceFileStatusesTitle'),
    },
    {
      describe: (status: string) => statusDescription(status, t),
      statuses: dataFileStatuses,
      title: t('adminBatch.dataFileStatusesTitle'),
    },
    {
      describe: (status: string) => statusDescription(status, t),
      statuses: lifecycleCategories,
      title: t('adminBatch.lifecycleStatusesTitle'),
    },
  ]

  return (
    <AdminBatchModal
      closeLabel={t('adminBatch.closeStatusGuide')}
      description={t('adminBatch.statusGuideHint')}
      onClose={onClose}
      title={t('adminBatch.statusGuideTitle')}
      titleId="status-guide-title"
    >
      <div className={modalStyles.statusGuideGroups}>
        {groups.map((group) => (
          <section key={group.title}>
            <h3>{group.title}</h3>
            <dl>
              {group.statuses.map((status) => (
                <div key={status}>
                  <dt>
                    <StatusBadge description={group.describe(status)} status={status} t={t} />
                  </dt>
                  <dd>{group.describe(status)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </AdminBatchModal>
  )
}
