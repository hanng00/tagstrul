import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleAlert, CircleCheck, CircleX, Info, Loader2 } from "lucide-react"

/** Short confirmations at the bottom of the screen ("Sparat", "Kortet är borttaget"). */
const Toaster = (props: ToasterProps) => (
  <Sonner
    theme="light"
    className="toaster group"
    icons={{
      success: <CircleCheck className="size-4" />,
      info: <Info className="size-4" />,
      warning: <CircleAlert className="size-4" />,
      error: <CircleX className="size-4" />,
      loading: <Loader2 className="size-4 animate-spin" />,
    }}
    style={
      {
        "--normal-bg": "var(--popover)",
        "--normal-text": "var(--popover-foreground)",
        "--normal-border": "var(--border)",
        "--border-radius": "var(--radius)",
      } as React.CSSProperties
    }
    toastOptions={{ classNames: { toast: "cn-toast" } }}
    {...props}
  />
)

export { Toaster }
