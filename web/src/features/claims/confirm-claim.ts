import { request } from "@/lib/api-client"

export interface ConfirmClaimRequest {
  claimToken: string
  barId: string
  delayId: string
}

export interface ConfirmClaimResponse {
  claimId: string
  confirmationId: string
  status: "submitted"
  submittedAt: string
}

export async function confirmClaim(data: ConfirmClaimRequest): Promise<ConfirmClaimResponse> {
  return request<ConfirmClaimResponse>("/claims/confirm", {
    method: "POST",
    body: JSON.stringify(data),
  })
}
