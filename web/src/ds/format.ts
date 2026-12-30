/** "1 234 kr", never broken across two lines. */
export function formatKr(amount: number) {
  return `${amount.toLocaleString("sv-SE")}\u00a0kr`
}

function isoOffset(offset: number) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toISOString().slice(0, 10)
}

/** "idag", "igår", else "tis 1 dec" */
export function shortDay(iso: string) {
  const day = iso.slice(0, 10)
  if (day === isoOffset(0)) return "idag"
  if (day === isoOffset(-1)) return "igår"
  return new Date(iso).toLocaleDateString("sv-SE", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "")
}

/** "1 dec" */
export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("sv-SE", { day: "numeric", month: "short" }).replace(/\.$/, "")
}
