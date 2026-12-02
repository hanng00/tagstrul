import { useState } from "react"
import { DirectionIcon, ListCard, PrimaryButton, QuietButton, SegmentedControl, Sheet, SheetField, TextInput, ToggleRow } from "../../ds"
import type { ProtoRoute } from "../../mocks/db"
import { WINDOWS, windowLabel, windowRange } from "../routes/window"

export interface DepartureDraft {
  direction: "out" | "back"
  time: string
  window: number
  paused: boolean
}

/** PROTOTYPE. Change one watched departure, or add one: direction, time, window, pause. */
export function DepartureSheet({
  stations,
  route,
  saving,
  onSave,
  onDelete,
  onClose,
}: {
  stations: [string, string]
  route?: ProtoRoute
  saving: boolean
  onSave: (draft: DepartureDraft) => void
  onDelete: (route: ProtoRoute) => void
  onClose: () => void
}) {
  const [home, work] = stations
  const [draft, setDraft] = useState<DepartureDraft>({
    direction: !route || route.fromStation === home ? "out" : "back",
    time: route?.departureTime ?? "07:40",
    window: route?.window ?? 30,
    paused: route?.paused ?? false,
  })
  const set = (p: Partial<DepartureDraft>) => setDraft((d) => ({ ...d, ...p }))

  return (
    <Sheet title={route ? "Ändra avgång" : "Ny avgång"} onClose={onClose}>
      <SheetField label="Riktning">
        <SegmentedControl
          label="Riktning"
          value={draft.direction}
          onChange={(direction) => set({ direction })}
          options={[
            { value: "out", label: <><DirectionIcon dir="out" size="sm" /> Mot {work}</> },
            { value: "back", label: <><DirectionIcon dir="back" size="sm" /> Hem</> },
          ]}
        />
      </SheetField>

      <SheetField label="Avgång">
        <TextInput type="time" aria-label="Avgång" value={draft.time} onChange={(e) => set({ time: e.target.value })} />
      </SheetField>

      <SheetField
        label="Vilka tåg räknas som dina"
        hint={
          draft.window === 0
            ? `Bara tåget ${draft.time} räknas. Tar du ett annat tåg en dag missar vi det.`
            : `Alla tåg ${windowRange(draft.time, draft.window)} räknas, så ett tidigare eller senare tåg ger ändå pengar.`
        }
      >
        <SegmentedControl
          label="Fönster"
          value={draft.window}
          onChange={(window) => set({ window })}
          options={WINDOWS.map((w) => ({ value: w, label: windowLabel(w).replace(" min", "") }))}
        />
      </SheetField>

      <ListCard>
        <ToggleRow
          title="Pausa bevakningen"
          subtitle="Vi letar inte efter sena tåg förrän du slår på den igen. Bra på semestern."
          checked={draft.paused}
          onChange={(paused) => set({ paused })}
        />
      </ListCard>

      <PrimaryButton disabled={!draft.time} loading={saving} onClick={() => onSave(draft)}>
        Spara
      </PrimaryButton>
      {route && (
        <QuietButton danger disabled={saving} onClick={() => onDelete(route)}>
          Sluta bevaka {route.departureTime}
        </QuietButton>
      )}
    </Sheet>
  )
}
