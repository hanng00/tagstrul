import type { Meta, StoryObj } from "@storybook/react-vite"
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
    <div className="max-w-md space-y-8">
      <div>
        <p className="text-display text-primary">104 kr</p>
        <p className="mt-2 text-body text-muted-foreground">display, 64 px: skärmens enda siffra</p>
      </div>
      <div>
        <p className="text-title">Vad kostade ditt kort?</p>
        <p className="mt-2 text-body text-muted-foreground">title, 40 px: skärmens rubrik eller fråga</p>
      </div>
      <div>
        <p className="text-lead">Du får tillbaka en del av priset.</p>
        <p className="mt-2 text-body text-muted-foreground">lead, 20 px: sektioner, knappar, varför vi frågar</p>
      </div>
      <div>
        <p className="text-body">för 2 sena tåg, räknat på ditt kort</p>
        <p className="mt-2 text-body text-muted-foreground">body, 16 px: allt annat</p>
      </div>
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
