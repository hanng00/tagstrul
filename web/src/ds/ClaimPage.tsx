import type { ReactNode } from "react"
import { Link } from "react-router"
import { ChevronLeft } from "lucide-react"
import { Logo } from "@/components/Logo"
import { cn } from "@/lib/utils"

/**
 * A page where money is claimed: green on top with the ticket on it, the one action in a
 * green bar at the bottom. The same frame for the start page and every question.
 */
export function ClaimPage({ header, top, children, action }: { header: ReactNode; top: ReactNode; children?: ReactNode; action: ReactNode }) {
  return (
    <div className="claim-page mx-auto flex min-h-svh w-full max-w-xl flex-col bg-background">
      <div className={cn("bg-primary text-primary-foreground", children ? "sticky top-0 z-20 rounded-b-4xl" : "flex flex-1 flex-col")}>
        <header className="claim-header flex h-16 items-center justify-between px-5">{header}</header>
        <div className={cn("px-5 pb-6", !children && "flex flex-1 flex-col justify-center")}>{top}</div>
      </div>
      {children && <main className="flex-1 px-6 pt-8 pb-8">{children}</main>}
      <div className={cn("claim-action sticky bottom-0 z-30 bg-primary px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]", children && "rounded-t-4xl pt-5")}>{action}</div>
    </div>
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
        <Link to={action.to} className="-mr-2 rounded-lg px-2 py-2 text-body font-bold">
          {action.label}
        </Link>
      )}
    </>
  )
}

/** The way back, and how far along the questions are, on green. */
export function ClaimProgress({ back, step, of }: { back: { label: string; to: string }; step: number; of: number }) {
  return (
    <>
      <Link to={back.to} className="-ml-2 inline-flex items-center gap-1 rounded-lg px-1 py-2 text-body font-bold">
        <ChevronLeft className="size-5" strokeWidth={2.5} /> {back.label}
      </Link>
      <span className="text-body font-bold tabular-nums">
        {step} av {of}
      </span>
    </>
  )
}

/** The headline over the ticket, on green. */
export function ClaimHeadline({ children }: { children: ReactNode }) {
  return <h1 className="claim-headline mb-7 text-title">{children}</h1>
}

/** One question, big, with the reason we ask before anything to fill in. */
export function Question({ title, reason, children }: { title: string; reason: string; children: ReactNode }) {
  return (
    <section>
      <h1 className="text-title">{title}</h1>
      <p className="mt-3 text-lead text-muted-foreground">{reason}</p>
      <div className="mt-7 space-y-4 [&_label]:scroll-my-28">{children}</div>
    </section>
  )
}
