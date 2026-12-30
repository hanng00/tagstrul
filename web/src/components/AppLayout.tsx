import { useEffect, useRef, useState } from "react"
import { NavLink, Outlet, useLocation } from "react-router"
import { Home, Route, User } from "lucide-react"
import { ErrorBoundary } from "@/components/ErrorBoundary"
import { cn } from "@/lib/utils"

const tabs = [
  { to: "/app", icon: Home, label: "Hem" },
  { to: "/app/routes", icon: Route, label: "Pendlingar" },
  { to: "/app/profile", icon: User, label: "Profil" },
] as const

/** Which tab a screen belongs to. Each tab has its own stack, and its tab stays lit. */
function tabFor(path: string) {
  if (path.startsWith("/app/routes")) return "/app/routes"
  if (path.startsWith("/app/profile")) return "/app/profile"
  return "/app"
}

const depth = (path: string) => path.split("/").filter(Boolean).length

function animationFor(from: string, to: string) {
  if (tabFor(from) !== tabFor(to) && depth(to) <= 2) return "screen-tab"
  if (depth(to) > depth(from)) return "screen-push"
  if (depth(to) < depth(from)) return "screen-pop"
  return ""
}

/**
 * The app frame: the screen, and the tab bar with the current stack's tab lit. Sub-screens
 * slide in from the right, back slides left.
 */
export function AppLayout() {
  const { pathname } = useLocation()
  const [seen, setSeen] = useState({ path: pathname, animation: "" })
  if (seen.path !== pathname) setSeen({ path: pathname, animation: animationFor(seen.path, pathname) })
  const active = tabFor(pathname)

  // A new screen starts at the top. (In Storybook the phone frame is what scrolls.)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const scroller = ref.current?.closest(".overflow-y-auto")
    if (scroller) scroller.scrollTop = 0
    else window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="mx-auto flex min-h-svh max-w-lg flex-col bg-background pb-20">
      <ErrorBoundary>
        <div key={pathname} ref={ref} className={cn("flex flex-1 flex-col", seen.animation)}>
          <Outlet />
        </div>
      </ErrorBoundary>

      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card pb-safe">
        <div className="mx-auto flex max-w-lg">
          {tabs.map(({ to, icon: Icon, label }) => {
            const on = active === to
            return (
              <NavLink
                key={to}
                to={to}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "relative flex h-16 flex-1 flex-col items-center justify-center gap-1 text-body transition-colors",
                  on ? "font-semibold text-primary" : "font-medium text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="size-[22px]" strokeWidth={on ? 2.25 : 1.75} />
                <span>{label}</span>
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
