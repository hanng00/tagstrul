import type { Meta, StoryObj } from "@storybook/react-vite"
import { AppStory } from "../harness"
import { isoDay } from "../mocks/db"
import { flowRender } from "./flow-story"
import type { MovingoCard } from "@/types"

/**
 * Kräv ersättning on one screen. Everything is filled in: the trip, the delay, the amount,
 * the Movingo card that covered the day, Swish, name and e-mail. Each row has "Ändra" for
 * the odd case; the card's opens the card picker. A returning user taps Kräv on Hem, then
 * Skicka. On first use the card number is the only thing to type, and it's saved.
 */
const meta = {
  title: "Flöden/Kräv ersättning",
  component: AppStory,
  render: flowRender(),
  parameters: { navPath: "Hem → Kräv ersättning" },
  argTypes: { screens: { table: { disable: true } }, protoNav: { table: { disable: true } } },
} satisfies Meta<typeof AppStory>

export default meta
type Story = StoryObj<typeof meta>

function card(cardId: string, movingoId: string, from: number, to: number, cardType: MovingoCard["cardType"] = "movingo-30"): MovingoCard {
  return { cardId, movingoId, cardType, price: 2650, purchaseDate: isoDay(from), expiryDate: isoDay(to) }
}

const current = card("m-now", "BWTF8E962", -10, 20)
const previous = card("m-old", "KQ7P2M410", -40, -11)
const fiveThirty = card("m-530", "ZX93LK201", -5, 25, "movingo-5-30")

export const FranHem: Story = {
  name: "Från Hem, två tryck",
  parameters: {
    navPath: "Hem → Kräv ersättning → Skickat",
    docs: { description: { story: "Tryck Kräv på Hem och sedan Skicka. Allt är redan ifyllt, kortet som gällde dagen är valt." } },
  },
  args: { path: "/app", data: { scenario: "inbox", cards: [current, previous] } },
}

export const EnResa: Story = {
  name: "En resa",
  parameters: { navPath: "Hem → en resa → Kräv ersättning" },
  args: { path: "/app/claim/d1", data: { scenario: "inbox", cards: [current, previous] } },
}

export const TvaGiltigaKort: Story = {
  name: "Två kort som båda gällde",
  parameters: {
    docs: { description: { story: "Båda korten täcker dagen, så inget är förvalt. Tryck på Movingo-kort för att öppna kortväljaren." } },
  },
  args: { path: "/app/claim/d1", data: { scenario: "inbox", cards: [current, fiveThirty] } },
}

export const ForstaGangen: Story = {
  name: "Första gången, inget kort sparat",
  parameters: {
    docs: {
      description: {
        story:
          "Kortnumret är det enda att skriva. Prova BWTF8E962. Kortet sparas på profilen. (I prototypen blir det ett 30-dagarskort från resdagen; på riktigt behöver vi korttyp och datum också.)",
      },
    },
  },
  args: { path: "/app/claim/d1", data: { scenario: "inbox", cards: [] } },
}

export const KortetHadeGattUt: Story = {
  name: "Det sparade kortet hade gått ut",
  args: { path: "/app/claim/d1", data: { scenario: "inbox", cards: [previous] } },
}
