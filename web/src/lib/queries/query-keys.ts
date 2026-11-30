export const queryKeys = {
  delays: ["delays"] as const,
  claims: ["claims"] as const,
  routes: ["routes"] as const,
  profile: ["profile"] as const,
  movingoCards: ["movingoCards"] as const,
  trips: (routeId: string) => ["trips", routeId] as const,
  routeStats: (routeId: string) => ["routeStats", routeId] as const,
  pairStats: (from: string, to: string) => ["pairStats", from, to] as const,
}
