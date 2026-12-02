import type { Meta, StoryObj } from "@storybook/react-vite"
import { Button } from "@/components/ui/button"
import { TrainLoader } from "@/components/ui/train-loader"

/** The basics every screen is built from: colour tokens, type scale and buttons. */
const meta = {
  title: "Designsystem/Grunder",
  parameters: { layout: "padded" },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const colors = [
  { token: "background", use: "Sidans bakgrund" },
  { token: "card", use: "Kort och listor" },
  { token: "foreground", use: "Text" },
  { token: "muted-foreground", use: "Sekundär text" },
  { token: "border", use: "Linjer" },
  { token: "primary", use: "Huvudknapp, pengar" },
  { token: "primary-soft", use: "Bock, ikoner, valt" },
  { token: "destructive", use: "Sen, inställd, fel" },
]

export const Farger: Story = {
  name: "Färger",
  render: () => (
    <div className="grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
      {colors.map((c) => (
        <div key={c.token} className="overflow-hidden rounded-2xl bg-card">
          <div className="h-20 border-b border-border" style={{ background: `var(--${c.token})` }} />
          <div className="p-3">
            <p className="font-mono text-[13px]">--{c.token}</p>
            <p className="text-[13px] text-muted-foreground">{c.use}</p>
          </div>
        </div>
      ))}
    </div>
  ),
}

export const Typografi: Story = {
  render: () => (
    <div className="max-w-md space-y-4">
      <p className="text-[40px] leading-[1.05] font-extrabold tracking-tight">Allt krävt.</p>
      <p className="text-[34px] leading-[1.1] font-extrabold tracking-tight">3 resor att kräva</p>
      <p className="text-xl font-extrabold tracking-tight">Kräv ersättning</p>
      <p className="text-xl font-bold tracking-tight">Bekräfta reseuppgifter</p>
      <p className="text-[17px] text-muted-foreground">Sammanlagt 297 kr att hämta</p>
      <p className="text-[15px]">Brödtext och listor, 15 px.</p>
      <p className="text-[13px] text-muted-foreground">Hjälptext och detaljer, 13 px.</p>
    </div>
  ),
}

export const Knappar: Story = {
  render: () => (
    <div className="flex max-w-sm flex-col gap-3">
      <Button className="h-14 w-full rounded-2xl bg-primary text-[17px] font-bold text-primary-foreground hover:bg-primary/90">
        Huvudknapp, en per skärm
      </Button>
      <Button variant="outline" className="h-12 w-full rounded-lg">
        Tillbaka
      </Button>
      <button className="flex h-12 items-center justify-center rounded-2xl border border-border bg-card text-[15px] font-semibold">
        Lägg till nytt kort
      </button>
      <button className="flex h-11 items-center justify-center rounded-xl text-[15px] font-medium text-muted-foreground hover:bg-muted">
        Dölj resan, jag vill inte kräva den
      </button>
      <Button className="h-12 w-full rounded-lg bg-foreground text-[15px] font-semibold text-background hover:bg-foreground/90">
        Före inloggning: landning och login
      </Button>
    </div>
  ),
}

export const Laddar: Story = {
  render: () => (
    <div className="flex items-end gap-10">
      <TrainLoader size="sm" />
      <TrainLoader size="md" />
      <TrainLoader size="lg" />
    </div>
  ),
}
