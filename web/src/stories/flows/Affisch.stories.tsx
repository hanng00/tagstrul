import type { Meta, StoryObj } from "@storybook/react-vite"
import { Poster } from "@/features/poster/Poster"
import { posterUrl } from "@/lib/poster-url"
import type { DepartureStat, PairStats } from "@/types"

/** Uppsala C – Stockholm C as the backend answered on 30 December 2026, one departure per case. */
const stats: PairStats = {
  stations: ["Uppsala C", "Stockholm C"],
  since: "2026-11-30",
  until: "2026-12-29",
  days: 30,
  total: { runs: 3579, onTime: 2895, minor: 409, late: 119, cancelled: 156, unknown: 0, medianLateMinutes: 30 },
  enoughData: true,
  departures: { out: [], back: [] },
  monthlyKr: 230,
  reference: { cardLabel: "Movingo 30 dagar", cardPrice: 2560, tripsPerMonth: 42 },
  source: "trafikverket",
}
const oftenLate: DepartureStat = { time: "17:11", runs: 20, paying: 4, operator: "malartag" }
const usual: DepartureStat = { time: "07:29", runs: 20, paying: 1, operator: "malartag" }
const url = (version: string, station: string, to: string) => posterUrl({ from: station, to, round: "2027-01", version, station })

const meta: Meta<typeof Poster> = { title: "Flöden/Affisch", component: Poster, parameters: { layout: "fullscreen" } }
export default meta
type Story = StoryObj<typeof Poster>

export const TagetOftaSent: Story = {
  name: "Tåget, ofta sent",
  args: { version: "a", toward: "Uppsala C", url: url("a", "Stockholm C", "Uppsala C"), stats, departure: oftenLate, cardPrice: 2610 },
}
export const TagetVanligTid: Story = {
  name: "Tåget, inget sticker ut",
  args: { version: "a", toward: "Stockholm C", url: url("a", "Uppsala C", "Stockholm C"), stats, departure: usual, cardPrice: 2610 },
}
export const Pengarna: Story = {
  args: { version: "b", toward: "Uppsala C", url: url("b", "Stockholm C", "Uppsala C"), stats, cardPrice: 2610 },
}
export const PengarnaUtanPris: Story = {
  name: "Pengarna, okänt kortpris",
  args: { version: "b", toward: "Södertälje Syd", url: url("b", "Stockholm C", "Södertälje Syd"), cardPrice: undefined },
}
