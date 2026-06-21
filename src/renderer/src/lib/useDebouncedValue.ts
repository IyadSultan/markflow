import { useEffect, useRef, useState } from 'react'

/**
 * Returns `value` debounced by `delay` ms. The first value is returned
 * immediately; subsequent changes settle after the delay. Used to throttle the
 * live preview while typing (PRD §7.3.3: debounced at ~300ms to avoid flicker).
 */
export function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])

  return debounced
}
