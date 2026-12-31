import { request } from "@/lib/api-client"

export interface SubmitContactRequest {
  claimToken: string
  firstName: string
  lastName: string
  email: string
  phone: string
}

export interface SubmitContactResponse {
  claimToken: string
  step: "bank"
  bank: {
    personalNumber: string
    swishPhone: string
  }
}

export async function submitContact(data: SubmitContactRequest): Promise<SubmitContactResponse> {
  return request<SubmitContactResponse>("/claims/contact", {
    method: "POST",
    body: JSON.stringify(data),
  })
}
