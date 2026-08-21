import { useEffect, useState } from 'react'

type Orientation = 'portrait' | 'landscape'

export function useOrientation(): Orientation {
  const [orientation, setOrientation] = useState<Orientation>(() =>
    typeof window !== 'undefined' && window.matchMedia('(orientation: portrait)').matches
      ? 'portrait'
      : 'landscape',
  )

  useEffect(() => {
    const mediaQuery = window.matchMedia('(orientation: portrait)')

    const handleChange = (event: MediaQueryListEvent) => {
      setOrientation(event.matches ? 'portrait' : 'landscape')
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  return orientation
}

export function useIsLandscape(): boolean {
  return useOrientation() === 'landscape'
}
