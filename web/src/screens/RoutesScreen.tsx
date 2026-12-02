import { useMemo, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Plus } from "lucide-react"
import { toast } from "sonner"
import { api } from "@/lib/api"
import { queryKeys, useAddRoute, useDelays, useRoutes } from "@/lib/queries"
import { DirectionIcon, Leading, ListCard, ListRow, Loading, PairWorth, PrimaryButton, Screen, Section, Sheet, SheetField, StationInput, StatusBadge, TabHeader, TextInput, formatKr } from "@/ds"
import type { Route } from "@/types"
import { groupCommutes, type Commute } from "./commutes"
import { DepartureSheet, type DepartureDraft } from "./DepartureSheet"

/**
 * Pendlingar: one section per commute, one row per watched departure with its direction
 * (→ in, ← home). Tap a row to change it or stop watching it.
 */
export function RoutesScreen() {
  const { data: routes = [], isLoading } = useRoutes()
  const { data: delays = [] } = useDelays()
  const commutes = useMemo(() => groupCommutes(routes, delays), [routes, delays])
  const [editing, setEditing] = useState<{ commute: Commute; route?: Route } | null>(null)
  const [adding, setAdding] = useState(false)
  const addRoute = useAddRoute()
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.routes })

  // The API has no update: a changed departure is the new one added, then the old one removed.
  const save = useMutation({
    mutationFn: async ({ draft, commute, route }: { draft: DepartureDraft; commute: Commute; route?: Route }) => {
      const [home, work] = commute.stations
      await api.addRoute({
        fromStation: draft.direction === "out" ? home : work,
        toStation: draft.direction === "out" ? work : home,
        departureTime: draft.time,
      })
      if (route) await api.deleteRoute(route.routeId)
    },
    onSuccess: refresh,
  })
  const remove = useMutation({ mutationFn: (routeId: string) => api.deleteRoute(routeId), onSuccess: refresh })

  if (isLoading) {
    return <Loading />
  }

  const month = new Date().toLocaleDateString("sv-SE", { month: "long" })
  return (
    <>
      <TabHeader title="Pendlingar" lead="Vi bevakar de här avgångarna och säger till när ett tåg blir sent." />
      <Screen>
        {commutes.map((commute) => {
          const [home] = commute.stations
          return (
            <Section
              key={commute.key}
              title={`${commute.stations[0]} – ${commute.stations[1]}`}
              more={{ to: `/app/routes/${encodeURIComponent(commute.routes[0].routeId)}` }}
            >
              <ListCard>
                <ListRow
                  title={commute.lateThisMonth === 0 ? `Inga sena tåg i ${month} än` : `${commute.lateThisMonth} sena tåg i ${month}`}
                  trailing={commute.earnedThisMonth > 0 ? <StatusBadge tone="success">{formatKr(commute.earnedThisMonth)}</StatusBadge> : undefined}
                />
                {commute.routes.map((route) => (
                  <ListRow
                    key={route.routeId}
                    onClick={() => setEditing({ commute, route })}
                    leading={
                      <Leading>
                        <DirectionIcon dir={route.fromStation === home ? "out" : "back"} />
                      </Leading>
                    }
                    title={route.departureTime ?? "Alla avgångar"}
                    subtitle={`mot ${route.toStation}`}
                  />
                ))}
                <ListRow
                  onClick={() => setEditing({ commute })}
                  leading={<Leading tone="outline"><Plus className="size-4" /></Leading>}
                  title="Lägg till avgång"
                  accent
                />
              </ListCard>
            </Section>
          )
        })}

        <Section title="Ny pendling">
          <ListCard>
            <ListRow
              onClick={() => setAdding(true)}
              leading={<Leading tone="outline"><Plus className="size-4" /></Leading>}
              title="Lägg till pendling"
              subtitle={commutes.length ? "En annan sträcka, t.ex. till ett annat jobb." : "Sträckan och avgången du brukar ta."}
              accent
            />
          </ListCard>
        </Section>
      </Screen>

      {adding && (
        <NewCommuteSheet
          saving={addRoute.isPending}
          onClose={() => setAdding(false)}
          onSave={(fromStation, toStation, departureTime) =>
            addRoute.mutate(
              { fromStation, toStation, departureTime },
              { onSuccess: () => (setAdding(false), toast.success(`Vi bevakar ${departureTime} från ${fromStation}`)) }
            )
          }
        />
      )}

      {editing && (
        <DepartureSheet
          key={editing.route?.routeId ?? "new"}
          stations={editing.commute.stations}
          route={editing.route}
          saving={save.isPending || remove.isPending}
          onClose={() => setEditing(null)}
          onSave={(draft) =>
            save.mutate(
              { draft, ...editing },
              {
                onSuccess: () => {
                  setEditing(null)
                  toast.success(editing.route ? "Avgången är ändrad" : `Vi bevakar ${draft.time}`)
                },
              }
            )
          }
          onDelete={(route) =>
            remove.mutate(route.routeId, {
              onSuccess: () => {
                setEditing(null)
                toast(`Vi bevakar inte ${route.departureTime} längre`)
              },
            })
          }
        />
      )}
    </>
  )
}

/** A new commute: from, to, and the departure to watch. */
function NewCommuteSheet({ saving, onSave, onClose }: { saving: boolean; onSave: (from: string, to: string, time: string) => void; onClose: () => void }) {
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [time, setTime] = useState("")
  return (
    <Sheet title="Ny pendling" description="Vi bevakar tåget som går närmast avgången du väljer." onClose={onClose}>
      <SheetField label="Från">
        <StationInput value={from} onChange={(e) => setFrom(e.target.value)} placeholder="Uppsala C" />
      </SheetField>
      <SheetField label="Till">
        <StationInput value={to} onChange={(e) => setTo(e.target.value)} placeholder="Stockholm C" />
      </SheetField>
      <SheetField label="Avgång" hint="Hemresan lägger du till sedan, med Lägg till avgång.">
        <TextInput type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      </SheetField>
      {from && to && from !== to && <PairWorth from={from} to={to} time={time} onPickTime={setTime} />}
      <PrimaryButton disabled={!from || !to || !time || from === to} loading={saving} onClick={() => onSave(from, to, time)}>
        Börja bevaka
      </PrimaryButton>
    </Sheet>
  )
}
