import type { Meta, StoryObj } from "@storybook/react-vite"
import { Biljetten } from "./Biljetten"

const meta = {
  title: "Biljetten",
  component: Biljetten,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Biljetten>

export default meta
type Story = StoryObj<typeof meta>

export const Startsidan: Story = {}
export const AnnanStracka: Story = { name: "Startsidan, annan sträcka", args: { route: 2 } }
export const Fraga: Story = { name: "Fråga, innan svar", args: { path: "/krav" } }
export const FragaSvar: Story = { name: "Fråga, med svar", args: { path: "/krav", price: "2490" } }
