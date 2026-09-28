import type { Translator } from '../../../shared/types'
import {
  type ChartSearchMissingField,
  type ChartSearchNeedsInput,
} from '../../search/model'

const missingFieldMessageKeys = {
  asset_class: 'workspace.results.missingField.assetClass',
  image: 'workspace.results.missingField.image',
  instrument_type: 'workspace.results.missingField.instrumentType',
  product_form: 'workspace.results.missingField.productForm',
  symbol: 'workspace.results.missingField.symbol',
  timeframe: 'workspace.results.missingField.timeframe',
} as const satisfies Record<ChartSearchMissingField, Parameters<Translator>[0]>

export function getWorkspaceNeedsInputPresentation(
  needsInput: ChartSearchNeedsInput,
  t: Translator,
) {
  if (needsInput.kind === 'image-replacement') {
    return {
      description: t('workspace.results.imageReplacementDescription'),
      kind: needsInput.kind,
      missingFieldLabels: [],
      title: t('workspace.results.imageReplacement'),
    }
  }

  return {
    description: t('workspace.results.needsInputDescription'),
    kind: needsInput.kind,
    missingFieldLabels: needsInput.kind === 'metadata'
      ? needsInput.missingFields.map((field) => t(missingFieldMessageKeys[field]))
      : [],
    title: t('workspace.results.needsInput'),
  }
}
