import { useEffect, useState, type ReactNode } from "react"
import { ChevronLeft, TrainFront } from "lucide-react"
import { Logo } from "@/components/Logo"
import { cn } from "@/lib/utils"

/*
 * The phone around the app: lock screen, notifications, text messages and the share sheet.
 * They belong to the phone, not to Tågstrul, so they use the phone's look, not the app's.
 */

/** The lock screen, with zero or more notifications. */
export function LockScreen({ children, empty }: { children?: ReactNode; empty?: string }) {
  const now = new Date()
  return (
    <div className="flex min-h-full flex-col bg-gradient-to-b from-[#24312b] to-[#101613] px-3 pt-16 pb-10 text-white">
      <p className="text-center text-[17px] font-medium capitalize opacity-80">
        {now.toLocaleDateString("sv-SE", { weekday: "long", day: "numeric", month: "long" })}
      </p>
      <p className="text-center text-[84px] leading-none font-bold tracking-tight tabular-nums">09:03</p>
      <div className="mt-10 space-y-2">{children}</div>
      {empty && !children && <p className="mt-auto text-center text-[13px] opacity-60">{empty}</p>}
    </div>
  )
}

type NotificationProps = { app: string; icon: ReactNode; title: string; body: string }

function NotificationBody({ app, icon, title, body }: NotificationProps) {
  return (
    <>
      <span className="flex items-center gap-2 text-[13px] text-[#5f6863]">
        {icon}
        <span className="flex-1 font-medium uppercase tracking-wide">{app}</span>
        <span>nu</span>
      </span>
      <span className="mt-1.5 block text-[15px] font-semibold leading-snug">{title}</span>
      <span className="mt-0.5 block text-[15px] leading-snug">{body}</span>
    </>
  )
}

const card = "animate-fade-up block w-full rounded-[1.4rem] bg-white/85 p-3.5 text-left text-[#18201c] shadow-lg backdrop-blur"

/** A notification on the lock screen. Tapping it opens the app where the content lives. */
export function Notification({ onTap, ...props }: NotificationProps & { onTap: () => void }) {
  return (
    <button onClick={onTap} className={cn(card, "transition-transform active:scale-[0.98]")}>
      <NotificationBody {...props} />
    </button>
  )
}

/** A notification sliding in over whatever is open. Gone after six seconds, or on tap. */
export function NotificationBanner({ show, onTap, ...props }: NotificationProps & { show: boolean; onTap?: () => void }) {
  const [gone, setGone] = useState(false)
  useEffect(() => {
    if (!show) return
    const t = setTimeout(() => setGone(true), 6000)
    return () => clearTimeout(t)
  }, [show])
  if (!show || gone) return null
  return (
    <div className="fixed inset-x-3 top-3 z-[70]">
      <button
        className={card}
        onClick={() => {
          setGone(true)
          onTap?.()
        }}
      >
        <NotificationBody {...props} />
      </button>
    </div>
  )
}

export function AppIcon() {
  return (
    <span className="flex size-5 items-center justify-center rounded-[6px] bg-primary text-primary-foreground">
      <TrainFront className="size-3" />
    </span>
  )
}

export function MessagesIcon() {
  return <span className="flex size-5 items-center justify-center rounded-[6px] bg-[#34c759] text-[11px] text-white">✉</span>
}

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)

/** A text-message thread from one person: the text, then a link preview to tap. */
export function MessageThread({ from, text, preview, onOpen }: { from: string; text: string; preview: string; onOpen: () => void }) {
  return (
    <div className="flex min-h-full flex-col bg-white text-[#111]">
      <div className="flex items-center gap-2 border-b border-black/5 px-3 pt-12 pb-3">
        <ChevronLeft className="size-6 text-[#0a84ff]" />
        <div className="flex flex-1 flex-col items-center pr-8">
          <span className="flex size-10 items-center justify-center rounded-full bg-[#c7c7cc] text-[15px] font-semibold text-white">{initials(from)}</span>
          <span className="mt-1 text-[12px]">{from}</span>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 px-3 pt-6">
        <p className="self-center text-[11px] text-[#8e8e93]">Idag 09:02</p>
        <p className="max-w-[78%] rounded-[1.2rem] bg-[#e9e9eb] px-3.5 py-2 text-[16px] leading-snug">{text}</p>
        <button onClick={onOpen} className="max-w-[78%] overflow-hidden rounded-[1.2rem] bg-[#e9e9eb] text-left transition-opacity active:opacity-70">
          <span className="flex h-28 items-center justify-center bg-background">
            <Logo />
          </span>
          <span className="block px-3.5 py-2.5">
            <span className="block text-[14px] font-semibold leading-snug">{preview}</span>
            <span className="block text-[13px] text-[#8e8e93]">tagstrul.se</span>
          </span>
        </button>
        <p className="mt-1 ml-2 text-[11px] text-[#8e8e93]">Tryck på länken</p>
      </div>
    </div>
  )
}

/**
 * The phone's share sheet, opened by "Skicka tipset". `enabled` limits who can be picked,
 * so a flow can steer to one person.
 */
export function ShareSheet({
  contacts,
  enabled = contacts,
  onPick,
  onClose,
}: {
  contacts: string[]
  enabled?: string[]
  onPick: (name: string) => void
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 z-[60] flex flex-col justify-end bg-black/40" onClick={onClose}>
      <div className="animate-fade-up rounded-t-3xl bg-card px-5 pt-3 pb-8" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto h-1.5 w-10 rounded-full bg-muted" />
        <p className="mt-4 text-[13px] font-medium text-muted-foreground">Dela med</p>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {contacts.map((c) => {
            const on = enabled.includes(c)
            return (
              <button
                key={c}
                disabled={!on}
                onClick={() => onPick(c)}
                className={cn("flex flex-col items-center gap-1.5 rounded-xl py-2", on ? "hover:bg-muted" : "opacity-40")}
              >
                <span className="flex size-14 items-center justify-center rounded-full bg-primary-soft text-lg font-bold text-primary">{initials(c)}</span>
                <span className="text-[12px] font-medium">{c.split(" ")[0]}</span>
              </button>
            )
          })}
        </div>
        <p className="mt-4 text-center text-[13px] text-muted-foreground">
          {enabled.length === 1 ? `Tryck på ${enabled[0].split(" ")[0]} för att skicka.` : "Välj vem som ska få tipset."}
        </p>
      </div>
    </div>
  )
}
