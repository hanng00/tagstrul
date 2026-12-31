import type { Meta, StoryObj } from "@storybook/react-vite"
import { DayFlow } from "./DayFlows"

/** Kommer tillbaka via en notis, eller öppnar appen. Ett tryck räcker. Härifrån nås pengar, profil, pendling, kort och tips. */
const meta = {
  title: "Flöden/Tillbaka",
  component: DayFlow,
  args: { entry: "return" },
  argTypes: { entry: { table: { disable: true } }, frame: { table: { disable: true } }, gifts: { table: { disable: true } } },
} satisfies Meta<typeof DayFlow>

export default meta

export const HelaVagen: StoryObj<typeof meta> = { name: "Hela vägen" }
/** Frågan om en gåva när pengarna har kommit. Avstängd på sidan tills fler använder den. */
export const MedGavor: StoryObj<typeof meta> = { name: "Med gåvor", args: { gifts: true } }
