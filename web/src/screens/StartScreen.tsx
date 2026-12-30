import { useState } from "react"
import { Navigate, useNavigate, useSearchParams } from "react-router"
import { useAddMovingoCard, useAddRoute, useProfile, useUpdateProfile } from "@/lib/queries"
import {
  DetailRow,
  InlineEditRow,
  Hero,
  ListCard,
  Loading,
  Note,
  PairWorth,
  PickerRow,
  PrimaryButton,
  PublicHeader,
  Screen,
  Section,
  Sheet,
  SheetField,
  Stack,
  StationInput,
  StickyAction,
  cardFromNumber,
  isCardNumber,
  parseCardPrice,
} from "@/ds"

export interface Prefill {
  from: string
  to: string
  time: string
  /** Who the commute came from, e.g. "Hannes tips". */
  source: string
}

const today = () => new Date().toISOString().slice(0, 10)

/**
 * Kom igång, on one screen like Kräv ersättning: the commute, the Movingo card and
 * where the money goes. Anything we know is filled in (from a tip's link, or the e-mail from
 * login) with "Ändra" for the odd case. One button, then Hem.
 */
export function StartScreen({ prefill: given }: { prefill?: Prefill }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  // From the start page: /login?fran=Uppsala C&till=Stockholm C carries the commute here.
  const prefill = given ?? (params.get("fran") && params.get("till") ? { from: params.get("fran")!, to: params.get("till")!, time: params.get("tid") ?? "", source: "startsidan" } : undefined)
  const { data: profile } = useProfile()
  const addRoute = useAddRoute()
  const addCard = useAddMovingoCard()
  const update = useUpdateProfile()

  const [picking, setPicking] = useState<"from" | "to" | null>(null)
  const [from, setFrom] = useState(prefill?.from ?? "")
  const [to, setTo] = useState(prefill?.to ?? "")
  const [time, setTime] = useState(prefill?.time ?? "")
  const [card, setCard] = useState("")
  const [price, setPrice] = useState("")
  const [name, setName] = useState("")
  const [swish, setSwish] = useState("")
  const [busy, setBusy] = useState(false)

  if (!profile) return <Loading />
  if (profile.onboardingComplete && !busy) return <Navigate to="/app" replace />

  const swishOk = swish.length >= 10
  const ok = Boolean(from && to && time) && isCardNumber(card) && Boolean(parseCardPrice(price)) && name.trim().length > 1 && swishOk

  async function start() {
    setBusy(true)
    const [firstName, ...rest] = name.trim().split(" ")
    await addRoute.mutateAsync({ fromStation: from, toStation: to, departureTime: time })
    await addCard.mutateAsync(cardFromNumber(card, price, today()))
    await update.mutateAsync({ firstName, lastName: rest.join(" "), swishPhone: swish, phone: swish, onboardingComplete: true })
    navigate("/app", { replace: true })
  }

  return (
    <>
      <PublicHeader />
      <Hero title="Kom igång" lead="Tre saker, sedan bevakar vi dina tåg och kräver pengarna när de är sena." />
      <Screen>
        <Section title="Din pendling">
          <Stack>
            <ListCard>
              <PickerRow label="Från" value={from} placeholder="Välj station" onPick={() => setPicking("from")} />
              <PickerRow label="Till" value={to} placeholder="Välj station" onPick={() => setPicking("to")} />
              <InlineEditRow label="Avgång" kind="time" value={time} onSave={setTime} live={!time} />
            </ListCard>
            {from && to && from !== to && <PairWorth from={from} to={to} time={time} onPickTime={setTime} />}
          </Stack>
          <Note>{prefill ? `Ifyllt från ${prefill.source}. ` : ""}Vi räknar tåget som går närmast tiden. Hemresan lägger du till under Pendlingar.</Note>
        </Section>

        <Section title="Ditt Movingo-kort">
          <ListCard>
            <InlineEditRow live mono label="Kortnummer" value={card} onSave={setCard} placeholder="BWTF8E962" />
            <InlineEditRow live label="Pris, hela kortet" kind="number" value={price} onSave={setPrice} placeholder="T.ex. 2560 kr" />
          </ListCard>
          <Note>Numret står på kortet och i Mälardalstrafiks app. Priset avgör hur mycket du får tillbaka. Vi utgår från ett 30-dagarskort.</Note>
        </Section>

        <Section title="Vart pengarna ska">
          <ListCard>
            <InlineEditRow live label="Namn" value={name} onSave={setName} placeholder="För- och efternamn" />
            <InlineEditRow live label="Swish" kind="tel" value={swish} onSave={setSwish} placeholder="070-123 45 67" />
            <DetailRow label="E-post" value={profile.email || "Saknas"} />
          </ListCard>
          <Note>Tågbolaget betalar direkt till ditt Swish.</Note>
        </Section>

        <StickyAction noTabBar>
          <PrimaryButton disabled={!ok} loading={busy} onClick={start}>
            Börja bevaka
          </PrimaryButton>
        </StickyAction>
      </Screen>

      {picking && (
        <StationSheet
          title={picking === "from" ? "Från" : "Till"}
          initial={picking === "from" ? from : to}
          onClose={() => setPicking(null)}
          onPick={(station) => {
            if (picking === "from") setFrom(station)
            else setTo(station)
            setPicking(null)
          }}
        />
      )}
    </>
  )
}

/** Pick a station: type to get suggestions from every station in Sweden. */
function StationSheet({ title, initial, onPick, onClose }: { title: string; initial: string; onPick: (s: string) => void; onClose: () => void }) {
  const [value, setValue] = useState(initial)
  return (
    <Sheet title={title} onClose={onClose}>
      <SheetField label="Station">
        <StationInput autoFocus value={value} onChange={(e) => setValue(e.target.value)} placeholder="Sök station" />
      </SheetField>
      <PrimaryButton disabled={!value.trim()} onClick={() => onPick(value.trim())}>
        Välj {value.trim()}
      </PrimaryButton>
    </Sheet>
  )
}
