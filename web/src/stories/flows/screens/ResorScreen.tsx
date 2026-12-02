import { useState } from "react"
import { useParams } from "react-router"
import { Check, X } from "lucide-react"
import { toast } from "sonner"
import { usePickTrip, useRouteStats, useTrips } from "@/lib/queries"
import { formatDay, formatKr } from "@/pages/home/format"
import type { Trip } from "@/types"
import {
  BackHeader,
  DelayBadge,
  DetailRow,
  DirectionIcon,
  Leading,
  ListCard,
  ListGroup,
  ListRow,
  Loading,
  Note,
  PrimaryButton,
  QuietButton,
  Screen,
  Section,
  SegmentedControl,
  Sheet,
  Stack,
  StatGrid,
  StatusBadge,
} from "../../ds"

const late = (t: Trip) => t.cancelled || (t.delayMinutes ?? 0) >= 20

function TripBadge({ trip }: { trip: Trip }) {
  if (late(trip)) return <DelayBadge minutes={trip.delayMinutes ?? 0} cancelled={trip.cancelled} />
  if ((trip.delayMinutes ?? 0) > 5) return <StatusBadge>+{trip.delayMinutes} min</StatusBadge>
  return <StatusBadge tone="success">I tid</StatusBadge>
}

/**
 * PROTOTYPE. One commute's trips: how it has been running, then every day with your own
 * departures (or every train). Tap a trip for the details and why it does or doesn't give
 * money; if it was another train you took, say so there.
 *
 * Pendlingar › commute (‹ Pendlingar) and Hem › Dina tåg › commute (‹ Dina tåg).
 */
export function ResorScreen({ parent }: { parent: "Pendlingar" | "Dina tåg" }) {
  const { routeId = "" } = useParams<{ routeId: string }>()
  const { data: log, isLoading } = useTrips(routeId)
  const { data: stats } = useRouteStats(routeId)
  const [view, setView] = useState<"mine" | "all">("mine")
  const [open, setOpen] = useState<string | null>(null)

  if (isLoading || !log) return <Loading />

  const trips = log.trips.filter((t) => view === "all" || t.mine)
  const days = [...new Set(trips.map((t) => t.date))].sort().reverse()
  const mine = log.trips.filter((t) => t.mine)
  const total = stats?.total
  const opened = log.trips.find((t) => t.tripId === open)

  return (
    <>
      <BackHeader
        parent={parent}
        to={parent === "Pendlingar" ? "/app/routes" : "/app/tag"}
        title={`${log.stations[0]} – ${log.stations[1]}`}
        lead="Alla tåg på sträckan, med dina avgångar markerade."
      />
      <Screen>
        {total && (
          <Section title="Hittills">
            <StatGrid
              stats={[
                { value: `${total.late + total.cancelled} av ${total.runs}`, label: "tåg på sträckan 20+ min sena eller inställda" },
                { value: `${mine.filter(late).length} av ${mine.length}`, label: "av dina avgångar senaste veckan" },
              ]}
            />
          </Section>
        )}

        <Section title="Resor">
          <Stack>
            <SegmentedControl
              label="Visa"
              value={view}
              onChange={setView}
              options={[
                { value: "mine", label: "Mina avgångar" },
                { value: "all", label: "Alla tåg" },
              ]}
            />
            {days.map((day) => (
              <ListGroup key={day} label={formatDay(day)}>
                {trips
                  .filter((t) => t.date === day)
                  .sort((a, b) => a.departurePlanned.localeCompare(b.departurePlanned))
                  .map((t) => (
                    <ListRow
                      key={t.tripId}
                      onClick={() => setOpen(t.tripId)}
                      leading={<Leading tone={t.mine ? "soft" : "muted"}><DirectionIcon dir={t.direction} /></Leading>}
                      title={`${t.departurePlanned} mot ${t.toStation}`}
                      badge={<TripBadge trip={t} />}
                      subtitle={`${t.product ?? "Tåg"} ${t.train}${t.mine ? " · Ditt tåg" : ""}`}
                    />
                  ))}
              </ListGroup>
            ))}
          </Stack>
        </Section>
      </Screen>

      {opened && <TripSheet trip={opened} onClose={() => setOpen(null)} />}
    </>
  )
}

/** One trip: what happened, why it does or doesn't give money, and "Det här var mitt tåg". */
export function TripSheet({ trip, onClose }: { trip: Trip; onClose: () => void }) {
  const pick = usePickTrip()
  const arrived = trip.cancelled ? "Inställt" : trip.arrivalActual ? `${trip.arrivalActual} (skulle ${trip.arrivalPlanned})` : trip.arrivalPlanned
  return (
    <Sheet title={`${trip.departurePlanned} mot ${trip.toStation}`} description={`${formatDay(trip.date)}, ${trip.product ?? "tåg"} ${trip.train}`} onClose={onClose}>
      <ListCard>
        <DetailRow label="Framme" value={arrived} />
        <DetailRow label="Försening" value={trip.cancelled ? "Inställt" : `${trip.delayMinutes ?? 0} min`} />
        {trip.reason && <DetailRow label="Orsak enligt Trafikverket" value={trip.reason} />}
      </ListCard>

      {trip.mine && trip.rules.length > 0 && (
        <ListCard>
          {trip.rules.map((r) => (
            <ListRow
              key={r.id}
              dimmed={r.passed === null}
              leading={
                r.passed ? (
                  <Leading><Check className="size-4" strokeWidth={3} /></Leading>
                ) : r.passed === false ? (
                  <Leading tone="muted"><X className="size-4" strokeWidth={3} /></Leading>
                ) : (
                  <Leading tone="outline">{null}</Leading>
                )
              }
              title={r.label}
              subtitle={r.detail}
              trailing={r.value ? <StatusBadge>{r.value}</StatusBadge> : undefined}
            />
          ))}
        </ListCard>
      )}

      {trip.delayId && !trip.claimed ? (
        <PrimaryButton to={`/app/claim/${trip.delayId}`}>Kräv {trip.compensation ? `~${formatKr(trip.compensation.amount)}` : "ersättning"}</PrimaryButton>
      ) : trip.mine ? (
        <>
          <Note>Det här är ditt tåg den här dagen{trip.picked ? ", för att du sa det" : ", närmast tiden du bevakar"}.</Note>
          {trip.picked && (
            <QuietButton loading={pick.isPending} onClick={() => pick.mutate({ trip, undo: true }, { onSuccess: () => (onClose(), toast("Ångrat")) })}>
              Det var inte mitt tåg
            </QuietButton>
          )}
        </>
      ) : (
        <>
          <PrimaryButton
            loading={pick.isPending}
            onClick={() => pick.mutate({ trip }, { onSuccess: () => (onClose(), toast.success(`${trip.departurePlanned} är ditt tåg ${formatDay(trip.date)}`)) })}
          >
            Det här var mitt tåg
          </PrimaryButton>
          <Note>Tog du ett annat tåg än vanligt? Då räknar vi det här i stället, och kräver pengar om det var sent.</Note>
        </>
      )}
    </Sheet>
  )
}
