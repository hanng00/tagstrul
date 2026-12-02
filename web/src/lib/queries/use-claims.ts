import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { queryKeys } from "./query-keys"

export function useClaims() {
  return useQuery({
    queryKey: queryKeys.claims,
    queryFn: api.getClaims,
  })
}

