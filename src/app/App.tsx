import { useEffect, useState, type ReactNode } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { ErrorBoundary } from '@/app/ErrorBoundary'
import { AppRouter } from '@/app/AppRouter'
import { ThemeProvider } from '@/app/providers/ThemeProvider'
import { CriticalOperationProvider } from '@/app/providers/CriticalOperationProvider'
import { initializeDatabase } from '@/db/database'
import { PageLoader } from '@/components/feedback/LoadingState'
import { ErrorFallback } from '@/components/feedback/ErrorFallback'

export function App() {
  const [ready, setReady] = useState(false)
  const [initError, setInitError] = useState<unknown>(null)

  useEffect(() => {
    initializeDatabase()
      .then(() => setReady(true))
      .catch((error: unknown) => setInitError(error))
  }, [])

  if (initError) {
    return (
      <AppProviders>
        <ErrorFallback
          error={initError}
          onRetry={() => {
            setInitError(null)
            initializeDatabase()
              .then(() => setReady(true))
              .catch((error: unknown) => setInitError(error))
          }}
        />
      </AppProviders>
    )
  }

  if (!ready) {
    return (
      <AppProviders>
        <PageLoader />
      </AppProviders>
    )
  }

  return (
    <AppProviders>
      <ErrorBoundary>
        <AppRouter />
      </ErrorBoundary>
    </AppProviders>
  )
}

function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <CriticalOperationProvider>
        <BrowserRouter>{children}</BrowserRouter>
      </CriticalOperationProvider>
    </ThemeProvider>
  )
}
