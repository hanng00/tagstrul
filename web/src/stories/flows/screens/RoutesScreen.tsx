import { useMemo, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Pause, Plus } from "lucide-react"
import { toast } from "sonner"
import { api } from "@/lib/api"
import { request } from "@/lib/api-client"
import { queryKeys, useAddRoute, useDelays, useRoutes } from "@/lib/queries"
import { formatKr } from "@/pages/home/format"
import { groupCommutes, type Commute } from "@/pages/routes/commutes"
import { DirectionIcon, Leading, ListCard, ListRow, Loading, PrimaryButton, Screen, Section, Sheet, SheetField, StationInput, StatusBadge, TabHeader, TextInput } from "../../ds"
import type { ProtoRoute } from "../../mocks/db"
import { windowLabel, windowRange } from "../routes/window"
import { DepartureSheet, type DepartureDraft } from "./DepartureSheet"

/**
 * PROTOTYPE. Pendlingar: one section per commute, one row per watched departure with its
 * direction (→ in, ← home) and which trains count (±30 min by default). Tap a row to change
 * it, pause it or stop watching it. Window and pause live only in Storybook's fake backend.
 */
export function RoutesScreen() {
  const { data = [], isLoading } = useRoutes()
  const routes = data as ProtoRoute[]
  const { data: delays = [] } = useDelays()
  const commutes = useMemo(() => groupCommutes(routes, delays), [routes, delays])
  const [editing, setEditing] = useState<{ commute: Commute; route?: ProtoRoute } | null>(null)
  const [adding, setAdding] = useState(false)
  const addRoute = useAddRoute()
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.routes })

  const save = useMutation({
    mutationFn: ({ draft, commute, route }: { draft: DepartureDraft; commute: Commute; route?: ProtoRoute }) => {
      const [home, work] = commute.stations
      const body = {
        fromStation: draft.direction === "out" ? home : work,
        toStation: draft.direction === "out" ? work : home,
        departureTime: draft.time,
        window: draft.window,
        paused: draft.paused,
      }
      return route ? request(`/routes/${route.routeId}`, { method: "PUT", body: JSON.stringify(body) }) : api.addRoute(body)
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
                {(commute.routes as ProtoRoute[]).map((route) => {
                  const dir = route.fromStation === home ? "out" : "back"
                  const w = route.window ?? 30
                  return (
                    <ListRow
                      key={route.routeId}
                      onClick={() => setEditing({ commute, route })}
                      dimmed={route.paused}
                      leading={
                        route.paused ? (
                          <Leading tone="muted"><Pause className="size-4" /></Leading>
                        ) : (
                          <Leading><DirectionIcon dir={dir} /></Leading>
                        )
                      }
                      title={route.departureTime ?? "Alla avgångar"}
                      badge={route.paused ? <StatusBadge tone="strong">Pausad</StatusBadge> : <StatusBadge>{windowLabel(w)}</StatusBadge>}
                      subtitle={
                        route.paused
                          ? `mot ${route.toStation}. Vi bevakar den inte just nu.`
                          : `mot ${route.toStation}${route.departureTime && w > 0 ? `, tåg ${windowRange(route.departureTime, w)}` : ""}`
                      }
                    />
                  )
                })}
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
              subtitle="En annan sträcka, t.ex. till ett annat jobb."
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

/** PROTOTYPE. A new commute: from, to, and the departure to watch. */
function NewCommuteSheet({ saving, onSave, onClose }: { saving: boolean; onSave: (from: string, to: string, time: string) => void; onClose: () => void }) {
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [time, setTime] = useState("")
  return (
    <Sheet title="Ny pendling" description="Vi bevakar avgången och tåg 30 min före och efter." onClose={onClose}>
      <SheetField label="Från">
        <StationInput value={from} onChange={(e) => setFrom(e.target.value)} placeholder="Uppsala C" />
      </SheetField>
      <SheetField label="Till">
        <StationInput value={to} onChange={(e) => setTo(e.target.value)} placeholder="Stockholm C" />
      </SheetField>
      <SheetField label="Avgång" hint="Hemresan lägger du till sedan, med Lägg till avgång.">
        <TextInput type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      </SheetField>
      <PrimaryButton disabled={!from || !to || !time || from === to} loading={saving} onClick={() => onSave(from, to, time)}>
        Börja bevaka
      </PrimaryButton>
    </Sheet>
  )
}
