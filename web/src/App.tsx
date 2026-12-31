import { lazy, Suspense } from "react"
import { BrowserRouter, Routes, Route } from "react-router"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { ErrorBoundary } from "@/components/ErrorBoundary"
import { PWAInstallBanner } from "@/components/PWAInstallBanner"
import { CookieConsentBanner } from "@/components/CookieConsentBanner"
import { PostHogPageTracker } from "@/components/PostHogPageTracker"
import { ScrollToTop } from "@/components/ScrollToTop"
import { Toaster } from "@/components/ui/sonner"
import { Loading } from "@/ds"
import { StartPage } from "@/pages/StartPage"
import { AboutPage } from "@/pages/AboutPage"
import { PrivacyPage } from "@/pages/PrivacyPage"
import { TermsPage } from "@/pages/TermsPage"
import { CookiePage } from "@/pages/CookiePage"
import { RouteIndexPage } from "@/pages/RouteIndexPage"
import { RoutePage } from "@/pages/RoutePage"
import { BlogIndexPage } from "@/pages/BlogIndexPage"
import { BlogPostPage } from "@/pages/BlogPostPage"

const named = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })))

const PosterPage = named(() => import("@/pages/PosterPage"), "PosterPage")
const AdminPage = named(() => import("@/pages/AdminPage"), "AdminPage")
const AdminDataPage = named(() => import("@/pages/AdminDataPage"), "AdminDataPage")

/** Install and cookie prompts. */
function GlobalBanners() {
  return (
    <div className="global-banners">
      <PWAInstallBanner />
      <CookieConsentBanner />
    </div>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <PostHogPageTracker />
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<StartPage />} />
            <Route path="/poster" element={<PosterPage />} />
            <Route path="/om" element={<AboutPage />} />
            <Route path="/integritet" element={<PrivacyPage />} />
            <Route path="/villkor" element={<TermsPage />} />
            <Route path="/cookies" element={<CookiePage />} />
            <Route path="/stracka" element={<RouteIndexPage />} />
            <Route path="/stracka/:route" element={<RoutePage />} />
            <Route path="/blogg" element={<BlogIndexPage />} />
            <Route path="/blogg/:slug" element={<BlogPostPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/admin/data" element={<AdminDataPage />} />
            </Route>
          </Routes>
          <ScrollToTop />
        </Suspense>
        <GlobalBanners />
        <Toaster position="bottom-center" />
      </ErrorBoundary>
    </BrowserRouter>
  )
}

export default App
