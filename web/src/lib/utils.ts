import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// Our own text sizes, so `text-lead text-primary` is read as a size and a colour, not two colours.
const twMerge = extendTailwindMerge({ extend: { theme: { text: ["display", "title", "lead", "body"] } } })

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
