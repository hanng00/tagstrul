import type { Meta, StoryObj } from "@storybook/react-vite"
import { AppStory } from "../harness"
import { payoutClaims } from "./payout/fixtures"
import { PushToClaims } from "./payout/PushToClaims"
import { flowRender } from "./flow-story"

/**
 * Har du fått pengarna? About four weeks after a claim, a push asks if the money came. It
 * opens Hem at the Pengar section, highlighted, where the question is the first thing. One tap
 * answers: "Ja, 170 kr", or "Annat belopp" / "Nej" (then "inte än, fråga igen om en vecka" or
 * "de sa nej"). Fått tillbaka updates right there. Pengar › Visa mer has every question and
 * the history.
 *
 * "Fråga igen om en vecka" is stored only in the fake backend.
 */
const meta = {
  title: "Flöden/Har du fått pengarna?",
  component: AppStory,
  render: flowRender({ "/lock": <PushToClaims /> }),
  parameters: { navPath: "Push → Hem, Pengar (markerad)" },
  argTypes: { screens: { table: { disable: true } }, protoNav: { table: { disable: true } } },
} satisfies Meta<typeof AppStory>

export default meta
type Story = StoryObj<typeof meta>

export const FranPush: Story = {
  name: "Från en push",
  parameters: {
    docs: {
      description: {
        story: "Tryck på notisen. Hem öppnas vid Pengar, markerad. Svara Ja: Fått tillbaka går upp med 170 kr direkt, och ett tips-förslag dyker upp.",
      },
    },
  },
  args: { path: "/lock", data: { scenario: "inbox", claims: payoutClaims } },
}

export const PengarSkarm: Story = {
  name: "Pengar (Visa mer)",
  parameters: { navPath: "Hem → Pengar › Visa mer → Pengar" },
  args: { path: "/app/pengar", data: { scenario: "inbox", claims: payoutClaims } },
}

export const FranHem: Story = {
  name: "Utan push, på Hem",
  parameters: { navPath: "Hem, Pengar" },
  args: { path: "/app", data: { scenario: "inbox", claims: payoutClaims } },
}
