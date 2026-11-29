/** Who handles a claim for a delayed train. Mirrors backend/src/domain/claims.ts. */
export interface ClaimProvider {
  id: "sj" | "malardalstrafik" | "ul"
  name: string
  /** Possessive form, e.g. "SJ:s" */
  possessive: string
  termsUrl: string
  manualClaimUrl: string
  manualClaimLabel: string
}

const SJ: ClaimProvider = {
  id: "sj",
  name: "SJ",
  possessive: "SJ:s",
  termsUrl: "https://www.sj.se/om-sj/regler-och-villkor/rattigheter-vid-forsening#Ers%C3%A4ttning_vid_f%C3%B6rsening",
  manualClaimUrl: "https://www.sj.se/kundservice/forseningsersattning",
  manualClaimLabel: "SJ.se",
}

const MALARDALSTRAFIK: ClaimProvider = {
  id: "malardalstrafik",
  name: "Mälardalstrafik",
  possessive: "Mälardalstrafiks",
  termsUrl: "https://www.malardalstrafik.se/kundservice/ersaettning-vid-foersening/",
  manualClaimUrl: "https://evf-regionsormland.preciocloudapp.net/trains/evf",
  manualClaimLabel: "Mälardalstrafiks ansökan",
}

/** UL takes claims for SL pendeltåg between Uppsala and Arlanda, where UL's fares apply. */
const UL: ClaimProvider = {
  id: "ul",
  name: "UL",
  possessive: "UL:s",
  termsUrl: "https://www.ul.se/kundservice/forseningsersattning/",
  manualClaimUrl: "https://www.ul.se/kundservice/forseningsersattning/formular-forseningsersattning/",
  manualClaimLabel: "UL:s ansökan",
}

/**
 * Mälartåg trains (UL's Uppsala lines included) are claimed with Mälardalstrafik,
 * SL pendeltåg between Uppsala and Arlanda with UL, and everything else with SJ.
 */
export function claimProviderFor(operator: string | undefined): ClaimProvider {
  if (operator === "malartag") return MALARDALSTRAFIK
  if (operator === "sl") return UL
  return SJ
}
