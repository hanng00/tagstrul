/**
 * Saves what the start page's commutes have paid, so the page shows it at once instead of
 * waiting several seconds for /public/route-stats. Run now and then, and commit the result:
 *
 *   bun scripts/snapshot-commutes.ts
 */
import { writeFileSync } from "node:fs"
import { COMMUTES } from "../src/data/commutes"

const api = process.env.VITE_API_URL ?? "https://wah0yolnul.execute-api.eu-north-1.amazonaws.com/Prod"

const stats = []
for (const c of COMMUTES) {
  const url = `${api}/public/route-stats?from=${encodeURIComponent(c.from)}&to=${encodeURIComponent(c.to)}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${c.from} → ${c.to}: ${res.status}`)
  // The start page doesn't list departures; leave them out to keep the bundle small.
  const s = await res.json()
  stats.push({ ...s, departures: { out: [], back: [] } })
  console.log(`${c.from} → ${c.to}: ${s.monthlyKr} kr/mån, ${s.total.runs} tåg`)
}
writeFileSync(new URL("../src/data/commute-snapshot.json", import.meta.url), JSON.stringify(stats, null, 2) + "\n")
