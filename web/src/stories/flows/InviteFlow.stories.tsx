import { useCallback, useMemo, useState } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { RotateCcw } from "lucide-react"
import { cn } from "@/lib/utils"
import { Phone } from "../harness"
import { InviterPhone } from "./invite/InviterPhone"
import { InviteePhone } from "./invite/InviteePhone"
import { InviteCtx, invitee, inviter, stages, type Stage } from "./invite/state"

const steps: { stage: Stage; who: "inviter" | "invitee"; text: string }[] = [
  { stage: "notified", who: "inviter", text: "får en notis: tåget i morse var 42 min sent. Tryck på den. Den öppnar Profil › Tipsa en kollega." },
  { stage: "inviting", who: "inviter", text: "ser vad tipset innehåller, trycker Skicka tipset och väljer Sara." },
  { stage: "sent", who: "invitee", text: "får ett sms med länken. Tryck på notisen, sedan på länken." },
  { stage: "opened", who: "invitee", text: "ser sitt tåg och sina 85 kr, utan att behöva logga in först." },
  { stage: "signingUp", who: "invitee", text: "loggar in med e-post (vilken kod som helst funkar). Kom igång har pendlingen ifylld; skriv kortnummer (9–10 tecken), namn och Swish." },
  { stage: "joined", who: "invitee", text: "landar på Hem med tåget att kräva. Kräv, sedan Skicka: allt är ifyllt. Hannes ser varje steg bocka av." },
  { stage: "claimed", who: "inviter", text: "får en notis att Sara har krävt. Klart." },
]

/**
 * Two phones, one invite. Hannes is on the left, Sara on the right, and they move together:
 * what Hannes sends shows up on Sara's phone, and what Sara does shows up on Hannes's.
 */
function InviteFlow() {
  const [run, setRun] = useState(0)
  const [stage, setStage] = useState<Stage>("notified")
  const reach = useCallback(
    (s: Stage) => setStage((prev) => (stages.indexOf(s) > stages.indexOf(prev) ? s : prev)),
    []
  )
  const ctx = useMemo(() => ({ stage, reach }), [stage, reach])
  const at = stages.indexOf(stage)

  return (
    <InviteCtx.Provider value={ctx}>
      <div className="flex flex-col gap-8 p-8 lg:flex-row lg:items-start" key={run}>
        <aside className="w-full max-w-xs shrink-0">
          <h1 className="text-2xl font-extrabold tracking-tight">Bjud in en kollega</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">
            Båda telefonerna går att klicka i. Följ stegen; det som är aktivt nu är markerat. Tryck F för helskärm, så får telefonerna plats bredvid varandra.
          </p>
          <ol className="mt-6 space-y-1">
            {steps.map((s, i) => (
              <li
                key={s.stage}
                className={cn(
                  "flex gap-3 rounded-xl px-3 py-2.5 transition-colors",
                  i === at ? "bg-card shadow-sm" : i < at ? "opacity-50" : ""
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold",
                    i <= at ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                  )}
                >
                  {i + 1}
                </span>
                <p className="text-[15px] leading-snug">
                  <span className={cn("font-semibold", s.who === "inviter" ? "text-primary" : "text-foreground")}>
                    {s.who === "inviter" ? inviter : invitee}
                  </span>{" "}
                  {s.text}
                </p>
              </li>
            ))}
          </ol>
          <button
            onClick={() => {
              setStage("notified")
              setRun((r) => r + 1)
            }}
            className="mt-4 flex h-10 items-center gap-2 rounded-lg px-3 text-[15px] font-semibold text-muted-foreground hover:bg-card hover:text-foreground"
          >
            <RotateCcw className="size-4" /> Börja om
          </button>
        </aside>
        <div className="flex flex-wrap gap-8">
          <Phone label={`${inviter}, bjuder in`}>
            <InviterPhone />
          </Phone>
          <Phone label={`${invitee}, får tipset`}>
            <InviteePhone />
          </Phone>
        </div>
      </div>
    </InviteCtx.Provider>
  )
}

const meta = {
  title: "Dagens app/Bjud in",
  component: InviteFlow,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof InviteFlow>

export default meta

export const HannesTipsarSara: StoryObj<typeof meta> = {
  name: "Hannes tipsar Sara",
}
