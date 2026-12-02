/** "Idag", "Igår", else "tis 1 dec" */
export function shortDay(iso: string) {
  const day = (offset: number) => {
    const d = new Date()
    d.setDate(d.getDate() + offset)
    return d.toISOString().slice(0, 10)
  }
  if (iso === day(0)) return "idag"
  if (iso === day(-1)) return "igår"
  return new Date(iso).toLocaleDateString("sv-SE", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "")
}
