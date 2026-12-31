/** Opens the start page with the login first. */
export const LOGIN = "/?logga-in=1"

/** The guides became pages that answer with numbers. */
const GUIDES: Record<string, string> = { "vanligaste-forseningarna-malardalen": "/stracka" }

/**
 * Where an address from before the new app leads now, or null if it still exists. Notifications,
 * bookmarks and home screen icons keep the old ones for a long time. Tags and routes stay on.
 */
export function newAddress(pathname: string, search: string): string | null {
  const path = pathname.replace(/\/+$/, "")
  const q = new URLSearchParams(search)
  const guide = /^\/blogg(?:\/([^/]+))?$/.exec(path)
  if (guide) return `${GUIDES[guide[1]] ?? "/ersattning"}${search}`
  const claim = /^\/app\/claim\/([^/]+)$/.exec(path)
  if (claim) q.set("resa", decodeURIComponent(claim[1]))
  // A route to start with is worth more than a login. Someone signed in already never sees the login.
  else if (path === "/login" || path === "/onboarding" || path === "/app" || path.startsWith("/app/")) {
    if (!q.has("fran")) q.set("logga-in", "1")
  } else if (path !== "/ny") return null
  return q.size ? `/?${q}` : "/"
}
