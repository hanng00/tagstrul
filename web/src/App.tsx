import { lazy, Suspense } from "react"
import { BrowserRouter, Routes, Route, useLocation } from "react-router"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { OnboardingGuard } from "@/components/OnboardingGuard"
import { ErrorBoundary } from "@/components/ErrorBoundary"
import { PWAInstallBanner } from "@/components/PWAInstallBanner"
import { CookieConsentBanner } from "@/components/CookieConsentBanner"
import { PostHogPageTracker } from "@/components/PostHogPageTracker"
import { Toaster } from "@/components/ui/sonner"
import { Loading } from "@/ds"
import { LandingPage } from "@/pages/LandingPage"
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

const LoginScreen = named(() => import("@/screens/LoginScreen"), "LoginScreen")
const NewHomePage = named(() => import("@/pages/NewHomePage"), "NewHomePage")
const StartScreen = named(() => import("@/screens/StartScreen"), "StartScreen")
const AppSection = lazy(() => import("@/screens/routes"))
const PosterPage = named(() => import("@/pages/PosterPage"), "PosterPage")
const AdminPage = named(() => import("@/pages/AdminPage"), "AdminPage")
const AdminDataPage = named(() => import("@/pages/AdminDataPage"), "AdminDataPage")

/** Install and cookie prompts, kept off the app's own screens' way while loading. */
function GlobalBanners() {
  const { pathname } = useLocation()
  if (pathname.startsWith("/login") || pathname.startsWith("/onboarding")) return null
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
            <Route path="/" element={<LandingPage />} />
            <Route path="/ny" element={<NewHomePage />} />
            <Route path="/login" element={<LoginScreen />} />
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
              <Route element={<OnboardingGuard />}>
                <Route path="/onboarding" element={<StartScreen />} />
                <Route path="/app/*" element={<AppSection />} />
              </Route>
            </Route>
          </Routes>
        </Suspense>
        <GlobalBanners />
        <Toaster position="bottom-center" />
      </ErrorBoundary>
    </BrowserRouter>
  )
}

export default App
