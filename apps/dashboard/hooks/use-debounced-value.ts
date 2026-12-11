"use client"

import { useEffect, useState } from "react"

/** `value`, but only after it has stopped changing for `delay` ms: lets a filter follow typing without a pass per key. */
export function useDebouncedValue<T>(value: T, delay = 200): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}
