import { useState } from "react"
import { DirectionIcon, PrimaryButton, QuietButton, SegmentedControl, Sheet, SheetField, TextInput } from "@/ds"
import type { Route } from "@/types"

export interface DepartureDraft {
  direction: "out" | "back"
  time: string
}

/**
 * Change one watched departure, or add one: which way, and when. We count the train that
 * leaves closest to the time; the user says so on the trip if they took another.
 */
export function DepartureSheet({
  stations,
  route,
  saving,
  onSave,
  onDelete,
  onClose,
}: {
  stations: [string, string]
  route?: Route
  saving: boolean
  onSave: (draft: DepartureDraft) => void
  onDelete: (route: Route) => void
  onClose: () => void
}) {
  const [home, work] = stations
  const [draft, setDraft] = useState<DepartureDraft>({
    direction: !route || route.fromStation === home ? "out" : "back",
    time: route?.departureTime ?? "07:40",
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
            { value: "back", label: <><DirectionIcon dir="back" size="sm" /> Mot {home}</> },
          ]}
        />
      </SheetField>

      <SheetField label="Avgång" hint="Vi räknar tåget som går närmast den tiden. Tar du ett annat tåg någon dag säger du det på resan.">
        <TextInput type="time" aria-label="Avgång" value={draft.time} onChange={(e) => set({ time: e.target.value })} />
      </SheetField>

      <PrimaryButton disabled={!draft.time} loading={saving} onClick={() => onSave(draft)}>
        {route ? "Spara" : "Börja bevaka"}
      </PrimaryButton>
      {route && (
        <QuietButton danger disabled={saving} onClick={() => onDelete(route)}>
          Sluta bevaka {route.departureTime}
        </QuietButton>
      )}
    </Sheet>
  )
}
