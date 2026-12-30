import type { Meta, StoryObj } from "@storybook/react-vite"
import { DayFlow } from "./DayFlows"

/** Får en länk från någon på samma tåg. Tåget i tipset ligger först. */
const meta = {
  title: "Flöden/Tips",
  component: DayFlow,
  args: { entry: "tip" },
  argTypes: { entry: { table: { disable: true } }, frame: { table: { disable: true } } },
} satisfies Meta<typeof DayFlow>

export default meta

export const HelaVagen: StoryObj<typeof meta> = { name: "Hela vägen" }
