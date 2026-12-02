import { useNav } from "./nav"

const notes = {
  delay: {
    title: "07:40 mot Stockholm C kom 42 min sent",
    body: "Du kan få 85 kr tillbaka på ditt Movingo-kort. Allt är ifyllt, tryck för att kräva.",
    to: "/app/claim/d1",
    when: "nu",
  },
  payout: {
    title: "Har du fått 170 kr?",
    body: "Mälardalstrafik borde ha betalat för 07:40 den förra veckan. Svara med ett tryck så håller vi räkningen rätt.",
    to: "/app/krav",
    when: "09:12",
  },
}

/**
 * Where most flows really start: a push on the lock screen. Not the app's UI, just enough
 * phone around the notification to make the entry point clear.
 */
export function LockScreen({ kind }: { kind: keyof typeof notes }) {
  const { go } = useNav()
  const n = notes[kind] ?? notes.delay
  const now = new Date()
  const date = now.toLocaleDateString("sv-SE", { weekday: "long", day: "numeric", month: "long" })

  return (
    <div className="flex min-h-svh flex-col bg-gradient-to-b from-[#24302a] to-[#101612] px-3 pt-16 text-white">
      <p className="text-center text-[17px] font-medium capitalize opacity-80">{date}</p>
      <p className="text-center text-[84px] leading-none font-bold tracking-tight tabular-nums">
        {kind === "payout" ? "09:12" : "09:03"}
      </p>

      <button
        onClick={() => go(n.to)}
        className="animate-fade-up mt-auto mb-40 w-full rounded-3xl bg-white/85 p-3.5 text-left text-foreground shadow-lg backdrop-blur-xl transition-transform active:scale-[0.98]"
      >
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-primary text-primary-foreground">
            <TrainIcon />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <p className="truncate text-[15px] font-semibold">{n.title}</p>
              <span className="shrink-0 text-[13px] text-muted-foreground">{n.when}</span>
            </div>
            <p className="mt-0.5 text-[15px] leading-snug">{n.body}</p>
          </div>
        </div>
      </button>
      <p className="mb-10 text-center text-[13px] opacity-60">Tryck på notisen</p>
    </div>
  )
}

function TrainIcon() {
  return (
    <svg viewBox="0 0 32 32" fill="none" className="size-6">
      <g transform="rotate(-12 16 16)">
        <rect x="8" y="11" width="16" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
        <line x1="12" y1="11" x2="12" y2="21" stroke="currentColor" strokeWidth="1.5" />
        <line x1="20" y1="11" x2="20" y2="21" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="11" cy="23" r="2" fill="currentColor" />
        <circle cx="21" cy="23" r="2" fill="currentColor" />
      </g>
    </svg>
  )
}
