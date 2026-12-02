import { useState, type ReactNode } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { MemoryRouter } from "react-router"
import { QueryClientProvider } from "@tanstack/react-query"
import { ClaimRow } from "@/pages/home/ClaimRow"
import { WalletCard } from "@/pages/home/WalletCard"
import { TripRow } from "@/pages/ClaimAllPage"
import { AddMovingoCardForm, MovingoCardView } from "@/pages/ProfilePage"
import { claims, delays, movingoCard } from "@/storybook/fixtures"
import { storyClient } from "../mocks/client"

/** The building blocks the live app uses today. The flows are built from Designsystem / Komponenter instead. */
const meta = {
  title: "I appen idag/Komponenter",
  parameters: { layout: "padded" },
  decorators: [
    (Story) => {
      const [client] = useState(() => storyClient())
      return (
        <QueryClientProvider client={client}>
          <MemoryRouter>
            <div className="w-[360px]">
              <Story />
            </div>
          </MemoryRouter>
        </QueryClientProvider>
      )
    },
  ],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const pending = claims.filter((c) => c.status === "submitted")

function Label({ children }: { children: ReactNode }) {
  return <p className="mb-2 text-[13px] text-muted-foreground">{children}</p>
}

export const ResorIInkorgen: Story = {
  name: "ClaimRow, resor i inkorgen",
  render: () => (
    <div className="divide-y divide-border overflow-hidden rounded-2xl bg-card">
      <ClaimRow delay={delays.late42Urgent} />
      <ClaimRow delay={delays.cancelled} />
      <ClaimRow delay={delays.late24} />
    </div>
  ),
}

export const SkickaKrav: Story = {
  name: "TripRow, Kräv alla",
  render: () => (
    <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-card">
      <TripRow delay={delays.late42Urgent} status={{ ok: true, result: { claimId: "x", confirmationId: "x", status: "submitted", submittedAt: "" } }} />
      <TripRow delay={delays.cancelled} status="sending" />
      <TripRow delay={delays.late24} status="waiting" />
      <TripRow delay={delays.late24} status={{ ok: false, reason: "missing-details", message: "Swish-nummer saknas" }} />
    </ul>
  ),
}

export const Pengar: Story = {
  name: "WalletCard",
  render: () => (
    <div className="space-y-6">
      <div>
        <Label>Början</Label>
        <WalletCard totalReceived={85} totalPending={170} pendingClaims={pending} activeCard={movingoCard(20)} onClaimResolved={() => {}} />
      </div>
      <div>
        <Label>Kortet har betalat sig</Label>
        <WalletCard totalReceived={2890} totalPending={0} pendingClaims={[]} activeCard={movingoCard(20)} onClaimResolved={() => {}} />
      </div>
    </div>
  ),
}

export const MovingoKort: Story = {
  name: "MovingoCardView",
  render: () => (
    <div className="space-y-6">
      <div>
        <Label>Giltigt</Label>
        <MovingoCardView card={movingoCard(20)} onDelete={() => {}} />
      </div>
      <div>
        <Label>Går snart ut</Label>
        <MovingoCardView card={movingoCard(3)} onDelete={() => {}} />
      </div>
    </div>
  ),
}

export const NyttKort: Story = {
  name: "AddMovingoCardForm",
  render: () => <AddMovingoCardForm onAdd={() => {}} onCancel={() => {}} />,
}
