import { useEffect, useRef, type ReactNode } from "react"
import { Link } from "react-router"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Logo } from "@/components/Logo"
import { TrainLoader } from "@/components/ui/train-loader"
import { cn } from "@/lib/utils"

/** A screen's body: side padding and the vertical rhythm between sections. */
export function Screen({ children }: { children: ReactNode }) {
  return <div className="app-padding flex flex-1 flex-col pb-4">{children}</div>
}

/** The top of a tab: its name and one line on what it's for. */
export function TabHeader({ title, lead, action }: { title: string; lead?: ReactNode; action?: ReactNode }) {
  return (
    <header className="app-padding flex items-start justify-between gap-3 pt-8">
      <div className="min-w-0">
        <h1 className="text-[34px] leading-[1.1] font-extrabold tracking-tight">{title}</h1>
        {lead && <p className="mt-2 text-[17px] leading-snug text-muted-foreground">{lead}</p>}
      </div>
      {action}
    </header>
  )
}

/**
 * The top of a sub-screen: "‹ Hem" above the title, so the way back is always named. The
 * title matches the link that opened the screen.
 */
export function BackHeader({ parent, to, title, lead }: { parent: string; to: string; title: ReactNode; lead?: ReactNode }) {
  return (
    <header className="app-padding pt-5">
      <Link to={to} className="-ml-1 inline-flex items-center text-[15px] text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-5" /> {parent}
      </Link>
      <h1 className="mt-2 text-[30px] leading-[1.1] font-extrabold tracking-tight">{title}</h1>
      {lead && <p className="mt-2 text-[17px] leading-snug text-muted-foreground">{lead}</p>}
    </header>
  )
}

/**
 * The status line at the top of Hem: today's date, then one sentence on where things stand.
 * `icon` for the calm "Allt krävt." state.
 */
export function Hero({ eyebrow, title, lead, icon, action }: { eyebrow?: string; title: ReactNode; lead?: ReactNode; icon?: ReactNode; action?: ReactNode }) {
  return (
    <header className="app-padding pt-8">
      <div className="flex items-start justify-between gap-3">
        {eyebrow && <p className="text-[15px] text-muted-foreground first-letter:uppercase">{eyebrow}</p>}
        {action}
      </div>
      {icon && (
        <span className="animate-scale-in mt-4 flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">{icon}</span>
      )}
      <h1 className={cn("text-[34px] leading-[1.1] font-extrabold tracking-tight", icon ? "mt-4" : "mt-1")}>{title}</h1>
      {lead && <p className="mt-2 text-[17px] leading-snug text-muted-foreground">{lead}</p>}
    </header>
  )
}

/** The header of a section: title, an optional count, and "Visa mer ›" to its own screen. */
export function SectionHeader({ title, badge, more }: { title: string; badge?: ReactNode; more?: { to: string; label?: string } }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3 px-1">
      <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight">
        {title}
        {badge}
      </h2>
      {more && (
        <Link to={more.to} className="-mr-1 inline-flex items-center text-[15px] font-semibold text-primary hover:underline">
          {more.label ?? "Visa mer"}
          <ChevronRight className="size-4" />
        </Link>
      )}
    </div>
  )
}

/**
 * One block of a screen: a SectionHeader and the most important content under it. On Hem the
 * sections never move; only what's in them changes. `highlight` scrolls to it and rings it,
 * for when a push opens the app here.
 */
export function Section({
  title,
  badge,
  more,
  highlight,
  children,
}: {
  title: string
  badge?: ReactNode
  more?: { to: string; label?: string }
  highlight?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!highlight) return
    // Wait for the screen to finish loading so the section doesn't move after we scroll.
    const t = setTimeout(() => ref.current?.scrollIntoView({ block: "start", behavior: "smooth" }), 350)
    return () => clearTimeout(t)
  }, [highlight])
  return (
    <section ref={ref} aria-label={title} className="mt-8 scroll-mt-4 first:mt-6">
      <SectionHeader title={title} badge={badge} more={more} />
      <div className={cn("rounded-2xl", highlight && "section-highlight")}>{children}</div>
    </section>
  )
}

/** Nothing to show yet, said plainly, with what happens next. */
export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-card px-5 py-6">
      {icon && <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary">{icon}</span>}
      <p className="text-[17px] font-semibold">{title}</p>
      {children && <p className="mt-1 text-[15px] leading-snug text-muted-foreground">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/** Blocks inside a section, with the standard gap between them. */
export function Stack({ children }: { children: ReactNode }) {
  return <div className="space-y-3">{children}</div>
}

/** While a screen's data loads: the train, centred. */
export function Loading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <TrainLoader size="md" />
    </div>
  )
}

/**
 * The top of a page outside the app (the invite link, login, Kom igång): the logo, and one
 * quiet action on the right, or "‹ Back" on the left.
 */
export function PublicHeader({ action, back }: { action?: { label: string; to: string }; back?: { label: string; to: string } }) {
  return (
    <header className="app-padding flex h-16 items-center justify-between">
      {back ? (
        <Link to={back.to} className="-ml-1 inline-flex items-center text-[15px] text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-5" /> {back.label}
        </Link>
      ) : (
        <Logo size="small" />
      )}
      {action && (
        <Link to={action.to} className="-mr-2 rounded-lg px-2 py-1.5 text-[15px] font-semibold text-primary hover:bg-muted">
          {action.label}
        </Link>
      )}
    </header>
  )
}

/** A page outside the app (the start page, a line's page, Om oss): one centred column. */
export function Page({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex min-h-svh w-full max-w-xl flex-col bg-background">{children}</div>
}

const FOOTER_LINKS = [
  { label: "Om oss", to: "/om" },
  { label: "Sträckor", to: "/stracka" },
  { label: "Blogg", to: "/blogg" },
  { label: "Integritet", to: "/integritet" },
  { label: "Villkor", to: "/villkor" },
  { label: "Cookies", to: "/cookies" },
]

/** The bottom of a page outside the app: the logo and the small links. */
export function PublicFooter({ links = FOOTER_LINKS }: { links?: { label: string; to: string }[] }) {
  return (
    <footer className="app-padding mt-12 flex flex-col gap-3 border-t border-border py-8">
      <Logo size="small" />
      <nav aria-label="Sidfot" className="flex flex-wrap gap-x-4 gap-y-2">
        {links.map((l) => (
          <Link key={l.to} to={l.to} className="text-[13px] text-muted-foreground hover:text-foreground">
            {l.label}
          </Link>
        ))}
      </nav>
    </footer>
  )
}
