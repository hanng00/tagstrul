import { useState } from "react"
import { useNavigate } from "react-router"
import { Bell, CreditCard, LogOut, Plus, Users } from "lucide-react"
import { toast } from "sonner"
import { useAddMovingoCard, useAuth, useDeleteMovingoCard, useMovingoCards, useProfile, useUpdateProfile } from "@/lib/queries"
import { formatKr } from "@/pages/home/format"
import { MOVINGO_CARD_LABELS, type MovingoCard, type Profile } from "@/types"
import {
  AddCardForm,
  DetailRow,
  EmptyState,
  InlineEditRow,
  Leading,
  ListCard,
  ListRow,
  Loading,
  Note,
  QuietButton,
  Screen,
  Section,
  Sheet,
  Stack,
  StatusBadge,
  TabHeader,
  ToggleRow,
  cardDates,
} from "../../ds"
import { tipsPaidKr, useTips } from "../data"

const today = () => new Date().toISOString().slice(0, 10)

/**
 * PROTOTYPE. Profil as snippets: Tipsa en kollega (with what your tips have done),
 * Movingo-kort, Dina uppgifter and Notiser. Facts are filled in; "Ändra" on a row edits
 * that row in place, and a card opens in a drawer.
 */
export function ProfileScreen() {
  const navigate = useNavigate()
  const { data: profile } = useProfile()
  const { data: cards = [] } = useMovingoCards()
  const { data: tips = [] } = useTips()
  const { signOut } = useAuth()
  const update = useUpdateProfile()
  const addCard = useAddMovingoCard()
  const deleteCard = useDeleteMovingoCard()
  const [cardSheet, setCardSheet] = useState<MovingoCard | "new" | null>(null)
  const [notify, setNotify] = useState(true)

  if (!profile) return <Loading />

  const kr = tipsPaidKr(tips)
  const active = cards.filter((c) => c.expiryDate >= today())
  const expired = cards.filter((c) => c.expiryDate < today())
  const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ")

  const save = (key: keyof Profile) => (v: string) => update.mutate({ [key]: v }, { onSuccess: () => toast.success("Sparat") })
  const pnr = (profile.personalNumber ?? "").replace(/\D/g, "")

  return (
    <>
      <TabHeader title={name || "Profil"} lead={profile.email} />
      <Screen>
        <Section title="Tipsa en kollega" more={{ to: "/app/profile/tipsa" }}>
          <ListCard>
            <ListRow
              leading={<Leading><Users className="size-4" /></Leading>}
              title={kr > 0 ? `Dina tips har gett ${formatKr(kr)}` : "Tipsa någon på ditt tåg"}
              subtitle={kr > 0 ? `${tips.length} kollegor tipsade. Pengar de inte hade fått annars.` : "De får lika mycket som du när tåget är sent."}
              to="/app/profile/tipsa"
            />
          </ListCard>
        </Section>

        <Section title="Movingo-kort">
          <Stack>
          {active.length === 0 && (
            <EmptyState icon={<CreditCard className="size-5" />} title="Inget giltigt kort">
              Utan ett giltigt Movingo-kort kan vi inte kräva pengar åt dig.
            </EmptyState>
          )}
          <ListCard>
            {active.map((c) => (
              <ListRow
                key={c.cardId}
                leading={<Leading><CreditCard className="size-4" /></Leading>}
                title={MOVINGO_CARD_LABELS[c.cardType]}
                badge={<StatusBadge tone="success">Gäller</StatusBadge>}
                subtitle={`${c.movingoId} · ${cardDates(c)}`}
                onClick={() => setCardSheet(c)}
              />
            ))}
            {expired.map((c) => (
              <ListRow
                key={c.cardId}
                dimmed
                leading={<Leading tone="muted"><CreditCard className="size-4" /></Leading>}
                title={MOVINGO_CARD_LABELS[c.cardType]}
                badge={<StatusBadge>Utgånget</StatusBadge>}
                subtitle={`${c.movingoId} · ${cardDates(c)}`}
                onClick={() => setCardSheet(c)}
              />
            ))}
            <ListRow accent leading={<Leading tone="outline"><Plus className="size-4" /></Leading>} title="Lägg till kort" onClick={() => setCardSheet("new")} />
          </ListCard>
          </Stack>
        </Section>

        <Section title="Dina uppgifter">
          <ListCard>
            <InlineEditRow label="Förnamn" value={profile.firstName ?? ""} onSave={save("firstName")} />
            <InlineEditRow label="Efternamn" value={profile.lastName ?? ""} onSave={save("lastName")} />
            <DetailRow label="E-post" value={profile.email || "Saknas"} />
          </ListCard>
          <Note>E-posten är den du loggar in med.</Note>
        </Section>

        <Section title="Utbetalning">
          <ListCard>
            <InlineEditRow label="Swish" kind="tel" value={profile.swishPhone ?? profile.phone ?? ""} onSave={save("swishPhone")} />
            <InlineEditRow
              label="Personnummer"
              value={pnr}
              display={pnr.length >= 8 ? `${pnr.slice(0, 8)}-••••` : undefined}
              placeholder="ÅÅÅÅMMDDNNNN"
              validate={(v) => (v.replace(/\D/g, "").length === 12 ? null : "12 siffror, ÅÅÅÅMMDDNNNN")}
              onSave={save("personalNumber")}
            />
          </ListCard>
          <Note>Pengarna kommer till det här Swish-numret. Personnumret behövs för kravet.</Note>
        </Section>

        <Section title="Notiser">
          <ListCard>
            <ToggleRow
              leading={<Leading><Bell className="size-4" /></Leading>}
              title="Förseningsnotiser"
              subtitle={notify ? "Vi säger till när ditt tåg blir minst 20 min sent." : "Av. Du missar pengar om du inte kollar själv."}
              checked={notify}
              onChange={setNotify}
            />
          </ListCard>
        </Section>

        <Section title="Konto">
          <QuietButton
            danger
            icon={<LogOut className="size-4" />}
            onClick={async () => {
              await signOut()
              navigate("/")
            }}
          >
            Logga ut
          </QuietButton>
        </Section>
      </Screen>

      {cardSheet === "new" && (
        <Sheet title="Nytt Movingo-kort" onClose={() => setCardSheet(null)}>
          <AddCardForm
            start={today()}
            saving={addCard.isPending}
            onAdd={(c) => addCard.mutate(c, { onSuccess: () => (setCardSheet(null), toast.success("Kortet är sparat")) })}
          />
        </Sheet>
      )}
      {cardSheet && cardSheet !== "new" && (
        <Sheet title={MOVINGO_CARD_LABELS[cardSheet.cardType]} onClose={() => setCardSheet(null)}>
          <ListCard>
            <DetailRow label="Kortnummer" value={cardSheet.movingoId} />
            <DetailRow label="Gäller" value={cardDates(cardSheet)} />
            <DetailRow label="Pris" value={formatKr(cardSheet.price)} />
          </ListCard>
          <QuietButton
            danger
            loading={deleteCard.isPending}
            onClick={() => deleteCard.mutate(cardSheet.cardId, { onSuccess: () => (setCardSheet(null), toast("Kortet är borttaget")) })}
          >
            Ta bort kortet
          </QuietButton>
        </Sheet>
      )}
    </>
  )
}
