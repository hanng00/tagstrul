/**
 * The worst train and the rest, per commute: trains 20+ min late or cancelled, 30 Nov–29 Dec
 * 2026, in the rush hour of that direction (06–09 towards Stockholm, 15–18:30 from it).
 * Copied from /public/route-stats, for the design. When this is built for real the numbers
 * come live from the same endpoint.
 */
export interface Trouble {
  from: string
  to: string
  time: string
  times: number
  others: number
}

export const TROUBLE: Trouble[] = [
  { from: "Stockholm C", to: "Uppsala C", time: "17:11", times: 4, others: 36 },
  { from: "Uppsala C", to: "Stockholm C", time: "07:51", times: 4, others: 26 },
  { from: "Stockholm C", to: "Enköping", time: "16:07", times: 3, others: 8 },
  { from: "Enköping", to: "Stockholm C", time: "07:35", times: 1, others: 3 },
  { from: "Stockholm C", to: "Västerås C", time: "16:07", times: 3, others: 10 },
  { from: "Västerås C", to: "Stockholm C", time: "08:48", times: 2, others: 4 },
  { from: "Stockholm C", to: "Eskilstuna C", time: "16:22", times: 3, others: 7 },
  { from: "Eskilstuna C", to: "Stockholm C", time: "06:57", times: 4, others: 14 },
]
