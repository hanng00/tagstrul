import type { Meta, StoryObj } from "@storybook/react-vite"
import { Biljetten } from "./Biljetten"

const meta = {
  title: "Biljetten",
  component: Biljetten,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Biljetten>

export default meta
type Story = StoryObj<typeof meta>

export const Startsidan: Story = { name: "Hela flödet, från startsidan" }
export const IngetDirekttag: Story = { name: "Startsidan, inget direkttåg", args: { from: "Uppsala C", to: "Enköping" } }
export const ValjTag: Story = { name: "Steg 1, vilka åkte du med?", args: { step: 0, answered: 2 } }
export const Kortpris: Story = { name: "Steg 2, kortpris", args: { step: 1, answered: 2, price: "2490" } }
