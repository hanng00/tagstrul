import type { ReactNode } from "react"
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { usePhoneContainer } from "../phone-context"

/**
 * A drawer from the bottom, for changing one thing (a departure, which card) without leaving
 * the screen. Opens inside the phone frame in Storybook.
 */
export function Sheet({ title, description, onClose, children }: { title: string; description?: string; onClose: () => void; children: ReactNode }) {
  const container = usePhoneContainer()
  return (
    <Drawer open onOpenChange={(open) => !open && onClose()} container={container}>
      <DrawerContent className="max-h-[92%] bg-background">
        <DrawerHeader className="text-left group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
          <DrawerTitle className="text-xl font-extrabold tracking-tight">{title}</DrawerTitle>
          <DrawerDescription className={description ? "text-[15px]" : "sr-only"}>{description ?? title}</DrawerDescription>
        </DrawerHeader>
        <div className="space-y-5 overflow-y-auto px-4 pb-6">{children}</div>
      </DrawerContent>
    </Drawer>
  )
}

/** A label over a control, inside a Sheet. */
export function SheetField({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-[13px] font-medium text-muted-foreground">{label}</p>
      {children}
      {hint && <p className="mt-2 text-[13px] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  )
}
