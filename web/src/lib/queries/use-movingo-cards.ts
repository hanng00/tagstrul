import { useQuery, useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import type { MovingoCard } from "@/types"
import { queryKeys } from "./query-keys"

export function useMovingoCards() {
  return useQuery({
    queryKey: queryKeys.movingoCards,
    queryFn: api.getMovingoCards,
  })
}

/** Every amount we estimate comes from a card, so they are all read again when one changes. */
function refreshAmounts(queryClient: QueryClient) {
  for (const key of ["delays", "claims", "trips", "routeStats"]) void queryClient.invalidateQueries({ queryKey: [key] })
}

export function useAddMovingoCard() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (card: Omit<MovingoCard, "cardId">) => api.addMovingoCard(card),
    onSuccess: (newCard) => {
      queryClient.setQueryData<MovingoCard[]>(queryKeys.movingoCards, (old) =>
        old ? [...old, newCard] : [newCard],
      )
      refreshAmounts(queryClient)
    },
  })
}

export function useUpdateMovingoCardPrice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ cardId, price }: { cardId: string; price: number }) => api.updateMovingoCardPrice(cardId, price),
    onSuccess: (_, { cardId, price }) => {
      queryClient.setQueryData<MovingoCard[]>(queryKeys.movingoCards, (old) =>
        old?.map((c) => (c.cardId === cardId ? { ...c, price, priceConfirmed: true } : c)),
      )
      refreshAmounts(queryClient)
    },
  })
}

export function useDeleteMovingoCard() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (cardId: string) => api.deleteMovingoCard(cardId),
    onSuccess: (_, cardId) => {
      queryClient.setQueryData<MovingoCard[]>(queryKeys.movingoCards, (old) =>
        old?.filter((c) => c.cardId !== cardId),
      )
      refreshAmounts(queryClient)
    },
  })
}
