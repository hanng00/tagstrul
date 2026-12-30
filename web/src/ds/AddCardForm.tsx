import { useState } from "react"
import { MOVINGO_CARD_LABELS, type MovingoCard, type MovingoCardType } from "@/types"
import { PrimaryButton, SegmentedControl } from "./buttons"
import { expiryFromType, isCardNumber, parseCardPrice } from "./cards"
import { TextInput } from "./inputs"
import { InlineEditRow } from "./InlineEditRow"
import { FieldRow, ListCard } from "./lists"
import { Note } from "./text"

const TYPES: MovingoCardType[] = ["movingo-30", "movingo-90", "movingo-year"]
const SHORT: Record<MovingoCardType, string> = { "movingo-30": "30 dagar", "movingo-90": "90 dagar", "movingo-year": "År", "movingo-5-30": "5/30" }

/**
 * A new Movingo card: the number, the type, what it cost and the first day.
 * Used in a Sheet, from Profil and from the card picker.
 */
export function AddCardForm({ start, saving, onAdd }: { start: string; saving?: boolean; onAdd: (card: Omit<MovingoCard, "cardId">) => void }) {
  const [number, setNumber] = useState("")
  const [type, setType] = useState<MovingoCardType>("movingo-30")
  const [price, setPrice] = useState("")
  const [from, setFrom] = useState(start)
  const ok = isCardNumber(number) && Boolean(parseCardPrice(price)) && Boolean(from)
  return (
    <div className="space-y-4">
      <ListCard>
        <InlineEditRow live mono label="Kortnummer" value={number} onSave={setNumber} placeholder="BWTF8E962" />
        <FieldRow label="Typ">
          <SegmentedControl label="Korttyp" value={type} onChange={setType} options={TYPES.map((t) => ({ value: t, label: SHORT[t] }))} />
        </FieldRow>
        <InlineEditRow live label="Pris, hela kortet" kind="number" value={price} onSave={setPrice} placeholder="T.ex. 2560 kr" />
        <FieldRow label="Första giltiga dag">
          <TextInput type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </FieldRow>
      </ListCard>
      <Note>
        Kortnumret står på kortet och i Mälardalstrafiks app. Priset är det du betalade, och avgör hur mycket du får tillbaka. {MOVINGO_CARD_LABELS[type]} gäller till {new Date(expiryFromType(type, from || start)).toLocaleDateString("sv-SE", { day: "numeric", month: "long" })}.
      </Note>
      <PrimaryButton
        disabled={!ok}
        loading={saving}
        onClick={() =>
          onAdd({ movingoId: number.trim().toUpperCase(), cardType: type, price: parseCardPrice(price), priceConfirmed: true, purchaseDate: from, expiryDate: expiryFromType(type, from) })
        }
      >
        Spara kortet
      </PrimaryButton>
    </div>
  )
}
