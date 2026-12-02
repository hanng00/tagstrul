import { QueryClient } from "@tanstack/react-query"

/** A query client that never retries or refetches on its own, so the fake API decides. */
export function storyClient({ signedIn = true }: { signedIn?: boolean } = {}) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false, staleTime: 30_000 },
      mutations: { retry: false },
    },
  })
  if (signedIn) client.setQueryData(["auth", "tokens"], {
    idToken: "storybook",
    accessToken: "storybook",
    refreshToken: "storybook",
    expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 365,
  })
  return client
}
