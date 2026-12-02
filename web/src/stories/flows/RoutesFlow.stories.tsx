import type { Meta, StoryObj } from "@storybook/react-vite"
import { AppStory } from "../harness"
import { flowRender } from "./flow-story"

/**
 * Pendlingar, where each departure shows its direction (→ in, ← home) and which trains count
 * as yours: ±30 min by default, so a morning you take the 07:10 still pays.
 *
 * Tap a departure to change its time or window, pause it for a holiday, or stop watching it.
 * "Lägg till avgång" adds one to the same commute.
 *
 * Window and pause exist only in Storybook's fake backend. The real API has no fields for
 * them yet, so they'd need backend work before this can ship.
 */
const meta = {
  title: "Flöden/Pendlingar",
  component: AppStory,
  render: flowRender(),
  parameters: { navPath: "Pendlingar → avgång (Sheet)" },
  argTypes: { screens: { table: { disable: true } }, protoNav: { table: { disable: true } } },
} satisfies Meta<typeof AppStory>

export default meta
type Story = StoryObj<typeof meta>

export const TvaAvgangar: Story = {
  name: "Två avgångar",
  args: { path: "/app/routes", data: { scenario: "inbox" } },
}

export const EnPausad: Story = {
  name: "En pausad, en med smalt fönster",
  args: {
    path: "/app/routes",
    data: {
      scenario: "inbox",
      routes: [
        { routeId: "r1", fromStation: "Uppsala C", toStation: "Stockholm C", departureTime: "07:40", window: 15 },
        { routeId: "r2", fromStation: "Stockholm C", toStation: "Uppsala C", departureTime: "17:40", paused: true },
        { routeId: "r3", fromStation: "Stockholm C", toStation: "Uppsala C", departureTime: "16:10", window: 0 },
      ],
    },
  },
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
