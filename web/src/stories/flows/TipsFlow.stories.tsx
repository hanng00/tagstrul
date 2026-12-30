import type { Meta, StoryObj } from "@storybook/react-vite"
import { AppStory } from "../harness"
import { flowRender } from "./flow-story"

/**
 * Tipsa en kollega. Its home is under Profil. It's also offered at the two high points: on Skickat ("Satt någon mer på
 * tåget?") and after "Ja, pengarna kom" on Hem. From Hem it opens in Hem's stack (‹ Hem).
 *
 * Tågstrul is free, so the reason to tip is that the colleague gets the same money. "Skicka
 * tipset" opens the phone's share sheet with the train and a link to the line's page. Tips
 * aren't tracked yet; Bjud in shows how following them could work.
 *
 * The two-phone version, with the colleague's side, is under Bjud in.
 */
const meta = {
  title: "Dagens app/Tipsa en kollega",
  component: AppStory,
  render: flowRender(),
  argTypes: { outside: { table: { disable: true } } },
} satisfies Meta<typeof AppStory>

export default meta
type Story = StoryObj<typeof meta>

export const FranProfil: Story = {
  name: "Från Profil",
  parameters: { navPath: "Profil → Tipsa en kollega" },
  args: { path: "/app/profile", data: { scenario: "inbox" } },
}

export const Skarm: Story = {
  name: "Tipsa en kollega",
  parameters: { navPath: "Profil → Tipsa en kollega" },
  args: { path: "/app/profile/tipsa", data: { scenario: "inbox" } },
}

export const EfterSkickat: Story = {
  name: "Efter Skickat",
  parameters: {
    navPath: "Hem → Kräv ersättning → Skickat → Tipsa en kollega",
    docs: { description: { story: "Tryck Kräv och Skicka. På Skickat: Satt någon mer på tåget?" } },
  },
  args: { path: "/app/claim/d1", data: { scenario: "inbox" } },
}
