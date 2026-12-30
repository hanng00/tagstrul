import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import type { Trip } from "@/types"
import { queryKeys } from "./query-keys"
import { stations } from "@/lib/stations"

/** Every train on a commute over the last week, with verdicts. Both directions. */
export function useTrips(routeId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.trips(routeId ?? ""),
    queryFn: () => api.getTrips(routeId!),
    enabled: Boolean(routeId),
  })
}

/**
 * "Jag åkte med detta", and its undo. The inbox follows the pick on the server, so both the
 * trip log and the delays are refetched.
 */
export function usePickTrip() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ trip, undo }: { trip: Trip; undo?: boolean }) =>
      undo ? api.unpickTrip(trip.routeId, trip.tripId) : api.pickTrip(trip.routeId, trip.tripId),
    onSuccess: (_data, { trip }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.trips(trip.routeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.delays }),
      ]),
  })
}

/** How the commute has been running: bands, late share by hour, the user's own departures. */
export function useRouteStats(routeId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.routeStats(routeId ?? ""),
    queryFn: () => api.getRouteStats(routeId!),
    enabled: Boolean(routeId),
    staleTime: 30 * 60 * 1000,
  })
}

function pairStatsOptions(from: string, to: string) {
  const known = (name: string) => stations.some((s) => s.name === name)
  return {
    queryKey: queryKeys.pairStats(from, to),
    queryFn: () => api.getPairStats(from, to),
    enabled: known(from) && known(to) && from !== to,
    staleTime: 60 * 60 * 1000,
    retry: false,
  }
}

/** Stats for a station pair, before anyone tracks it. Only asks once both are real stations. */
export function usePairStats(from: string, to: string, { retry = 0 }: { retry?: number } = {}) {
  return useQuery({ ...pairStatsOptions(from, to), retry })
}

/** Fetches several pairs up front, so each is there when its turn comes to show. */
export function usePreloadPairStats(pairs: { from: string; to: string }[]) {
  useQueries({ queries: pairs.map((p) => pairStatsOptions(p.from, p.to)) })
}
