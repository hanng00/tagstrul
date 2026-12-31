import type { ReactNode } from "react"

/** A phone-sized screen. `transform` makes it the frame for `position: fixed`, instead of the browser window. */
export function Phone({ children }: { children: ReactNode }) {
  return (
    <div data-phone className="relative h-[844px] w-[390px] shrink-0 overflow-hidden rounded-[2.75rem] border-[10px] border-foreground bg-background" style={{ transform: "translateZ(0)" }}>
      <div className="h-full overflow-y-auto overscroll-contain">{children}</div>
    </div>
  )
}
