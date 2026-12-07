import { useCallback, useEffect, useState } from 'react'
import { ACTIVITY_TAGS } from '../utils/validators'

function readFiltersFromUrl() {
  const params = new URLSearchParams(window.location.search)

  const query = params.get('q') ?? ''

  const tags = [
    ...new Set((params.get('tags') ?? '').split(',').filter((tag) => ACTIVITY_TAGS.includes(tag))),
  ]

  return { query, tags }
}

export default function useUrlFilters() {
  const [filters, setFilters] = useState(readFiltersFromUrl)

  const { query, tags } = filters

  useEffect(() => {
    const url = new URL(window.location.href)

    if (query.trim()) {
      url.searchParams.set('q', query)
    } else {
      url.searchParams.delete('q')
    }

    if (tags.length > 0) {
      url.searchParams.set('tags', tags.join(','))
    } else {
      url.searchParams.delete('tags')
    }

    if (url.href !== window.location.href) {
      window.history.replaceState(window.history.state, '', url.toString())
    }
  }, [query, tags])

  useEffect(() => {
    function handlePopState() {
      setFilters(readFiltersFromUrl())
    }

    window.addEventListener('popstate', handlePopState)

    return () => {
      window.removeEventListener('popstate', handlePopState)
    }
  }, [])

  const setQuery = useCallback((value) => {
    setFilters((previous) => ({
      ...previous,
      query: value,
    }))
  }, [])

  const toggleTag = useCallback((tag) => {
    setFilters((previous) => ({
      ...previous,
      tags: previous.tags.includes(tag)
        ? previous.tags.filter((item) => item !== tag)
        : [...previous.tags, tag],
    }))
  }, [])

  const clearTags = useCallback(() => {
    setFilters((previous) => ({
      ...previous,
      tags: [],
    }))
  }, [])

  const clearFilters = useCallback(() => {
    setFilters({
      query: '',
      tags: [],
    })
  }, [])

  return {
    query,
    tags,
    setQuery,
    toggleTag,
    clearTags,
    clearFilters,
  }
}
