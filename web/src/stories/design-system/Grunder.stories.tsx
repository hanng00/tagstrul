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

const dayColors = [
  { token: "background", use: "Vitt, överallt" },
  { token: "foreground", use: "Text" },
  { token: "muted-foreground", use: "Grått: inget att göra" },
  { token: "muted", use: "Dagar, fält och tysta knappar" },
  { token: "border", use: "Linjer" },
  { token: "primary", use: "Grönt: dina pengar, huvudknappen" },
  { token: "primary-soft", use: "Pengar som går att hämta eller är på väg" },
  { token: "late", use: "Varmt: förseningen, inget annat" },
]

const Swatches = ({ list }: { list: typeof colors }) => (
    <div className="grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
      {list.map((c) => (
        <div key={c.token} className="overflow-hidden rounded-2xl bg-card">
          <div className="h-20 border-b border-border" style={{ background: `var(--${c.token})` }} />
          <div className="p-3">
            <p className="font-mono text-[13px]">--{c.token}</p>
            <p className="text-[13px] text-muted-foreground">{c.use}</p>
          </div>
        </div>
      ))}
    </div>
)

/** The new look. Same token names, new values, inside data-look="day". */
export const NyaFarger: Story = {
  name: "Färger",
  render: () => (
    <div data-look="day" className="p-5">
      <Swatches list={dayColors} />
    </div>
  ),
}

/** Today's app, until its screens have moved. */
export const Farger: Story = { name: "Färger i dagens app", render: () => <Swatches list={colors} /> }

export const Typografi: Story = {
  name: "Typografi i dagens app",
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

export const Laddar: Story = {
  render: () => (
    <div className="flex items-end gap-10">
      <TrainLoader size="sm" />
      <TrainLoader size="md" />
      <TrainLoader size="lg" />
    </div>
  ),
}
