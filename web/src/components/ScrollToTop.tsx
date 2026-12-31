import { useLayoutEffect } from "react"
import { useLocation, useNavigationType } from "react-router"

/** A link opens its page at the top, or at the part it names. Going back keeps the place you were at. */
export function ScrollToTop() {
  const { pathname, hash } = useLocation()
  const type = useNavigationType()
  useLayoutEffect(() => {
    const part = hash ? document.getElementById(hash.slice(1)) : null
    if (part) part.scrollIntoView()
    else if (type !== "POP") window.scrollTo(0, 0)
  }, [pathname, hash, type])
  return null
}
