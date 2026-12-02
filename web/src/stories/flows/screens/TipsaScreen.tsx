import { useState } from "react"
import { Copy, Send } from "lucide-react"
import { toast } from "sonner"
import { useDelays } from "@/lib/queries"
import { formatKr } from "@/pages/home/format"
import {
  AmountDisplay,
  BackHeader,
  EmptyState,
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
  ShareSheet,
  StatusBadge,
  StickyAction,
  Steps,
  TrainCard,
  type TrainLike,
} from "../../ds"
import type { Tip } from "../../mocks/db"
import { tipMessage, tipsPaidKr, useSendTip, useTips } from "../data"
import { shortDate } from "../payout/payout"

const STAGES: Tip["stage"][] = ["sent", "opened", "joined", "claimed", "paid"]
const STAGE_TEXT: Record<Tip["stage"], string> = {
  sent: "Skickat",
  opened: "Öppnade länken",
  joined: "Gick med",
  claimed: "Har krävt",
  paid: "Fick pengar",
}

export interface TipsaViewProps {
  parent: { label: string; to: string }
  tips: Tip[]
  train?: TrainLike
  link: string
  contacts: string[]
  /** Who can be picked in the share sheet; everyone by default. */
  enabled?: string[]
  /** The tip just sent, followed step by step at the top. */
  following?: Tip
  sending?: boolean
  onSend: (name: string) => void
}

/**
 * Tipsa en kollega, as a view: what your tips have done, the train it's about, the message
 * they'll get, and after sending, how far that colleague has come. TipsaScreen feeds it from
 * the fake backend; the invite flow feeds it from the two phones.
 */
export function TipsaView({ parent, tips, train, link, contacts, enabled, following, sending, onSend }: TipsaViewProps) {
  const [sharing, setSharing] = useState(false)
  const kr = tipsPaidKr(tips)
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

        <Section title="Dina tips har gett">
          <Panel>
            <AmountDisplay kr={kr} size="lg" tone="primary" />
            <Note>
              {tips.filter((t) => t.stage === "paid").length} av {tips.length} kollegor har fått pengar. Pengar de inte hade fått annars.
            </Note>
          </Panel>
        </Section>

        {train && (
          <Section title="Tipset handlar om">
            <TrainCard train={train} />
          </Section>
        )}

        {train && (
          <Section title="Det här får de">
            <MessagePreview text={tipMessage(train)} link={link} />
            <Note>Länken visar tåget och vad de kan få. Det enda de ser om dig är ditt förnamn.</Note>
          </Section>
        )}

        <Section title="Dina tips">
          {tips.length === 0 ? (
            <EmptyState title="Inga tips än">När någon du tipsat får pengar syns det här.</EmptyState>
          ) : (
            <ListCard>
              {tips.map((t) => (
                <ListRow
                  key={t.tipId}
                  leading={<Leading tone="muted">{t.name[0]}</Leading>}
                  title={t.name}
                  badge={<StatusBadge tone={t.stage === "paid" ? "success" : "neutral"}>{STAGE_TEXT[t.stage]}</StatusBadge>}
                  subtitle={`Tipsad ${shortDate(t.sentAt)}`}
                  trailing={
                    t.paidKr ? <AmountDisplay kr={t.paidKr} tone="primary" /> : t.claimedKr ? <AmountDisplay kr={t.claimedKr} approx tone="muted" /> : undefined
                  }
                />
              ))}
            </ListCard>
          )}
        </Section>

        <StickyAction>
          <PrimaryButton icon={<Send className="size-4" />} loading={sending} onClick={() => setSharing(true)}>
            {following ? "Tipsa någon mer" : "Skicka tipset"}
          </PrimaryButton>
          <QuietButton icon={<Copy className="size-4" />} onClick={() => toast(`Kopierat: ${link}`)}>
            Kopiera länken
          </QuietButton>
        </StickyAction>
      </Screen>

      {sharing && (
        <ShareSheet
          contacts={contacts}
          enabled={enabled}
          onClose={() => setSharing(false)}
          onPick={(name) => {
            setSharing(false)
            onSend(name)
          }}
        />
      )}
    </>
  )
}

const CONTACTS = ["Maja Holm", "Erik Sund", "Lina Berg", "Omar Ali"]

/**
 * PROTOTYPE. Tipsa en kollega. Lives under Profil (‹ Profil); the prompts after Skickat and
 * after "Ja, pengarna kom" open the same screen in Hem's stack (‹ Hem).
 *
 * Why tip: the colleague gets the same money for the same late train, and "Dina tips har gett"
 * shows what your tips did. Tågstrul is free, so there's no reward money to promise.
 */
export function TipsaScreen({ parent }: { parent: "Hem" | "Profil" }) {
  const { data: tips = [] } = useTips()
  const { data: delays = [] } = useDelays()
  const send = useSendTip()
  const [followId, setFollowId] = useState<string | null>(null)
  const latest = [...delays].sort((a, b) => b.date.localeCompare(a.date))[0]
  return (
    <TipsaView
      parent={{ label: parent, to: parent === "Hem" ? "/app" : "/app/profile" }}
      tips={tips}
      train={latest}
      link="tagstrul.se/t/7Q2K"
      contacts={CONTACTS.filter((c) => !tips.some((t) => t.name === c.split(" ")[0]))}
      following={tips.find((t) => t.tipId === followId)}
      sending={send.isPending}
      onSend={(name) => send.mutate(name.split(" ")[0], { onSuccess: (tip) => setFollowId(tip.tipId) })}
    />
  )
}
