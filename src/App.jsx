import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Portfolio from './pages/Portfolio'
import Money from './pages/Money'
import Budget from './pages/Budget'
import Report from './pages/Report'
import Settings from './pages/Settings'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 60_000,
      gcTime: 5 * 60_000,
    },
  },
})

function RequireApiKey({ children }) {
  const hasKey = Boolean(localStorage.getItem('ia_api_key'))
  if (!hasKey) return <Navigate to="/settings" replace />
  return children
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/settings" element={<Settings />} />
          <Route
            path="/*"
            element={
              <RequireApiKey>
                <Layout>
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/portfolio" element={<Portfolio />} />
                    <Route path="/money" element={<Money />} />
                    <Route path="/budget" element={<Budget />} />
                    <Route path="/report" element={<Report />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Layout>
              </RequireApiKey>
            }
          />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}