import type { Delay, Route, Claim, Profile, MovingoCard, TripLog, RouteStats, PairStats, TrainWeek } from "@/types"
import { request, publicRequest } from "@/lib/api-client"

export { ApiError } from "@/lib/api-client"

export const api = {
  async submitFeedback(data: {
    message: string
    email?: string
    source?: string
  }): Promise<{ success: boolean; feedbackId: string }> {
    return publicRequest("/public/feedback", {
      method: "POST",
      body: JSON.stringify(data),
    })
  },

  async getDelays(): Promise<Delay[]> {
    return request<Delay[]>("/delays")
  },

  async getTrips(routeId: string): Promise<TripLog> {
    return request<TripLog>(`/routes/${encodeURIComponent(routeId)}/trips`)
  },

  /** No login: shown while adding a route. */
  async getPairStats(from: string, to: string): Promise<PairStats> {
    return publicRequest<PairStats>(`/public/route-stats?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)
  },

  /** Every train both ways per day, at most a week at a time. No login. */
  async getTrains(from: string, to: string, start: string, end: string): Promise<TrainWeek> {
    return publicRequest<TrainWeek>(`/public/trains?${new URLSearchParams({ from, to, start, end })}`)
  },

  /** "I was on this train": makes it a delay they can claim, on any route. */
  async addRide(ride: { from: string; to: string; date: string; train: string; departure: string; lateMinutes?: number }): Promise<{ delayId: string; estimatedCompensation: number }> {
    return request("/rides", { method: "POST", body: JSON.stringify(ride) })
  },

  async dismissDelay(delayId: string): Promise<void> {
    await request(`/delays/${encodeURIComponent(delayId)}/dismiss`, { method: "POST" })
  },

  /** A claim they sent in themselves, so we can follow the money. */
  async addClaim(claim: Omit<Claim, "claimId" | "status" | "submittedAt">): Promise<Claim> {
    return request<Claim>("/claims", { method: "POST", body: JSON.stringify(claim) })
  },

  async updateRouteHours(routeId: string, hours: [number, number]): Promise<Route> {
    return request<Route>(`/routes/${routeId}`, { method: "PUT", body: JSON.stringify({ hours }) })
  },

  async updateMovingoCard(cardId: string, patch: Partial<Omit<MovingoCard, "cardId" | "cardType">>): Promise<void> {
    await request(`/movingo-cards/${cardId}`, { method: "PUT", body: JSON.stringify(patch) })
  },

  async getRouteStats(routeId: string): Promise<RouteStats> {
    return request<RouteStats>(`/routes/${encodeURIComponent(routeId)}/stats`)
  },

  /** "Jag åkte med detta": makes the train the user's own for that day and direction. */
  async pickTrip(routeId: string, tripId: string): Promise<TripLog> {
    return request<TripLog>(`/routes/${encodeURIComponent(routeId)}/trips/${encodeURIComponent(tripId)}/pick`, {
      method: "POST",
    })
  },

  async unpickTrip(routeId: string, tripId: string): Promise<TripLog> {
    return request<TripLog>(`/routes/${encodeURIComponent(routeId)}/trips/${encodeURIComponent(tripId)}/pick`, {
      method: "DELETE",
    })
  },

  async getRoutes(): Promise<Route[]> {
    return request<Route[]>("/routes")
  },

  async addRoute(route: Omit<Route, "routeId">): Promise<Route> {
    return request<Route>("/routes", {
      method: "POST",
      body: JSON.stringify(route),
    })
  },

  async deleteRoute(routeId: string): Promise<void> {
    await request(`/routes/${routeId}`, { method: "DELETE" })
  },

  async getClaims(): Promise<Claim[]> {
    return request<Claim[]>("/claims")
  },


  async getProfile(): Promise<Profile | null> {
    try {
      return await request<Profile>("/profile")
    } catch {
      return null
    }
  },

  async updateProfile(data: Partial<Profile>): Promise<Profile> {
    return request<Profile>("/profile", {
      method: "PUT",
      body: JSON.stringify(data),
    })
  },

  async getMovingoCards(): Promise<MovingoCard[]> {
    return request<MovingoCard[]>("/movingo-cards")
  },

  async addMovingoCard(
    card: Omit<MovingoCard, "cardId">,
  ): Promise<MovingoCard> {
    return request<MovingoCard>("/movingo-cards", {
      method: "POST",
      body: JSON.stringify(card),
    })
  },

  async updateMovingoCardPrice(cardId: string, price: number): Promise<void> {
    await request(`/movingo-cards/${cardId}`, {
      method: "PUT",
      body: JSON.stringify({ price }),
    })
  },

  async deleteMovingoCard(cardId: string): Promise<void> {
    await request(`/movingo-cards/${cardId}`, { method: "DELETE" })
  },

  async updateClaimStatus(
    claimId: string,
    status: "approved" | "rejected",
    actualCompensation?: number,
  ): Promise<void> {
    await request(`/claims/${claimId}/status`, {
      method: "PUT",
      body: JSON.stringify({ claimId, status, actualCompensation }),
    })
  },



  async getVapidKey(): Promise<{ publicKey: string }> {
    return request<{ publicKey: string }>("/push/vapid-key")
  },

  async subscribePush(subscription: PushSubscriptionJSON): Promise<void> {
    await request("/push/subscribe", {
      method: "POST",
      body: JSON.stringify(subscription),
    })
  },

  async unsubscribePush(endpoint: string): Promise<void> {
    await request("/push/unsubscribe", {
      method: "POST",
      body: JSON.stringify({ endpoint }),
    })
  },
}
