import { useState, type ReactNode } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  Btn, CardMeter, Direction, Dropdown, FactRow, Faq, Field, Heading, HoursSlider, Late, Money, MonthMoney, MonthStrip, Progress, RoutePicker, Row, Segments, Struck, SwitchRow, Text, TextLink, Title,
  TrainInfo, TrainRow, WeekStrip, type DayCell,
} from "@/ds/day"
import { createCalendar } from "@/features/days/calendar"
import { COMMON_STATIONS, STATIONS } from "@/features/days/trains"
import { sampleTrains } from "../fixtures/dayTrains"

/** The parts every screen and page is built from. */
const meta = {
  title: "Designsystem/Delar",
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <div className="w-[390px] max-w-full p-5">
        <Story />
      </div>
    ),
  ],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const Part = ({ name, children }: { name: string; children: ReactNode }) => (
  <div className="mb-8">
    <Text small className="mb-2">
      {name}
    </Text>
    {children}
  </div>
)

export const Text_: Story = {
  name: "Text",
  render: () => (
    <>
      <Part name="Money, 64: beloppet, först på varje skärm som ber om något"><Money value={128} /></Part>
      <Part name="Title, 34 28 24"><Title>Tåget var sent.</Title><Title size="md">Vem ska ha pengarna?</Title><Title size="sm">har kommit tillbaka</Title></Part>
      <Part name="Heading, 21"><Heading>Igår</Heading></Part>
      <Part name="Text, 16 och 14"><Text>Åkte du med något av tågen?</Text><Text small>Räknat på ett 30-dagars Movingo.</Text></Part>
    </>
  ),
}

/** Each style means one thing, everywhere. */
export const Betydelse: Story = {
  render: () => (
    <>
      <Part name="Överstruket: så blev det inte"><span className="text-2xl font-bold"><Struck>16:41</Struck></span></Part>
      <Part name="Varmt: förseningen. Tyngre ju längre, vid 20, 40 och 60 minuter">
        <div className="grid gap-1 text-lg">{[24, 44, 62].map((m) => <Late key={m} minutes={m}>{m} min sent</Late>)}</div>
      </Part>
      <Part name="Grönt: dina pengar, eller knappen som hämtar dem"><Money value={85} /></Part>
      <Part name="Grått: inget att göra"><Text>I tid</Text></Part>
    </>
  ),
}

function Trains() {
  const [picked, setPicked] = useState<string | null>("07:10")
  const tap = (t: string) => setPicked((p) => (p === t ? null : t))
  return (
    <>
      <Direction to="right">Stockholm</Direction>
      <TrainRow time="07:10" cancelled delay={44} next="07:40" kr={64} picked={picked === "07:10"} open={picked === "07:10"} onClick={() => tap("07:10")}>
        <TrainInfo reason="Kontaktledningsfel" action={<TextLink onClick={() => {}}>Ändra</TextLink>}>Mälartåg 804. Vi räknar med att du tog 07:40, framme 08:32.</TrainInfo>
      </TrainRow>
      <TrainRow time="08:40" delay={64} plannedArrival="09:18" arrival="10:22" kr={85} picked={picked === "08:40"} open={picked === "08:40"} onClick={() => tap("08:40")}>
        <TrainInfo reason="Signalfel">Mälartåg 810.</TrainInfo>
      </TrainRow>
      <Direction to="left">Uppsala</Direction>
      <TrainRow time="16:41" delay={26} plannedArrival="17:19" arrival="17:45" kr={43} tone="past" status="sent" />
      <TrainRow time="17:11" delay={0} tone="quiet" />
      <TrainRow time="17:41" delay={39} plannedArrival="18:19" arrival="18:19" kr={43} tone="waiting" waiting />
    </>
  )
}

/** Tap a train: it's picked, and unfolds with why it was late. Tap again and it folds back. */
export const Tag: Story = { name: "Tåg", render: () => <Trains /> }

const cal = createCalendar(sampleTrains.now)
const sample: DayCell[] = cal.days.map((d) => ({
  i: d.i, date: d.date, name: cal.name(d.i), future: d.future,
  ...(d.future || d.weekday > 4 || d.i % 3 === 0 ? { tone: "none" as const } : d.i < 14 ? { tone: "paid" as const } : d.i < 20 ? { tone: "sent" as const } : d.i === 28 ? { tone: "picked" as const, text: "85 kr" } : { tone: "open" as const, text: "43 kr" }),
}))

const months = cal.months(cal.today).map((m) => ({ ...m, days: sample.filter((d) => d.i >= m.first && d.i < m.first + m.days) }))

function Days() {
  const [sel, setSel] = useState(cal.today - 1)
  return (
    <>
      <Part name="WeekStrip, för den som är ny"><WeekStrip days={sample} selected={sel} title={cal.weekName(cal.weekOf(sel))} onPick={setSel} onWeek={(w) => w !== cal.weekOf(sel) && setSel(Math.min(cal.today, w * 7 + 1))} /></Part>
      <Part name="MonthStrip och MonthMoney, för den som kommer tillbaka"><MonthStrip months={months} at={0} title={months[0].name} about={<Text small>Uppsala–Stockholm</Text>} selected={sel} onPick={setSel} onMonth={() => {}} /><MonthMoney paid={426} way={128} left={320} onClick={() => {}} /></Part>
    </>
  )
}
export const Dagarna: Story = { render: () => <Days /> }

function Controls() {
  const [route, setRoute] = useState({ a: "Uppsala", b: "Stockholm" })
  const [hours, setHours] = useState<[number, number]>([7, 9])
  const [on, setOn] = useState(true)
  const [seg, setSeg] = useState("a")
  const [look, setLook] = useState("auto")
  const [edit, setEdit] = useState(false)
  const [swish, setSwish] = useState("070-123 45 67")
  return (
    <>
      <Part name="RoutePicker"><RoutePicker {...route} stations={STATIONS} common={COMMON_STATIONS} onChange={setRoute} /></Part>
      <Part name="HoursSlider"><HoursSlider value={hours} label="Mot Stockholm" onChange={setHours} /></Part>
      <Part name="Btn"><div className="grid gap-2.5"><Btn>Hämta pengarna</Btn><Btn tone="quiet">Inte nu</Btn><TextLink center onClick={() => {}}>Fortsätt senare</TextLink></div></Part>
      <Part name="Segments"><Segments value={seg} onChange={setSeg} options={[{ value: "a", label: "Stockholm" }, { value: "b", label: "Uppsala" }]} /></Part>
      <Part name="Dropdown"><Dropdown label="Ljust eller mörkt" value={look} onChange={setLook} options={[{ value: "auto", label: "Automatiskt" }, { value: "light", label: "Ljust" }, { value: "dark", label: "Mörkt" }]} /></Part>
      <Part name="Field"><Field label="Namn" placeholder="För- och efternamn" /></Part>
      <Part name="FactRow, SwitchRow, Row">
        <FactRow label="Swish" value={swish} editing={edit} onEdit={() => setEdit(true)} onSave={(v) => { setSwish(v || swish); setEdit(false) }} />
        <SwitchRow title="När mitt tåg blir sent" note="Från 20 minuter, på dina vanliga tider" on={on} onChange={() => setOn(!on)} />
        <Row title="Uppsala och Stockholm" note="Mot Stockholm 7–9, mot Uppsala 16–18" onClick={() => {}} />
      </Part>
      <Part name="Progress och CardMeter"><Progress step={2} of={3} /><div className="mt-4"><CardMeter paid={0.23} way={0.05} /></div></Part>
      <Part name="Faq"><Faq question="När kommer pengarna?">Oftast inom 2 till 4 veckor, direkt till ditt Swish.</Faq></Part>
    </>
  )
}
export const Kontroller: Story = { render: () => <Controls /> }
