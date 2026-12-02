import { useEffect, useRef, useState } from "react"
import { Outlet, useLocation } from "react-router"
import { AppChrome } from "@/components/AppLayout"

/** Which tab a screen belongs to, so the tab bar always shows where you are. */
function tabFor(path: string) {
  if (path.startsWith("/app/routes")) return "/app/routes"
  if (path.startsWith("/app/profile")) return "/app/profile"
  return "/app"
}

function depth(path: string) {
  return path.split("/").filter(Boolean).length
}

function animationFor(from: string, to: string) {
  if (tabFor(from) !== tabFor(to) && depth(to) <= 2) return "proto-tab"
  if (depth(to) > depth(from)) return "proto-push"
  if (depth(to) < depth(from)) return "proto-pop"
  return ""
}

/**
 * PROTOTYPE. The app frame for the flows: the tab bar on every screen with the right tab lit,
 * sub-screens that slide in from the right, and back that slides left.
 */
export function ProtoLayout() {
  const { pathname } = useLocation()
  const [seen, setSeen] = useState({ path: pathname, animation: "" })
  if (seen.path !== pathname) setSeen({ path: pathname, animation: animationFor(seen.path, pathname) })

  // A new screen starts at the top, like in the app. (In Storybook the phone frame scrolls.)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const scroller = ref.current?.closest(".overflow-y-auto")
    if (scroller) scroller.scrollTop = 0
    else window.scrollTo(0, 0)
  }, [pathname])

  return (
    <AppChrome activeTab={tabFor(pathname)}>
      <div key={pathname} ref={ref} className={`flex flex-1 flex-col ${seen.animation}`}>
        <Outlet />
      </div>
    </AppChrome>
  )
}
