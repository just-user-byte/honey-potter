import { Component, type ErrorInfo, type ReactNode } from 'react'
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Honeypots from './pages/Honeypots'
import Credentials from './pages/Credentials'
import Events from './pages/Events'
import Settings from './pages/Settings'
import { ScrollToTopButton } from './components/ui'
import { AuthProvider, useAuth } from './services/auth'
import { I18nProvider, useI18n } from './services/i18n'
import Layout from './components/Layout'

const queryClient = new QueryClient()

class RouteErrorBoundary extends Component<{ children: ReactNode; language: 'en' | 'ru' }, { hasError: boolean }> {
  constructor(props: { children: ReactNode; language: 'en' | 'ru' }) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('RouteErrorBoundary caught error', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="panel p-8 text-sm text-rose-700">
          {this.props.language === 'ru'
            ? 'Страница событий упала во время рендера. Обновите страницу; если ошибка повторится, её уже можно локализовать по ErrorBoundary.'
            : 'The events page crashed during render. Refresh once; if it happens again, the failure is now localized by the error boundary.'}
        </div>
      )
    }

    return this.props.children
  }
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  const { language } = useI18n()

  if (isLoading) {
    return (
      <div className="shell flex items-center justify-center px-6">
        <div className="panel flex w-full max-w-sm items-center justify-center gap-3 px-6 py-10 text-sm text-slate-500">
          <div className="h-2.5 w-2.5 animate-pulse rounded-full bg-accent" />
          {language === 'ru' ? 'Подготавливаем рабочее пространство' : 'Preparing control surface'}
        </div>
      </div>
    )
  }

  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />
}

function AppRoutes() {
  const { language } = useI18n()

  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="honeypots" element={<Honeypots />} />
          <Route path="credentials" element={<Credentials />} />
          <Route
            path="events"
            element={
              <RouteErrorBoundary language={language}>
                <Events />
              </RouteErrorBoundary>
            }
          />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
      <ScrollToTopButton label={language === 'ru' ? 'Наверх' : 'Top'} />
    </>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <AuthProvider>
          <Router>
            <AppRoutes />
          </Router>
        </AuthProvider>
      </I18nProvider>
    </QueryClientProvider>
  )
}
