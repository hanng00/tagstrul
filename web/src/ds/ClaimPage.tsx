import { useEffect, useRef, type ReactNode } from "react"
import { Link } from "react-router"
import { ChevronLeft } from "lucide-react"
import { Logo } from "@/components/Logo"

/** The start page: one ticket, one action, and one line about what comes after. */
export function StartPage({ header, top, note, action }: { header: ReactNode; top: ReactNode; note: ReactNode; action: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-svh w-full max-w-xl flex-col overflow-x-clip bg-primary text-primary-foreground">
      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between px-6">{header}</header>
        <div className="flex flex-1 flex-col justify-center px-6 pb-5">
          {top}
          <p className="mt-4 text-center text-body text-primary-foreground/80">{note}</p>
        </div>
      </div>
      <ActionBar>{action}</ActionBar>
    </div>
  )
}

/**
 * Where a claim is filled in: the ticket and its money stay on top, the steps move under it,
 * and the one action stays at the bottom.
 */
export function ClaimPage({ header, top, children, action }: { header: ReactNode; top: ReactNode; children: ReactNode; action: ReactNode }) {
  return (
    <div className="claim-page mx-auto flex h-dvh w-full max-w-xl flex-col overflow-hidden bg-background">
      <div className="claim-top shrink-0 rounded-b-4xl bg-primary px-6 pb-6 text-primary-foreground">
        <header className="claim-header flex h-16 items-center gap-4">{header}</header>
        {top}
      </div>
      {children}
      <ActionBar>{action}</ActionBar>
    </div>
  )
}

function ActionBar({ children }: { children: ReactNode }) {
  return <div className="claim-action-shared sticky bottom-0 z-30 shrink-0 rounded-t-4xl bg-primary px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</div>
}

/**
 * The steps of a claim, side by side. Swipe between the ones that can be reached; `index`
 * moves there by itself. Only pass a step once the one before it is answered.
 */
export function ClaimSteps({ index, onIndex, steps }: { index: number; onIndex: (i: number) => void; steps: ReactNode[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const first = useRef(true)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const left = index * el.clientWidth
    const still = first.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches
    first.current = false
    if (Math.abs(el.scrollLeft - left) > 1) el.scrollTo({ left, behavior: still ? "instant" : "smooth" })
  }, [index])
  // Where the finger, or the glide, came to rest.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const settle = () => onIndex(Math.round(el.scrollLeft / el.clientWidth))
    if ("onscrollend" in window) {
      el.addEventListener("scrollend", settle)
      return () => el.removeEventListener("scrollend", settle)
    }
    // Older Safari: call it rest when nothing has moved for a moment.
    let quiet = 0
    const wait = () => {
      clearTimeout(quiet)
      quiet = window.setTimeout(settle, 180)
    }
    el.addEventListener("scroll", wait)
    return () => (clearTimeout(quiet), el.removeEventListener("scroll", wait))
  }, [onIndex])
  return (
    <main ref={ref} className="claim-steps min-h-0 flex-1">
      {steps.map((step, i) => (
        <div key={i} inert={i !== index} className="px-6 pt-10 pb-10">
          {step}
        </div>
      ))}
    </main>
  )
}

/** The logo, and one quiet link, on green. */
export function ClaimHeader({ action }: { action?: { label: string; to: string } }) {
  return (
    <>
      <span className="[&>*]:text-primary-foreground">
        <Logo />
      </span>
      {action && (
        <Link to={action.to} className="-mr-2 rounded-lg px-2 py-2 text-body font-semibold">
          {action.label}
        </Link>
      )}
    </>
  )
}

/** The way back, and how far along the steps are, on green. */
export function ClaimProgress({ onBack, step, of }: { onBack: () => void; step: number; of: number }) {
  return (
    <>
      <button type="button" onClick={onBack} aria-label="Tillbaka" className="-ml-3 flex size-11 items-center justify-center rounded-full transition-[scale] active:scale-90">
        <ChevronLeft className="size-6" strokeWidth={2.5} />
      </button>
      <div role="progressbar" aria-label="Så långt har du kommit" aria-valuemin={0} aria-valuemax={of} aria-valuenow={step} className="mr-8 h-1.5 flex-1 overflow-hidden rounded-full bg-white/25">
        <div className="h-full rounded-full bg-white transition-[width] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]" style={{ width: `${(step / of) * 100}%` }} />
      </div>
    </>
  )
}

/** The headline over the ticket, on green. */
export function ClaimHeadline({ children }: { children: ReactNode }) {
  return <h1 className="mb-10 text-title">{children}</h1>
}

/** One question, with the reason we ask before anything to fill in. */
export function Question({ title, reason, children }: { title: string; reason: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-title">{title}</h2>
      <p className="mt-3 text-body text-muted-foreground">{reason}</p>
      <div className="mt-8 space-y-3">{children}</div>
    </section>
  )
}
