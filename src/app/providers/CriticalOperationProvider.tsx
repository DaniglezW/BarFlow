import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

interface CriticalOperationContextValue {
  isCritical: boolean
  beginCritical: () => void
  endCritical: () => void
}

const CriticalOperationContext = createContext<CriticalOperationContextValue | null>(null)

export function CriticalOperationProvider({ children }: { children: ReactNode }) {
  const counterRef = useRef(0)
  const [isCritical, setIsCritical] = useState(false)

  const beginCritical = useCallback(() => {
    counterRef.current += 1
    setIsCritical(true)
  }, [])

  const endCritical = useCallback(() => {
    counterRef.current = Math.max(0, counterRef.current - 1)
    setIsCritical(counterRef.current > 0)
  }, [])

  const value = useMemo(
    () => ({
      isCritical,
      beginCritical,
      endCritical,
    }),
    [beginCritical, endCritical, isCritical],
  )

  return (
    <CriticalOperationContext.Provider value={value}>
      {children}
    </CriticalOperationContext.Provider>
  )
}

export function useCriticalOperation(): CriticalOperationContextValue {
  const context = useContext(CriticalOperationContext)
  if (!context) {
    throw new Error('useCriticalOperation debe usarse dentro de CriticalOperationProvider')
  }

  return context
}

export function useCriticalOperationScope(active: boolean): void {
  const { beginCritical, endCritical } = useCriticalOperation()

  useEffect(() => {
    if (!active) {
      return
    }

    beginCritical()
    return () => endCritical()
  }, [active, beginCritical, endCritical])
}
