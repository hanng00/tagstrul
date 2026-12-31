import type { Meta, StoryObj } from "@storybook/react-vite"
import { DayFlow } from "./DayFlows"

/** Hittar sidan på Google. Startsidan är verktyget: välj dag, tryck på tåget, hämta pengarna. Sedan mejl, vem som ska ha pengarna och sist Movingo-kortet. */
const meta = {
  title: "Flöden/Google",
  component: DayFlow,
  args: { entry: "google" },
  argTypes: { entry: { table: { disable: true } }, frame: { table: { disable: true } } },
} satisfies Meta<typeof DayFlow>

export default meta

export const HelaVagen: StoryObj<typeof meta> = { name: "Hela vägen" }
