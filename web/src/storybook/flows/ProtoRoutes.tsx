import { useState } from "react"
import { ChevronRight, Pause, Plus } from "lucide-react"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { useNav } from "./nav"
import { useProto, windowLabel, type Watch } from "./data"
import { DirectionArrow, Segmented, primaryButton, quietButton, secondaryButton } from "./parts"

const STATIONS: [string, string] = ["Uppsala C", "Stockholm C"]

/**
 * Pendlingar: each departure reads as a direction (→ in, ← home), a time and the window
 * around it we count. Tapping a departure edits it; nothing is hidden behind a trash can.
 */
export function ProtoRoutes() {
  const { watches } = useProto()
  const { go } = useNav()
  const [editing, setEditing] = useState<Watch | null>(null)
  const month = new Date().toLocaleDateString("sv-SE", { month: "long" })
  const sorted = [...watches].sort((a, b) => a.direction.localeCompare(b.direction) * -1 || a.time.localeCompare(b.time))

  return (
    <div className="flex flex-1 flex-col">
      <header className="app-padding pt-8">
        <h1 className="text-[34px] leading-[1.1] font-extrabold tracking-tight">Pendlingar</h1>
        <p className="mt-2 text-[17px] text-muted-foreground">
          Vi bevakar de här avgångarna och säger till när ett tåg blir sent.
        </p>
      </header>

      <div className="flex-1 app-padding pt-6 pb-8">
        <section className="overflow-hidden rounded-2xl bg-card">
          <button
            onClick={() => go("/app/routes/r1/trips")}
            className="flex w-full items-center gap-3 px-4 pt-4 pb-3 text-left transition-colors hover:bg-muted/50"
          >
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold tracking-tight">
                {STATIONS[0]} – {STATIONS[1]}
              </h2>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                2 sena tåg i {month}, <span className="font-semibold text-primary">127 kr</span>
              </p>
            </div>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
          </button>

          <ul className="divide-y divide-border border-t border-border">
            {sorted.map((w) => (
              <li key={w.id}>
                <button
                  onClick={() => setEditing(w)}
                  className={cn("flex w-full items-center gap-3 py-3 pr-3 pl-4 text-left transition-colors hover:bg-muted/50", w.paused && "opacity-60")}
                >
                  <DirectionArrow direction={w.direction} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className="text-base font-bold tabular-nums">{w.time}</span>
                      {w.window > 0 && <span className="text-[13px] font-medium text-muted-foreground">±{w.window} min</span>}
                      {w.paused && (
                        <span className="flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                          <Pause className="size-3" /> Pausad
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-[13px] text-muted-foreground">
                      mot {w.to}
                      {w.window > 0 && `, tåg ${windowLabel(w.time, w.window)}`}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>

          <button
            onClick={() =>
              setEditing({ id: `new-${Date.now()}`, direction: "out", from: STATIONS[0], to: STATIONS[1], time: "08:10", window: 30 })
            }
            className="flex w-full items-center gap-3 border-t border-border px-4 py-3.5 text-left text-[15px] font-semibold text-primary transition-colors hover:bg-muted/50"
          >
            <span className="flex size-8 items-center justify-center rounded-full border border-dashed border-primary/40">
              <Plus className="size-4" />
            </span>
            Lägg till avgång
          </button>
        </section>

        <button className={cn(secondaryButton, "mt-4")}>
          <Plus className="size-5" />
          Ny sträcka
        </button>
      </div>

      <WatchSheet watch={editing} onClose={() => setEditing(null)} />
    </div>
  )
}

const WINDOWS = [
  { value: "0", label: "Exakt" },
  { value: "15", label: "±15" },
  { value: "30", label: "±30" },
  { value: "60", label: "±60" },
]

function WatchSheet({ watch, onClose }: { watch: Watch | null; onClose: () => void }) {
  return (
    <Drawer open={watch !== null} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent className="max-h-[92svh]">{watch && <WatchForm key={watch.id} initial={watch} onClose={onClose} />}</DrawerContent>
    </Drawer>
  )
}

function WatchForm({ initial, onClose }: { initial: Watch; onClose: () => void }) {
  const { watches, saveWatch, removeWatch } = useProto()
  const isNew = !watches.some((w) => w.id === initial.id)
  const [w, setW] = useState(initial)

  function setDirection(direction: "out" | "back") {
    setW((x) => ({
      ...x,
      direction,
      from: direction === "out" ? STATIONS[0] : STATIONS[1],
      to: direction === "out" ? STATIONS[1] : STATIONS[0],
    }))
  }

  return (
    <div className="overflow-y-auto px-5 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
      <DrawerTitle className="text-xl font-extrabold tracking-tight">{isNew ? "Ny avgång" : "Ändra avgång"}</DrawerTitle>
      <DrawerDescription className="mt-0.5 text-[13px] text-muted-foreground">
        {w.from} → {w.to}
      </DrawerDescription>

      <p className="mt-5 mb-1.5 text-xs font-medium text-muted-foreground">Riktning</p>
      <Segmented
        value={w.direction}
        onChange={setDirection}
        options={[
          { value: "out", label: `→ Till ${STATIONS[1].replace(" C", "")}` },
          { value: "back", label: `← Hem till ${STATIONS[0].replace(" C", "")}` },
        ]}
      />

      <label className="mt-5 flex flex-col gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">Avgång</span>
        <input
          type="time"
          value={w.time}
          onChange={(e) => setW({ ...w, time: e.target.value })}
          className="input-mobile rounded-lg border border-input bg-background px-3 text-foreground outline-none focus:border-foreground focus:ring-1 focus:ring-foreground"
        />
      </label>

      <p className="mt-5 mb-1.5 text-xs font-medium text-muted-foreground">Räkna tåg runt avgången, minuter</p>
      <Segmented value={String(w.window)} onChange={(v) => setW({ ...w, window: Number(v) })} options={WINDOWS} />
      <p className="mt-2 rounded-xl bg-primary-soft px-3 py-2.5 text-[13px] leading-snug text-foreground">
        {w.window === 0 ? (
          <>Vi räknar bara tåget {w.time}. Tar du ett annat en dag kan du välja det i resloggen.</>
        ) : (
          <>
            Vi räknar det tåg du troligast tog mellan <span className="font-semibold">{windowLabel(w.time, w.window)}</span>.
            Åker du lite tidigare eller senare någon dag räknas det ändå.
          </>
        )}
      </p>

      {!isNew && (
        <label className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-border px-4 py-3">
          <span>
            <span className="block text-[15px] font-semibold">Pausa bevakningen</span>
            <span className="block text-[13px] text-muted-foreground">Semester, jobbar hemma. Vi säger inget tills du slår på den.</span>
          </span>
          <Switch checked={!!w.paused} onCheckedChange={(paused) => setW({ ...w, paused })} />
        </label>
      )}

      <button
        className={cn(primaryButton, "mt-6")}
        onClick={() => {
          saveWatch(w)
          onClose()
        }}
      >
        {isNew ? "Lägg till avgång" : "Spara"}
      </button>
      {!isNew && (
        <button
          className={cn(quietButton, "mt-1 text-destructive hover:text-destructive")}
          onClick={() => {
            removeWatch(w.id)
            onClose()
          }}
        >
          Sluta bevaka {w.time}
        </button>
      )}
    </div>
  )
}
