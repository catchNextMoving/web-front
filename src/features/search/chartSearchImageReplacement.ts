export function isImageReplacementRequired(contentJson: Record<string, unknown> | null | undefined) {
  return contentJson?.status === 'NEEDS_INPUT'
    && contentJson.errorCode === 'IMAGE_REPLACEMENT_REQUIRED'
}
