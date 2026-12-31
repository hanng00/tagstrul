import { request } from "@/lib/api-client"

export interface StartClaimResponse {
  claimToken: string
  step: "contact"
  delay: {
    delayId: string
    fromStation: string
    toStation: string
    date: string
    scheduledDeparture: string
    delayMinutes: number
    cancelled: boolean
    estimatedCompensation: number
  }
  contact: {
    firstName: string
    lastName: string
    email: string
    phone: string
  }
}

export async function startClaim(delayId: string): Promise<StartClaimResponse> {
  return request<StartClaimResponse>("/claims/start", {
    method: "POST",
    body: JSON.stringify({ delayId }),
  })
}
