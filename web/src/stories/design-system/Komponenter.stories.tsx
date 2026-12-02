import { useState, type ReactNode } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { MemoryRouter } from "react-router"
import { QueryClientProvider } from "@tanstack/react-query"
import { Check, Heart, Pause, Plus, RefreshCw, Send, Users } from "lucide-react"
import {
  AmountDisplay,
  BackHeader,
  AddCardForm,
  AppIcon,
  ChoiceButton,
  CountDot,
  DelayBadge,
  DetailRow,
  DirectionIcon,
  EmptyState,
  ExpandRow,
  FieldRow,
  Hero,
  IconButton,
  InlineEditRow,
  Leading,
  LineMap,
  ListCard,
  ListGroup,
  ListRow,
  Loading,
  LockScreen,
  MessagePreview,
  MessageThread,
  MessagesIcon,
  Meter,
  MovingoCardPicker,
  Note,
  Notification,
  Panel,
  PickerRow,
  PublicFooter,
  RouteRoller,
  RouteWorth,
  PublicHeader,
  PrimaryButton,
  QuestionCard,
  QuietButton,
  SecondaryButton,
  Section,
  SectionHeader,
  SegmentedControl,
  Sheet,
  SheetField,
  ShareSheet,
  StatGrid,
  StationInput,
  StatusBadge,
  Steps,
  StickyAction,
  TabHeader,
  TextInput,
  ToggleRow,
  TrainCard,
  TrainRow,
} from "@/ds"
import { storyClient } from "../mocks/client"
import { isoDay } from "../mocks/db"
import { PhoneContainerCtx } from "@/ds/phone-context"
import { pairStats } from "../fixtures/statsFixtures"

/**
 * The design system the app is built from (src/ds). Screens use only these, so a
 * change here shows up everywhere. Colours, radius and type come from the app's tokens.
 *
 * - **Hem is a fixed stack of Sections.** Each one is `SectionHeader` (title, CountDot, "Visa
 *   mer ›") over its most important content. "Visa mer" opens a screen with the same name.
 * - **Lists are ListCards of ListRows.** A row is leading, title (+ badge), subtitle, trailing
 *   and a chevron when it goes somewhere.
 * - **One PrimaryButton per screen**, in a StickyAction when it's the screen's goal.
 * - **Sub-screens use BackHeader** ("‹ Hem" above the title); tab roots use TabHeader.
 * - **Sheets edit one thing.** Screens list things.
 * - **The phone around the app** (lock screen, notifications, messages, share sheet) has the
 *   phone's look, not ours, so a flow can start where it really starts.
 *
 * The rules behind them are on Designsystem / Principer.
 */
const meta = {
  title: "Designsystem/Komponenter",
  parameters: { layout: "padded" },
  decorators: [
    (Story) => {
      const [client] = useState(() => storyClient())
      const [portal, setPortal] = useState<HTMLElement | null>(null)
      return (
        <QueryClientProvider client={client}>
          <MemoryRouter>
            <PhoneContainerCtx.Provider value={portal}>
              <div className="relative w-[390px] rounded-3xl bg-background py-4" style={{ transform: "translateZ(0)" }}>
                <div className="app-padding">
                  <Story />
                </div>
                <div ref={setPortal} />
              </div>
            </PhoneContainerCtx.Provider>
          </MemoryRouter>
        </QueryClientProvider>
      )
    },
  ],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

function Variant({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="mb-6 last:mb-0">
      <p className="mb-2 px-1 font-mono text-[12px] text-muted-foreground">{name}</p>
      {children}
    </div>
  )
}

const train = { scheduledDeparture: "07:40", fromStation: "Uppsala C", toStation: "Stockholm C", date: isoDay(-1), delayMinutes: 42, estimatedCompensation: 85 }

export const Rubriker: Story = {
  name: "TabHeader, BackHeader, Hero",
  render: () => (
    <div className="-mx-5">
      <Variant name="TabHeader: roten av en flik">
        <TabHeader title="Pendlingar" lead="Vi bevakar de här avgångarna och säger till när ett tåg blir sent." />
      </Variant>
      <Variant name="BackHeader: en underskärm, namnger vägen tillbaka">
        <BackHeader parent="Hem" to="/app" title="Pengar" lead="Du har fått tillbaka 340 kr." />
      </Variant>
      <Variant name="Hero: statusraden överst på Hem">
        <Hero eyebrow="onsdag 2 december" title="3 resor att kräva" lead="Sammanlagt 297 kr att hämta." action={<IconButton label="Uppdatera" onClick={() => {}}><RefreshCw className="size-[18px]" /></IconButton>} />
      </Variant>
      <Variant name="Hero med ikon: lugnt läge">
        <Hero eyebrow="onsdag 2 december" icon={<Check className="size-7" strokeWidth={2.75} />} title="Allt krävt." lead="Alla sena tåg sedan 12 nov är krävda." />
      </Variant>
    </div>
  ),
}

export const Sektioner: Story = {
  name: "Section och SectionHeader",
  render: () => (
    <>
      <Variant name="SectionHeader">
        <SectionHeader title="Dina tåg" more={{ to: "/app/tag" }} />
      </Variant>
      <Variant name="SectionHeader med CountDot">
        <SectionHeader title="Pengar" badge={<CountDot count={1} />} more={{ to: "/app/pengar" }} />
      </Variant>
      <Variant name="Section: rubrik + det viktigaste">
        <Section title="Pengar" badge={<CountDot count={1} />} more={{ to: "/app/pengar" }}>
          <ListCard>
            <ListRow title="Fått tillbaka" subtitle="13 % av ditt Movingo-kort på 2 650 kr" trailing={<AmountDisplay kr={340} size="md" tone="primary" />}>
              <Meter value={0.13} label="Andel" />
            </ListRow>
          </ListCard>
        </Section>
      </Variant>
      <Variant name="Section highlight: när en push öppnar appen här">
        <Section title="Pengar" highlight>
          <EmptyState title="Inget här">Ringen tonar bort efter ett par sekunder.</EmptyState>
        </Section>
      </Variant>
    </>
  ),
}

export const Listor: Story = {
  name: "ListCard och ListRow",
  render: () => (
    <>
      <Variant name="Länk med ikon, undertitel och värde">
        <ListCard>
          <ListRow leading={<Leading><Users className="size-4" /></Leading>} title="Tipsa en kollega" subtitle="De kan också få ~85 kr." to="/app/tipsa" />
          <ListRow title="Hos Mälardalstrafik" subtitle="1 krav väntar på svar" trailing={<AmountDisplay kr={85} approx tone="muted" />} />
        </ListCard>
      </Variant>
      <Variant name="Avgångar: riktning, badge, pausad, lägg till">
        <ListCard>
          <ListRow onClick={() => {}} leading={<Leading><DirectionIcon dir="out" /></Leading>} title="07:40" badge={<StatusBadge>±30 min</StatusBadge>} subtitle="mot Stockholm C, tåg 07:10–08:10" />
          <ListRow onClick={() => {}} dimmed leading={<Leading tone="muted"><Pause className="size-4" /></Leading>} title="17:40" badge={<StatusBadge tone="strong">Pausad</StatusBadge>} subtitle="mot Uppsala C. Vi bevakar den inte just nu." />
          <ListRow onClick={() => {}} accent leading={<Leading tone="outline"><Plus className="size-4" /></Leading>} title="Lägg till avgång" />
        </ListCard>
      </Variant>
      <Variant name="DetailRow: ett faktum som inte ändras här">
        <ListCard>
          <DetailRow label="Kortnummer" value="BWTF8E962" />
          <DetailRow label="Gäller" value="22 nov till 22 dec" />
        </ListCard>
      </Variant>
      <Variant name="FieldRow: en kontroll som inte är text">
        <ListCard>
          <FieldRow label="Första giltiga dag">
            <TextInput type="date" defaultValue={isoDay(0)} />
          </FieldRow>
        </ListCard>
      </Variant>
    </>
  ),
}

export const Tag: Story = {
  name: "TrainCard, TrainRow, DelayBadge",
  render: () => (
    <>
      <Variant name="TrainCard">
        <TrainCard train={train} />
      </Variant>
      <Variant name="TrainRow i en lista, med varning och inställt">
        <ListCard>
          <TrainRow train={train} to="/app/claim/d1" warning="4 dagar kvar" />
          <TrainRow train={{ ...train, scheduledDeparture: "17:40", fromStation: "Stockholm C", toStation: "Uppsala C", cancelled: true, estimatedCompensation: 170 }} to="/app/claim/d2" />
        </ListCard>
      </Variant>
      <Variant name="TrainRow med Meter: väntar på pengar">
        <ListCard>
          <TrainRow train={train} subtitle="Skickat 26 nov, väntas runt 24 dec">
            <Meter value={0.3} label="Väntetid" />
          </TrainRow>
        </ListCard>
      </Variant>
      <Variant name="DelayBadge">
        <span className="flex gap-2">
          <DelayBadge minutes={42} />
          <DelayBadge minutes={0} cancelled />
        </span>
      </Variant>
    </>
  ),
}

export const Markeringar: Story = {
  name: "StatusBadge, CountDot, AmountDisplay, Meter, Note",
  render: () => (
    <>
      <Variant name="StatusBadge: neutral, strong, danger, success">
        <span className="flex flex-wrap gap-2">
          <StatusBadge>±30 min</StatusBadge>
          <StatusBadge tone="strong">Pausad</StatusBadge>
          <StatusBadge tone="danger">+42 min</StatusBadge>
          <StatusBadge tone="success">Fick pengar</StatusBadge>
        </span>
      </Variant>
      <Variant name="CountDot">
        <span className="flex gap-2">
          <CountDot count={1} />
          <CountDot count={12} />
        </span>
      </Variant>
      <Variant name="AmountDisplay: sm, md, lg; ~ för väntat">
        <span className="flex items-baseline gap-4">
          <AmountDisplay kr={85} approx />
          <AmountDisplay kr={340} size="md" tone="primary" />
          <AmountDisplay kr={410} size="lg" tone="primary" />
        </span>
      </Variant>
      <Variant name="Meter">
        <Meter value={0.42} label="Exempel" />
      </Variant>
      <Variant name="Note">
        <Note>Mälardalstrafik brukar betala inom två till fyra veckor.</Note>
      </Variant>
    </>
  ),
}

export const Knappar: Story = {
  name: "Knappar och SegmentedControl",
  render: function Render() {
    const [view, setView] = useState<"mine" | "all">("mine")
    const [w, setW] = useState(30)
    return (
      <>
        <Variant name="PrimaryButton: en per skärm">
          <PrimaryButton icon={<Send className="size-4" />}>Skicka, 297 kr</PrimaryButton>
        </Variant>
        <Variant name="PrimaryButton laddar / avstängd">
          <div className="space-y-2">
            <PrimaryButton loading>Skickar…</PrimaryButton>
            <PrimaryButton disabled>Skicka</PrimaryButton>
          </div>
        </Variant>
        <Variant name="SecondaryButton">
          <SecondaryButton icon={<Plus className="size-5" />}>Lägg till pendling</SecondaryButton>
        </Variant>
        <Variant name="QuietButton, QuietButton danger">
          <QuietButton>Kopiera länken</QuietButton>
          <QuietButton danger>Sluta bevaka 07:40</QuietButton>
        </Variant>
        <Variant name="IconButton">
          <IconButton label="Uppdatera" onClick={() => {}}>
            <RefreshCw className="size-[18px]" />
          </IconButton>
        </Variant>
        <Variant name="SegmentedControl: två eller fyra val">
          <div className="space-y-2">
            <SegmentedControl label="Visa" value={view} onChange={setView} options={[{ value: "mine", label: "Mina avgångar" }, { value: "all", label: "Alla avgångar" }]} />
            <SegmentedControl label="Fönster" value={w} onChange={setW} options={[0, 15, 30, 60].map((v) => ({ value: v, label: v === 0 ? "Exakt" : `±${v}` }))} />
          </div>
        </Variant>
        <Variant name="StickyAction: skärmens mål, ovanför flikraden">
          <StickyAction>
            <PrimaryButton>Kräv alla tre, 297 kr</PrimaryButton>
          </StickyAction>
        </Variant>
      </>
    )
  },
}

export const Fraga: Story = {
  name: "QuestionCard",
  render: () => (
    <>
      <Variant name="En fråga, ett troligt svar stort, resten mindre">
        <QuestionCard
          eyebrow="Skickat 2 nov till Mälardalstrafik"
          question="Har du fått 170 kr?"
          context="07:40 Uppsala C → Stockholm C, 31 okt. Kolla din Swish."
          primary={{ label: "Ja, 170 kr" }}
          secondary={[
            { label: "Annat belopp", then: () => <TextInput type="number" defaultValue={170} aria-label="Belopp" /> },
            {
              label: "Nej",
              then: () => (
                <div className="space-y-2">
                  <ChoiceButton title="Inte än" detail="Fråga igen om en vecka" onClick={() => {}} />
                  <ChoiceButton title="De sa nej" detail="Kravet flyttas till Klart" onClick={() => {}} />
                </div>
              ),
            },
          ]}
        />
      </Variant>
    </>
  ),
}

export const Tomt: Story = {
  name: "EmptyState och Panel",
  render: () => (
    <>
      <Variant name="EmptyState">
        <EmptyState title="Inget att kräva just nu">Vi säger till när nästa tåg blir 20 min sent.</EmptyState>
      </Variant>
      <Variant name="EmptyState med ikon och handling">
        <EmptyState icon={<Heart className="size-5" />} title="Inga tips än" action={<SecondaryButton>Tipsa en kollega</SecondaryButton>}>
          När någon du tipsat får pengar syns det här.
        </EmptyState>
      </Variant>
      <Variant name="Panel: allt som inte är en lista">
        <Panel>
          <AmountDisplay kr={410} size="lg" tone="primary" />
          <Note>2 av 4 kollegor har fått pengar.</Note>
        </Panel>
      </Variant>
    </>
  ),
}

export const Lada: Story = {
  name: "Sheet",
  render: function Render() {
    const [open, setOpen] = useState(true)
    const [w, setW] = useState(30)
    return (
      <div className="h-[560px]">
        <SecondaryButton onClick={() => setOpen(true)}>Öppna</SecondaryButton>
        {open && (
          <Sheet title="Ändra avgång" onClose={() => setOpen(false)}>
            <SheetField label="Vilka tåg räknas som dina" hint="Alla tåg 07:10–08:10 räknas.">
              <SegmentedControl label="Fönster" value={w} onChange={setW} options={[0, 15, 30, 60].map((v) => ({ value: v, label: v === 0 ? "Exakt" : `±${v}` }))} />
            </SheetField>
            <PrimaryButton onClick={() => setOpen(false)}>Spara</PrimaryButton>
          </Sheet>
        )}
      </div>
    )
  },
}

export const Kortvaljare: Story = {
  name: "MovingoCardPicker",
  render: function Render() {
    const cards = [
      { cardId: "a", movingoId: "BWTF8E962", cardType: "movingo-30" as const, price: 2650, purchaseDate: isoDay(-10), expiryDate: isoDay(20) },
      { cardId: "b", movingoId: "KQ7P2M410", cardType: "movingo-30" as const, price: 2650, purchaseDate: isoDay(-40), expiryDate: isoDay(-11) },
    ]
    const [selected, setSelected] = useState<string | null>("a")
    return (
      <Panel>
        <MovingoCardPicker cards={cards} tripDate={isoDay(-1)} selected={selected} onSelect={setSelected} onAdd={() => {}} adding={false} />
      </Panel>
    )
  },
}

export const StegOchSiffror: Story = {
  name: "Steps, StatGrid, ListGroup",
  render: () => (
    <>
      <Variant name="Steps numbered: vad som väntar">
        <Steps
          steps={[
            { title: "Logga in med e-post", body: "Inget lösenord." },
            { title: "Kom igång", body: "Pendlingen är redan ifylld." },
            { title: "Kräv", body: "Två tryck." },
          ]}
        />
      </Variant>
      <Variant name="Steps progress: hur långt något har kommit">
        <Steps
          mode="progress"
          steps={[
            { title: "Länken skickad", done: true },
            { title: "Sara öppnade länken", done: true },
            { title: "Sara gick med i Tågstrul" },
            { title: "Sara krävde ~85 kr" },
          ]}
        />
      </Variant>
      <Variant name="StatGrid">
        <StatGrid stats={[{ value: "14 av 212", label: "tåg 20+ min sena eller inställda" }, { value: "340 kr", label: "har dina avgångar gett" }]} />
      </Variant>
      <Variant name="ListGroup: en dag med resor">
        <ListGroup label="igår">
          <ListRow onClick={() => {}} leading={<Leading><DirectionIcon dir="out" /></Leading>} title="07:40 mot Stockholm C" badge={<DelayBadge minutes={22} />} subtitle="Mälartåg 817 · Ditt tåg" />
          <ListRow onClick={() => {}} leading={<Leading tone="muted"><DirectionIcon dir="back" /></Leading>} title="17:40 mot Uppsala C" badge={<StatusBadge tone="success">I tid</StatusBadge>} subtitle="Mälartåg 846" />
        </ListGroup>
      </Variant>
    </>
  ),
}

export const Formular: Story = {
  name: "FieldRow, StationInput, ToggleRow, AddCardForm",
  render: function Render() {
    const [on, setOn] = useState(true)
    return (
      <>
        <Variant name="FieldRow med StationInput (förslag från alla stationer)">
          <ListCard>
            <FieldRow label="Från">
              <StationInput placeholder="Uppsala C" />
            </FieldRow>
          </ListCard>
        </Variant>
        <Variant name="ToggleRow">
          <ListCard>
            <ToggleRow title="Förseningsnotiser" subtitle="Vi säger till när ditt tåg blir minst 20 min sent." checked={on} onChange={setOn} />
          </ListCard>
        </Variant>
        <Variant name="AddCardForm: nytt Movingo-kort, i en Sheet">
          <AddCardForm start={isoDay(0)} onAdd={() => {}} />
        </Variant>
      </>
    )
  },
}

export const Sidhuvud: Story = {
  name: "PublicHeader, MessagePreview, Loading",
  render: () => (
    <div className="-mx-5">
      <Variant name="PublicHeader: sidor utanför appen">
        <PublicHeader action={{ label: "Logga in", to: "/login" }} />
      </Variant>
      <Variant name="PublicHeader med väg tillbaka">
        <PublicHeader back={{ label: "Tipset", to: "/" }} />
      </Variant>
      <div className="app-padding">
        <Variant name="MessagePreview: det mottagaren får">
          <MessagePreview text="Sitter du på 07:40-tåget? Det är 42 min sent, så du kan få ~85 kr tillbaka på ditt Movingo." link="tagstrul.se/i/hannes-817" />
        </Variant>
      </div>
      <Variant name="Loading">
        <Loading />
      </Variant>
    </div>
  ),
}

export const Stracka: Story = {
  name: "LineMap, RouteWorth, RouteRoller",
  render: () => (
    <>
      <Variant name="LineMap: Mälartågens linjer, en sträcka tänd">
        <LineMap from="Västerås C" to="Stockholm C" />
      </Variant>
      <Variant name="LineMap utan sträcka">
        <LineMap />
      </Variant>
      <Variant name="RouteWorth: vad en sträcka gett, i Ny pendling och Kom igång">
        <RouteWorth stats={pairStats} time="07:40" onPickTime={() => {}} />
      </Variant>
      <Variant name="RouteWorth size=lg">
        <RouteWorth stats={pairStats} size="lg" />
      </Variant>
      <Variant name="RouteRoller: rullar själv på startsidan, tryck för att stanna">
        <RouteRoller routes={[{ from: "Uppsala C", to: "Stockholm C" }, { from: "Västerås C", to: "Stockholm C" }, { from: "Eskilstuna C", to: "Stockholm C" }]}>
          {() => <RouteWorth stats={pairStats} size="lg" />}
        </RouteRoller>
      </Variant>
      <Variant name="RouteWorth: för lite data">
        <RouteWorth stats={{ ...pairStats, enoughData: false, total: { ...pairStats.total, runs: 42 } }} />
      </Variant>
    </>
  ),
}

export const Fragor: Story = {
  name: "ExpandRow, PublicFooter",
  render: () => (
    <>
      <Variant name="ExpandRow: vanliga frågor">
        <ListCard>
          <ExpandRow title="Behöver jag spara kvitto?">Nej, med Movingo-kort räcker kortnumret.</ExpandRow>
          <ExpandRow title="Är tjänsten gratis?">Ja, just nu är Tågstrul helt gratis.</ExpandRow>
        </ListCard>
      </Variant>
      <div className="-mx-5">
        <Variant name="PublicFooter">
          <PublicFooter />
        </Variant>
      </div>
    </>
  ),
}

export const Telefonen: Story = {
  name: "Telefonen: LockScreen, Notification, MessageThread, ShareSheet",
  render: function Render() {
    const [share, setShare] = useState(false)
    return (
      <div className="-mx-5 space-y-6">
        <Variant name="LockScreen med Notification">
          <div className="h-[420px] overflow-hidden rounded-2xl">
            <LockScreen>
              <Notification app="Tågstrul" icon={<AppIcon />} title="Har du fått 170 kr?" body="Tryck och svara, det tar två sekunder." onTap={() => {}} />
              <Notification app="Meddelanden" icon={<MessagesIcon />} title="Hannes" body="Sitter du på 07:40-tåget?" onTap={() => {}} />
            </LockScreen>
          </div>
        </Variant>
        <Variant name="MessageThread">
          <div className="h-[420px] overflow-hidden rounded-2xl">
            <MessageThread from="Hannes" text="Sitter du på 07:40-tåget? Det är 42 min sent." preview="Hannes tipsar dig: 85 kr att hämta" onOpen={() => {}} />
          </div>
        </Variant>
        <Variant name="ShareSheet">
          <div className="h-[260px]">
            <SecondaryButton onClick={() => setShare(true)}>Öppna</SecondaryButton>
            {share && <ShareSheet contacts={["Sara Lind", "Maja Holm", "Erik Sund", "Omar Ali"]} onPick={() => setShare(false)} onClose={() => setShare(false)} />}
          </div>
        </Variant>
      </div>
    )
  },
}

export const AndraPaPlats: Story = {
  name: "InlineEditRow och PickerRow: ändra på plats",
  parameters: {
    docs: {
      description: {
        story:
          "Ändra öppnar värdet i samma rad: ✓ sparar, ✕ avbryter, Enter och Escape gör samma sak. Raden behåller sin höjd; bara ett fel får lägga till en rad. Ett värde man väljer ur en lista (kort, station) är en PickerRow som öppnar en låda.",
      },
    },
  },
  render: function Render() {
    const [swish, setSwish] = useState("0701234567")
    const [name, setName] = useState("Alva Pendlare")
    const [email, setEmail] = useState("alva@example.com")
    const [card, setCard] = useState("")
    return (
      <>
        <Variant name="Vila: etikett, värde, Ändra. Tryck Ändra.">
          <ListCard>
            <InlineEditRow label="Swish" kind="tel" value={swish} onSave={setSwish} />
            <InlineEditRow label="Namn" value={name} onSave={setName} />
            <InlineEditRow label="E-post" kind="email" value={email} onSave={setEmail} />
          </ListCard>
        </Variant>
        <Variant name="Fel: skriv ett ogiltigt nummer och tryck ✓">
          <ListCard>
            <InlineEditRow label="Swish" kind="tel" value="070123" onSave={() => {}} />
          </ListCard>
        </Variant>
        <Variant name="live: ett formulär som fylls i första gången">
          <ListCard>
            <InlineEditRow live mono label="Kortnummer" value={card} onSave={setCard} placeholder="BWTF8E962" />
          </ListCard>
        </Variant>
        <Variant name="PickerRow: väljs ur en lista, öppnar en låda">
          <ListCard>
            <PickerRow label="Movingo-kort" value="Movingo 30 dagar, BWTF8E962" onPick={() => {}} />
            <PickerRow label="Från" placeholder="Välj station" onPick={() => {}} />
          </ListCard>
        </Variant>
      </>
    )
  },
}
