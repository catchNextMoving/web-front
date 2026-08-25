import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  fetchMarketCatalog,
  type AssetClass,
  type MarketCatalog,
  type MarketInstrumentType,
  type MarketListing,
  type MarketProductForm,
  type MarketTimeframe,
} from '../../lib/api/marketData'
import { getInitialMarketListing } from './marketCatalogSelection'
import { getDefaultTimeframe } from './marketTimeframes'

export type CatalogStatus = 'empty' | 'error' | 'loading' | 'success'

type UseMarketCatalogSelectionOptions = {
  requestedListingId: string | null
  requestedTimeframe: string | null
}

export function useMarketCatalogSelection({
  requestedListingId,
  requestedTimeframe,
}: UseMarketCatalogSelectionOptions) {
  const [catalog, setCatalog] = useState<MarketCatalog | null>(null)
  const [catalogStatus, setCatalogStatus] = useState<CatalogStatus>('loading')
  const [assetClass, setAssetClass] = useState<AssetClass | ''>('')
  const [exchange, setExchange] = useState('')
  const [productForm, setProductForm] = useState<MarketProductForm | ''>('')
  const [instrumentType, setInstrumentType] = useState<MarketInstrumentType | ''>('')
  const [listingId, setListingId] = useState('')
  const [timeframe, setTimeframe] = useState<MarketTimeframe>('')

  const selectListing = useCallback((listing: MarketListing | undefined) => {
    if (!listing) {
      return
    }

    setAssetClass(listing.assetClass)
    setExchange(listing.exchange)
    setProductForm(listing.productForm)
    setInstrumentType(listing.instrumentType)
    setListingId(listing.id)
    setTimeframe((current) =>
      listing.supportedTimeframes.includes(current) ? current : getDefaultTimeframe(listing),
    )
  }, [])

  useEffect(() => {
    let isMounted = true

    fetchMarketCatalog()
      .then((nextCatalog) => {
        if (!isMounted) {
          return
        }

        const initialListing = getInitialMarketListing(nextCatalog, requestedListingId)
        setCatalog(nextCatalog)

        if (!initialListing) {
          setCatalogStatus('empty')
          return
        }

        setCatalogStatus('success')
        selectListing(initialListing)
        setTimeframe(
          requestedTimeframe && initialListing.supportedTimeframes.includes(requestedTimeframe)
            ? requestedTimeframe
            : getDefaultTimeframe(initialListing),
        )
      })
      .catch(() => {
        if (!isMounted) {
          return
        }

        setCatalog(null)
        setCatalogStatus('error')
        setAssetClass('')
        setExchange('')
        setProductForm('')
        setInstrumentType('')
        setListingId('')
        setTimeframe('')
      })

    return () => {
      isMounted = false
    }
  }, [requestedListingId, requestedTimeframe, selectListing])

  const assetClassOptions = useMemo(() => catalog?.assetClasses ?? [], [catalog])
  const exchangeOptions = useMemo(
    () => catalog?.exchanges.filter((item) => item.assetClasses.includes(assetClass)) ?? [],
    [assetClass, catalog],
  )
  const productFormOptions = useMemo(
    () => Array.from(new Set(
      catalog?.instrumentTypes
        .filter((item) => item.assetClass === assetClass && item.exchange === exchange)
        .map((item) => item.productForm) ?? [],
    )),
    [assetClass, catalog, exchange],
  )
  const instrumentTypeOptions = useMemo(
    () => catalog?.instrumentTypes.filter(
      (item) =>
        item.assetClass === assetClass
        && item.exchange === exchange
        && item.productForm === productForm,
    ) ?? [],
    [assetClass, catalog, exchange, productForm],
  )
  const symbolOptions = useMemo(
    () => catalog?.symbols.filter(
      (listing) =>
        listing.assetClass === assetClass
        && listing.exchange === exchange
        && listing.productForm === productForm
        && listing.instrumentType === instrumentType,
    ) ?? [],
    [assetClass, catalog, exchange, instrumentType, productForm],
  )
  const selectedListing = useMemo(
    () => symbolOptions.find((listing) => listing.id === listingId) ?? null,
    [listingId, symbolOptions],
  )

  function selectAssetClass(nextAssetClass: AssetClass) {
    selectListing(catalog?.symbols.find((listing) => listing.assetClass === nextAssetClass))
  }

  function selectExchange(nextExchange: string) {
    selectListing(catalog?.symbols.find(
      (listing) => listing.assetClass === assetClass && listing.exchange === nextExchange,
    ))
  }

  function selectProductForm(nextProductForm: MarketProductForm) {
    selectListing(catalog?.symbols.find(
      (listing) =>
        listing.assetClass === assetClass
        && listing.exchange === exchange
        && listing.productForm === nextProductForm,
    ))
  }

  function selectInstrumentType(nextInstrumentType: MarketInstrumentType) {
    selectListing(catalog?.symbols.find(
      (listing) =>
        listing.assetClass === assetClass
        && listing.exchange === exchange
        && listing.productForm === productForm
        && listing.instrumentType === nextInstrumentType,
    ))
  }

  function selectListingId(nextListingId: string) {
    selectListing(symbolOptions.find((listing) => listing.id === nextListingId))
  }

  return {
    assetClass,
    assetClassOptions,
    catalogStatus,
    exchange,
    exchangeOptions,
    instrumentType,
    instrumentTypeOptions,
    listingId,
    productForm,
    productFormOptions,
    selectAssetClass,
    selectExchange,
    selectInstrumentType,
    selectListing,
    selectListingId,
    selectProductForm,
    selectedListing,
    setTimeframe,
    symbolOptions,
    timeframe,
  }
}
