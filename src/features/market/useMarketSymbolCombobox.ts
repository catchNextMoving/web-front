import { useMemo, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { MarketListing } from '../../lib/api/marketData'

type MarketCatalogStatus = 'empty' | 'error' | 'loading' | 'success'

type UseMarketSymbolComboboxOptions = {
  catalogStatus: MarketCatalogStatus
  onSelectListing: (listing: MarketListing | undefined) => void
  selectedListing: MarketListing | null
  symbolOptions: MarketListing[]
}

export function useMarketSymbolCombobox({
  catalogStatus,
  onSelectListing,
  selectedListing,
  symbolOptions,
}: UseMarketSymbolComboboxOptions) {
  const [query, setQuery] = useState<string | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const searchQuery = query ?? ''
  const inputValue = query ?? selectedListing?.displayName ?? ''
  const filteredOptions = useMemo(
    () => filterMarketListingOptions(symbolOptions, searchQuery),
    [searchQuery, symbolOptions],
  )

  function reset() {
    setQuery(null)
    setActiveIndex(0)
    setIsOpen(false)
  }

  function selectListingId(listingId: string) {
    onSelectListing(symbolOptions.find((listing) => listing.id === listingId))
    reset()
  }

  function handleInputChange(nextQuery: string) {
    setQuery(nextQuery)
    setActiveIndex(0)
    setIsOpen(true)
  }

  function handleToggle() {
    if (catalogStatus === 'success') setIsOpen((current) => !current)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (catalogStatus !== 'success') return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setIsOpen(true)
      setActiveIndex((index) => filteredOptions.length > 0
        ? Math.min(index + 1, filteredOptions.length - 1)
        : 0)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setIsOpen(true)
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter') {
      const nextListing = filteredOptions[activeIndex]
      if (nextListing) {
        event.preventDefault()
        onSelectListing(nextListing)
        reset()
      }
    } else if (event.key === 'Escape') {
      reset()
    }
  }

  return {
    activeIndex,
    filteredOptions,
    handleBlur: () => setIsOpen(false),
    handleFocus: () => setIsOpen(true),
    handleInputChange,
    handleKeyDown,
    handleToggle,
    inputValue,
    isOpen,
    reset,
    selectListingId,
  }
}

export function filterMarketListingOptions(options: MarketListing[], query: string) {
  const trimmedQuery = query.trim()
  if (!trimmedQuery) return options

  const lowercaseQuery = trimmedQuery.toLowerCase()
  const normalizedQuery = normalizeSymbolSearchValue(trimmedQuery)

  return options.filter((listing) => {
    const searchableText = [
      listing.displayName,
      listing.symbol,
      listing.baseSymbol ?? '',
      listing.quoteSymbol ?? '',
      listing.currency ?? '',
      listing.dataProvider,
      listing.market,
      listing.marketType,
      listing.exchange,
      listing.instrumentType,
      listing.productForm,
      listing.id,
    ].join(' ')

    return searchableText.toLowerCase().includes(lowercaseQuery)
      || normalizeSymbolSearchValue(searchableText).includes(normalizedQuery)
  })
}

function normalizeSymbolSearchValue(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '')
}
