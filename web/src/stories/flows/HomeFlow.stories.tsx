import type { Meta, StoryObj } from "@storybook/react-vite"
import { AppStory } from "../harness"
import { movingoCard } from "../fixtures/fixtures"
import { payoutClaims } from "./payout/fixtures"
import { flowRender } from "./flow-story"

/**
 * Hem is a fixed stack: the status line, then Att kräva, Pengar and Dina tåg, in that order
 * every time. Only what's inside a section changes. A due "Har du fått pengarna?" is the first
 * thing inside Pengar, with a count on its header. "Visa mer" opens Pengar and Dina tåg, both
 * in Hem's stack (‹ Hem).
 *
 * Everything is live on the fake backend: claim a trip, answer the question, and Pengar
 * follows.
 */
const meta = {
  title: "Dagens app/Hem",
  component: AppStory,
  render: flowRender(),
  parameters: { navPath: "Hem → Pengar / Dina tåg (Visa mer)" },
  argTypes: { outside: { table: { disable: true } } },
} satisfies Meta<typeof AppStory>

export default meta
type Story = StoryObj<typeof meta>

export const MedSvar: Story = {
  name: "Ett krav väntar på svar",
  parameters: {
    docs: {
      description: {
        story:
          "Tåg att kräva, en fråga under Pengar och en vanlig vecka. Svara Ja och se Fått tillbaka ändras. Växla Mina/Alla avgångar under Dina tåg.",
      },
    },
  },
  args: { path: "/app", data: { scenario: "inbox", claims: payoutClaims } },
}

export const GissatKortpris: Story = {
  name: "Kortets pris är gissat",
  parameters: { docs: { description: { story: "Kortet sparades innan vi frågade om priset. Raden på Hem öppnar kortet under Profil, och försvinner när priset är ifyllt." } } },
  args: { path: "/app", data: { scenario: "inbox", cards: [{ ...movingoCard(12, 3600), priceConfirmed: false }] } },
}

export const AllaKravade: Story = {
  name: "Allt krävt",
  parameters: { docs: { description: { story: "Samma ordning, lugnt läge: statusraden säger sedan när, Att kräva säger vad som händer härnäst, Pengar visar vad som ligger hos tågbolaget." } } },
  args: { path: "/app", data: { scenario: "allClear" } },
}

export const NyAnvandare: Story = {
  name: "Ingen pendling än",
  args: { path: "/app", data: { scenario: "newUser" } },
}

export const DinaTag: Story = {
  name: "Dina tåg",
  parameters: { navPath: "Hem → Dina tåg (Visa mer) → Uppsala C – Stockholm C (Visa mer) → resa (Sheet)" },
  args: { path: "/app/tag", data: { scenario: "inbox" } },
}
