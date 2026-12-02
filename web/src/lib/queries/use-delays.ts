import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { queryKeys } from "./query-keys"

export function useDelays() {
  return useQuery({
    queryKey: queryKeys.delays,
    queryFn: api.getDelays,
  })
}

