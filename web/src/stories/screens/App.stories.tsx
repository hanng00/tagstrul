import type { Meta, StoryObj } from "@storybook/react-vite"
import { AppStory, Phone } from "../harness"
import { movingoCard } from "@/storybook/fixtures"

/**
 * The real app, screen by screen, on a fake backend. Every screen is clickable: tap a trip,
 * claim it, add a card. Use "Remount" in the toolbar to start over.
 */
const meta = {
  title: "I appen idag/Skärmar",
  component: AppStory,
  render: (args) => (
    <Phone>
      <AppStory {...args} />
    </Phone>
  ),
  argTypes: {
    screens: { table: { disable: true } },
    data: { control: "object" },
  },
} satisfies Meta<typeof AppStory>

export default meta
type Story = StoryObj<typeof meta>

export const HemResorAttKrava: Story = {
  name: "Hem, resor att kräva",
  args: { path: "/app", data: { scenario: "inbox" } },
}

export const HemAlltKravt: Story = {
  name: "Hem, allt krävt",
  args: { path: "/app", data: { scenario: "allClear" } },
}

export const HemNyAnvandare: Story = {
  name: "Hem, ny användare",
  args: { path: "/app", data: { scenario: "newUser" } },
}

export const KravAlla: Story = {
  name: "Kräv alla",
  args: { path: "/app/claim-all", data: { scenario: "inbox" } },
}

export const KravEnResa: Story = {
  name: "Kräv en resa (dagens app)",
  args: { path: "/app/claim/d1", data: { scenario: "inbox" } },
}

export const Pendlingar: Story = {
  name: "Pendlingar",
  args: { path: "/app/routes", data: { scenario: "inbox" } },
}

export const ResorPaEnPendling: Story = {
  name: "Resor på en pendling",
  args: { path: "/app/routes/r1/trips", data: { scenario: "inbox" } },
}

export const StatistikPaEnPendling: Story = {
  name: "Statistik på en pendling",
  args: { path: "/app/routes/r1/stats", data: { scenario: "inbox" } },
}

export const Profil: Story = {
  name: "Profil",
  args: { path: "/app/profile", data: { scenario: "inbox" } },
}

export const ProfilKortetGarSnartUt: Story = {
  name: "Profil, kortet går snart ut",
  args: { path: "/app/profile", data: { scenario: "inbox", cards: [movingoCard(3)] } },
}

export const ProfilUtanKort: Story = {
  name: "Profil, inget kort",
  args: { path: "/app/profile", data: { scenario: "inbox", cards: [] } },
}
