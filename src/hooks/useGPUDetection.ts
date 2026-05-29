import { useEffect, useState } from 'react'
import { getGPUTier } from 'detect-gpu'

export function useGPUDetection() {
  const [tier, setTier] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    getGPUTier().then((g: any) => {
      if (!mounted) return
      setTier(g.tier ?? g.type ?? null)
    }).catch(() => {})
    return () => {
      mounted = false
    }
  }, [])

  return { tier }
}
