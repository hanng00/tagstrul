import { lazy, Suspense } from "react"
import { BrowserRouter, Routes, Route } from "react-router"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { ErrorBoundary } from "@/components/ErrorBoundary"
import { PWAInstallBanner } from "@/components/PWAInstallBanner"
import { CookieConsentBanner } from "@/components/CookieConsentBanner"
import { PostHogPageTracker } from "@/components/PostHogPageTracker"
import { ScrollToTop } from "@/components/ScrollToTop"
import { Loading } from "@/components/Message"
import { StartPage } from "@/pages/StartPage"
import { AboutPage } from "@/pages/AboutPage"
import { AnswerPage } from "@/pages/AnswerPage"
import { NotFoundPage } from "@/pages/NotFoundPage"
import { PrivacyPage } from "@/pages/PrivacyPage"
import { TermsPage } from "@/pages/TermsPage"
import { CookiePage } from "@/pages/CookiePage"
import { RankingPage } from "@/pages/RankingPage"
import { RoutePage } from "@/pages/RoutePage"

const named = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })))

const PosterPage = named(() => import("@/pages/PosterPage"), "PosterPage")
const AdminPage = named(() => import("@/pages/AdminPage"), "AdminPage")
const AdminDataPage = named(() => import("@/pages/AdminDataPage"), "AdminDataPage")

export function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <PostHogPageTracker />
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<StartPage />} />
            <Route path="/stracka" element={<RankingPage />} />
            <Route path="/stracka/:route" element={<RoutePage />} />
            <Route path="/ersattning" element={<AnswerPage />} />
            <Route path="/om" element={<AboutPage />} />
            <Route path="/integritet" element={<PrivacyPage />} />
            <Route path="/villkor" element={<TermsPage />} />
            <Route path="/cookies" element={<CookiePage />} />
            <Route path="/poster" element={<PosterPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/admin/data" element={<AdminDataPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <ScrollToTop />
        </Suspense>
        <div className="global-banners">
          <CookieConsentBanner then={<PWAInstallBanner />} />
        </div>
      </ErrorBoundary>
    </BrowserRouter>
  )
}

export default App
