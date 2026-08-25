export type ProductMode = 'beta' | 'stable'

const configuredProductMode = import.meta.env.VITE_PRODUCT_MODE?.trim().toLowerCase()

export const productMode: ProductMode = configuredProductMode === 'stable' ? 'stable' : 'beta'
export const isBetaMode = productMode === 'beta'
