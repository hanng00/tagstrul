import type { Meta, StoryObj } from "@storybook/react-vite"
import { DayFlow } from "../flows/DayFlows"

/**
 * The full start page: the tool first, then how it works, the story and questions.
 * Its links are followed under Alla sidor.
 */
const meta = {
  title: "Sidor/Startsidan",
  component: DayFlow,
  args: { entry: "google" },
  argTypes: { entry: { table: { disable: true } }, frame: { table: { disable: true } } },
} satisfies Meta<typeof DayFlow>

export default meta
type Story = StoryObj<typeof meta>

export const Telefon: Story = {}
export const Bred: Story = { name: "Hela skärmens bredd", args: { frame: false }, parameters: { layout: "fullscreen" } }
