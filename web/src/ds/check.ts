import { getPhoneDigits } from "@/components/ui-extended/phone-utils"

export type Kind = "text" | "tel" | "email" | "number" | "time"

/** Checks a value of the given kind; returns the error line, or null. */
export function checkValue(kind: Kind, v: string): string | null {
  if (kind === "tel" && getPhoneDigits(v).length < 10) return "Ett mobilnummer, t.ex. 070-123 45 67"
  if (kind === "email" && !/^\S+@\S+\.\S+$/.test(v.trim())) return "En e-postadress, t.ex. namn@exempel.se"
  if (kind === "number" && !(Number(v.replace(/\s/g, "")) > 0)) return "Ett belopp större än noll"
  return null
}

