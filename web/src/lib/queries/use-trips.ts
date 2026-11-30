import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { queryKeys } from "./query-keys"

/** Every train on a commute over the last week, with verdicts. Both directions. */
export function useTrips(routeId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.trips(routeId ?? ""),
    queryFn: () => api.getTrips(routeId!),
    enabled: Boolean(routeId),
  })
}
