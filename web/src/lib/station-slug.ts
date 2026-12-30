import { MALARTAG_STATIONS } from "@/data/malartag-stations"
import { stationToSlug } from "@/data/popular-routes"

const bySlug = new Map(MALARTAG_STATIONS.map((name) => [stationToSlug(name), name]))

/** "sodertalje-syd" → "Södertälje Syd". An unknown slug comes back as readable words. */
export function slugToStation(slug: string): string {
  return (
    bySlug.get(slug) ??
    slug
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ")
  )
}
