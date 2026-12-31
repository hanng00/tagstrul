import type { Meta, StoryObj } from "@storybook/react-vite"
import { AppStory } from "../harness"
import { flowRender } from "./flow-story"

/**
 * Pendlingar, where each departure shows its direction (→ in, ← home). We count the train
 * that leaves closest to the watched time; on a trip, "Det här var mitt tåg" says you took
 * another one.
 *
 * Tap a departure to change its time or direction, or stop watching it. "Lägg till avgång"
 * adds one to the same commute.
 */
const meta = {
  title: "Dagens app/Pendlingar",
  component: AppStory,
  render: flowRender(),
  parameters: { navPath: "Pendlingar → avgång (Sheet)" },
  argTypes: { outside: { table: { disable: true } } },
} satisfies Meta<typeof AppStory>

export default meta
type Story = StoryObj<typeof meta>

export const TvaAvgangar: Story = {
  name: "Två avgångar",
  args: { path: "/app/routes", data: { scenario: "inbox" } },
}

export const Resor: Story = {
  name: "Resor på en pendling",
  parameters: {
    navPath: "Pendlingar → Uppsala C – Stockholm C → resa (Sheet)",
    docs: { description: { story: "Tryck på en resa för detaljerna. Var det ett annat tåg du tog: Det här var mitt tåg." } },
  },
  args: { path: "/app/routes/r1", data: { scenario: "inbox" } },
}

export const NyPendling: Story = {
  name: "Ny pendling",
  parameters: { navPath: "Pendlingar → Lägg till pendling (Sheet)" },
  args: { path: "/app/routes", data: { scenario: "inbox" } },
}
