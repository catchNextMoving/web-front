export type ChartSearchMissingField =
  | 'asset_class'
  | 'image'
  | 'instrument_type'
  | 'product_form'
  | 'symbol'
  | 'timeframe'

export type ChartSearchNeedsInput = {
  kind: 'image-replacement' | 'metadata' | 'unknown'
  missingFields: ChartSearchMissingField[]
}

const missingFieldAliases: Record<string, ChartSearchMissingField> = {
  assetClass: 'asset_class',
  asset_class: 'asset_class',
  dateRange: 'image',
  date_range: 'image',
  image: 'image',
  instrumentType: 'instrument_type',
  instrument_type: 'instrument_type',
  interval: 'timeframe',
  productForm: 'product_form',
  product_form: 'product_form',
  symbol: 'symbol',
  timeframe: 'timeframe',
}

export function readChartSearchNeedsInput(
  contentJson: Record<string, unknown> | null | undefined,
): ChartSearchNeedsInput | null {
  const status = readNonBlankString(contentJson?.status)?.toUpperCase()
  if (status !== 'NEEDS_INPUT' && status !== 'NEEDS_CLARIFICATION') {
    return null
  }

  const errorCode = readNonBlankString(contentJson?.errorCode)?.toUpperCase()
  const warningCodes = readWarningCodes(contentJson?.warnings)
  const normalizedFields = normalizeMissingFields(
    contentJson?.missingFields ?? contentJson?.missing_fields,
  )

  if (
    errorCode === 'IMAGE_REPLACEMENT_REQUIRED'
    || warningCodes.has('image_replacement_required')
  ) {
    return {
      kind: 'image-replacement',
      missingFields: normalizedFields.hasUnknown ? [] : normalizedFields.fields,
    }
  }

  if (
    errorCode === 'SEARCH_NEEDS_INPUT'
    || warningCodes.has('missing_chart_metadata')
  ) {
    return {
      kind: 'metadata',
      missingFields: normalizedFields.hasUnknown ? [] : normalizedFields.fields,
    }
  }

  return { kind: 'unknown', missingFields: [] }
}

export function isImageReplacementRequired(
  contentJson: Record<string, unknown> | null | undefined,
) {
  return readChartSearchNeedsInput(contentJson)?.kind === 'image-replacement'
}

function normalizeMissingFields(value: unknown) {
  if (value === undefined || value === null) {
    return { fields: [] as ChartSearchMissingField[], hasUnknown: false }
  }
  if (!Array.isArray(value)) {
    return { fields: [] as ChartSearchMissingField[], hasUnknown: true }
  }

  const fields: ChartSearchMissingField[] = []
  let hasUnknown = false
  for (const rawField of value) {
    const field = typeof rawField === 'string'
      ? missingFieldAliases[rawField.trim()]
      : undefined
    if (!field) {
      hasUnknown = true
      continue
    }
    if (!fields.includes(field)) fields.push(field)
  }

  return { fields, hasUnknown }
}

function readWarningCodes(value: unknown) {
  const codes = new Set<string>()
  if (!Array.isArray(value)) return codes

  for (const warning of value) {
    if (typeof warning !== 'object' || warning === null || Array.isArray(warning)) {
      continue
    }
    const code = readNonBlankString((warning as Record<string, unknown>).code)
    if (code) codes.add(code.toLowerCase())
  }

  return codes
}

function readNonBlankString(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}
