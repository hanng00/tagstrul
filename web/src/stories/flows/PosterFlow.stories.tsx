import type { Meta, StoryObj } from "@storybook/react-vite"
import { DayFlow } from "./DayFlows"

/** Skannar en affisch. Samma skärm som startsidan, men sträckan är redan vald och frågan är vilken dag. */
const meta = {
  title: "Flöden/Affisch",
  component: DayFlow,
  args: { entry: "poster" },
  argTypes: { entry: { table: { disable: true } }, frame: { table: { disable: true } } },
} satisfies Meta<typeof DayFlow>

export default meta

export const HelaVagen: StoryObj<typeof meta> = { name: "Hela vägen" }
