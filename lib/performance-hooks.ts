'use client'

import { useEffect, useRef, useCallback, useMemo, useState } from 'react'

/**
 * Hook for debouncing values to prevent excessive re-renders
 */
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(handler)
    }
  }, [value, delay])

  return debouncedValue
}

/**
 * Hook for throttling function calls
 */
export function useThrottle<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): T {
  const timeoutRef = useRef<NodeJS.Timeout>()
  const lastExecRef = useRef<number>(0)

  return useCallback((...args: Parameters<T>) => {
    const now = Date.now()
    
    if (now - lastExecRef.current > delay) {
      lastExecRef.current = now
      return func(...args)
    } else {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = setTimeout(() => {
        lastExecRef.current = Date.now()
        func(...args)
      }, delay - (now - lastExecRef.current))
    }
  }, [func, delay]) as T
}

/**
 * Hook for caching expensive computations
 */
export function useMemoWithCache<T>(
  factory: () => T,
  deps: React.DependencyList,
  key: string
): T {
  const cacheRef = useRef<Map<string, { value: T; timestamp: number }>>(new Map())
  
  return useMemo(() => {
    const cache = cacheRef.current
    const cached = cache.get(key)
    const now = Date.now()
    
    // Cache for 5 minutes
    if (cached && now - cached.timestamp < 5 * 60 * 1000) {
      return cached.value
    }
    
    const value = factory()
    cache.set(key, { value, timestamp: now })
    return value
  }, deps)
}

/**
 * Hook for intersection observer to lazy load components
 */
export function useIntersectionObserver(
  ref: React.RefObject<Element>,
  options: IntersectionObserverInit = {}
) {
  const [isIntersecting, setIsIntersecting] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    const observer = new IntersectionObserver(([entry]) => {
      setIsIntersecting(entry.isIntersecting)
    }, options)

    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, options])

  return isIntersecting
}

/**
 * Hook for preloading images
 */
export function useImagePreloader(urls: string[]) {
  useEffect(() => {
    urls.forEach(url => {
      const img = new Image()
      img.src = url
    })
  }, [urls])
}

/**
 * Hook for cached API calls
 */
export function useCachedFetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  deps: React.DependencyList = []
) {
  const cacheRef = useRef<Map<string, { data: T; timestamp: number }>>(new Map())
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    const cache = cacheRef.current
    const cached = cache.get(key)
    const now = Date.now()
    
    // Cache for 2 minutes
    if (cached && now - cached.timestamp < 2 * 60 * 1000) {
      setData(cached.data)
      return
    }

    setLoading(true)
    setError(null)
    
    fetcher()
      .then(data => {
        cache.set(key, { data, timestamp: now })
        setData(data)
      })
      .catch(err => {
        setError(err)
      })
      .finally(() => {
        setLoading(false)
      })
  }, deps)

  return { data, loading, error }
}
