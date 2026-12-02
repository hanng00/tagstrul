import { Copy, Send } from "lucide-react"
import { toast } from "sonner"
import { stationToSlug } from "@/data/popular-routes"
import { useDelays } from "@/lib/queries"
import {
  AmountDisplay,
  BackHeader,
  Leading,
  ListCard,
  ListRow,
  MessagePreview,
  Note,
  Panel,
  PrimaryButton,
  QuietButton,
  Screen,
  Section,
  StatusBadge,
  StickyAction,
  Steps,
  TrainCard,
  formatKr,
  shortDate,
  type TrainLike,
} from "@/ds"
import { STAGE_TEXT, STAGES, tipMessage, tipsPaidKr, type Tip } from "./tips"

const GENERIC = "Pendlar du med Movingo? Tågstrul bevakar ditt tåg och fyller i kravet när det blir sent, så du får pengarna tillbaka:"

export interface TipsaViewProps {
  parent: { label: string; to: string }
  train?: TrainLike
  link: string
  onShare: () => void
  sending?: boolean
  /**
   * Tips sent and how far each has come. Only when they're tracked; the app doesn't track
   * them yet, Storybook's Bjud in does.
   */
  tips?: Tip[]
  /** The tip just sent, followed step by step at the top. */
  following?: Tip
}

/**
 * Tipsa en kollega: the train it's about, the message they'll get, and the button that
 * shares it. With `tips`, also what your tips have done and how far each colleague has come.
 */
export function TipsaView({ parent, train, link, onShare, sending, tips, following }: TipsaViewProps) {
  const reached = following ? STAGES.indexOf(following.stage) : -1
  const amount = train?.estimatedCompensation ?? 85

  return (
    <>
      <BackHeader parent={parent.label} to={parent.to} title="Tipsa en kollega" lead="Sitter någon du känner på samma tåg? De kan få lika mycket som du." />
      <Screen>
        {following && (
          <Section title={`Tipset till ${following.name}`} highlight>
            <Steps
              mode="progress"
              steps={[
                { title: "Länken skickad", done: reached >= 0 },
                { title: `${following.name} öppnade länken`, done: reached >= 1 },
                { title: `${following.name} gick med i Tågstrul`, done: reached >= 2 },
                { title: `${following.name} krävde ~${formatKr(amount)}`, done: reached >= 3 },
                { title: "Pengarna kom", body: "Då räknas de in i Dina tips har gett.", done: reached >= 4 },
              ]}
            />
          </Section>
        )}

        {tips && (
          <Section title="Dina tips har gett">
            <Panel>
              <AmountDisplay kr={tipsPaidKr(tips)} size="lg" tone="primary" />
              <Note>
                {tips.filter((t) => t.stage === "paid").length} av {tips.length} kollegor har fått pengar. Pengar de inte hade fått annars.
              </Note>
            </Panel>
          </Section>
        )}

        {train && (
          <Section title="Tipset handlar om">
            <TrainCard train={train} />
          </Section>
        )}

        <Section title="Det här får de">
          <MessagePreview text={train ? tipMessage(train) : GENERIC} link={link} />
          <Note>Länken visar sträckan och vad tågen gett i pengar. Inget om dig följer med.</Note>
        </Section>

        {tips && tips.length > 0 && (
          <Section title="Dina tips">
            <ListCard>
              {tips.map((t) => (
                <ListRow
                  key={t.tipId}
                  leading={<Leading tone="muted">{t.name[0]}</Leading>}
                  title={t.name}
                  badge={<StatusBadge tone={t.stage === "paid" ? "success" : "neutral"}>{STAGE_TEXT[t.stage]}</StatusBadge>}
                  subtitle={`Tipsad ${shortDate(t.sentAt)}`}
                  trailing={t.paidKr ? <AmountDisplay kr={t.paidKr} tone="primary" /> : t.claimedKr ? <AmountDisplay kr={t.claimedKr} approx tone="muted" /> : undefined}
                />
              ))}
            </ListCard>
          </Section>
        )}

        <StickyAction>
          <PrimaryButton icon={<Send className="size-4" />} loading={sending} onClick={onShare}>
            {following ? "Tipsa någon mer" : "Skicka tipset"}
          </PrimaryButton>
          <QuietButton icon={<Copy className="size-4" />} onClick={() => copy(link)}>
            Kopiera länken
          </QuietButton>
        </StickyAction>
      </Screen>
    </>
  )
}

async function copy(link: string) {
  try {
    await navigator.clipboard.writeText(link)
    toast("Länken är kopierad")
  } catch {
    toast(link)
  }
}

/**
 * Tipsa en kollega. Lives under Profil (‹ Profil); the prompts after Skickat and after
 * "Ja, pengarna kom" open it in Hem's stack (‹ Hem). It's about the latest late train,
 * and links to that line's page, which shows what the trains there have paid.
 */
export function TipsaScreen({ parent }: { parent: "Hem" | "Profil" }) {
  const { data: delays = [] } = useDelays()
  const latest = [...delays].sort((a, b) => b.date.localeCompare(a.date))[0]
  const link = latest
    ? `https://tagstrul.se/stracka/${stationToSlug(latest.fromStation)}-till-${stationToSlug(latest.toStation)}`
    : "https://tagstrul.se"
  const text = latest ? tipMessage(latest) : GENERIC

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ text, url: link })
      } catch {
        // Closed the share sheet.
      }
    } else {
      await copy(`${text} ${link}`)
    }
  }

  return (
    <TipsaView
      parent={{ label: parent, to: parent === "Hem" ? "/app" : "/app/profile" }}
      train={latest}
      link={link.replace("https://", "")}
      onShare={share}
    />
  )
}
