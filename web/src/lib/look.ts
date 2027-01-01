/*
 * Light or dark. It follows the phone unless they chose otherwise, and the choice is kept on this device.
 * index.html reads the same key before the first paint, so a page never flashes in the other one.
 */
export type Look = "auto" | "light" | "dark"

const KEY = "tagstrul.look"
/** The same as --background in day.css. The browser's own bar takes it. */
const BAR = { light: "#f1f5f0", dark: "#101512" }

export function savedLook(): Look {
  try {
    const look = localStorage.getItem(KEY)
    return look === "light" || look === "dark" ? look : "auto"
  } catch {
    return "auto"
  }
}

export function showLook(look: Look) {
  const root = document.documentElement
  if (look === "auto") delete root.dataset.theme
  else root.dataset.theme = look
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'))
    meta.content = BAR[look === "auto" ? (meta.media.includes("dark") ? "dark" : "light") : look]
}

export function chooseLook(look: Look) {
  showLook(look)
  try {
    if (look === "auto") localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, look)
  } catch {
    // Private mode: it lasts until the page is closed.
  }
}
