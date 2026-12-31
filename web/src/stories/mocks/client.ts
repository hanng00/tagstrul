import { QueryClient } from "@tanstack/react-query"

/** A query client that never retries or refetches on its own, so the fake API decides. */
export const storyClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false, staleTime: 30_000 },
      mutations: { retry: false },
    },
  })
