import { useEffect } from 'react'

export function useResizeObserver(
  element: HTMLElement | null,
  callback: (entry: ResizeObserverEntry) => void,
) {
  useEffect(() => {
    if (!element) return
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) callback(e)
    })
    ro.observe(element)
    return () => ro.disconnect()
  }, [element, callback])
}
