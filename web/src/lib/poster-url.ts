import { stationToSlug } from "@/data/popular-routes"

export interface Poster {
  /** The route page the poster opens. */
  from: string
  to: string
  /** Print round, as the month it's put up: "2027-01". */
  round: string
  /** Which design: "a", "b" ... */
  version: string
  /** The station where it hangs. */
  station: string
}

/** The address in a poster's QR code. The tags are explained in docs/poster-tracking.md. */
export function posterUrl({ from, to, round, version, station }: Poster) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(round)) throw new Error(`Print round should be a month like 2027-01, got "${round}"`)
  const tags = new URLSearchParams({
    utm_source: "affisch",
    utm_medium: "qr",
    utm_campaign: round,
    utm_content: version,
    utm_term: stationToSlug(station),
  })
  return `https://tagstrul.se/stracka/${stationToSlug(from)}-till-${stationToSlug(to)}/?${tags}`
}
