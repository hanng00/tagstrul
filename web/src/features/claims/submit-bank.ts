import { request } from "@/lib/api-client"

export interface SubmitBankRequest {
  claimToken: string
  personalNumber: string
  swishPhone: string
}

export interface SubmitBankResponse {
  claimToken: string
  barId: string
  step: "confirm"
}

export async function submitBank(data: SubmitBankRequest): Promise<SubmitBankResponse> {
  return request<SubmitBankResponse>("/claims/bank", {
    method: "POST",
    body: JSON.stringify(data),
  })
}
