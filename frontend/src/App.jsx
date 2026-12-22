import { useEffect } from "react"
import { BrowserRouter, Routes, Route, matchPath, useLocation } from "react-router-dom"

import useAuthStore from "./store/auth/authStore.js"
import ProtectedRoute from "./components/ProtectedRoute"

import LandingPage from "./pages/LandingPage"
import DashboardPage from "./pages/DashboardPage"
import AnalysisPage from "./pages/AnalysisPage"
import HistoryPage from "./pages/HistoryPage"
import ResumeDetailPage from "./pages/ResumeDetailPage"
import NotFound from "./pages/NotFound"

const ROUTE_TITLES = [
  { path: "/", title: "ResumeAI | AI Resume Analyser" },
  { path: "/dashboard", title: "Dashboard | ResumeAI" },
  { path: "/analysis", title: "Analyse a Resume | ResumeAI" },
  { path: "/history/:resumeId", title: "Resume Report | ResumeAI" },
  { path: "/history", title: "Resume History | ResumeAI" },
]

function RouteEffects() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    const route = ROUTE_TITLES.find(({ path }) =>
      matchPath({ path, end: true }, pathname)
    )
    document.title = route?.title ?? "Page Not Found | ResumeAI"

    if (hash) return

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    })
  }, [pathname, hash])

  return null
}

function App() {
  const initAuth = useAuthStore((state) => state.initAuth)

  useEffect(() => {
    initAuth()
  }, [initAuth])

  return (
    <BrowserRouter>
      <RouteEffects />
      <Routes>

        {/* Public */}
        <Route path="/" element={<LandingPage />} />

        {/* Protected */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/analysis"
          element={
            <ProtectedRoute>
              <AnalysisPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <HistoryPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/history/:resumeId"
          element={
            <ProtectedRoute>
              <ResumeDetailPage />
            </ProtectedRoute>
          }
        />

        {/* 404 */}
        <Route path="*" element={<NotFound />} />

      </Routes>
    </BrowserRouter>
  )
}

export default App