import { MemoryRouter, Route, Routes } from "react-router"
import { Toaster } from "@/components/ui/sonner"
import { CardPriceQuestion } from "./CardPriceQuestion"
import { TicketStart } from "./TicketStart"

/**
 * Step 1 of the bold look: the start page's ticket and one claim question, on the shared
 * design system. The train counts are real (30 Nov–29 Dec 2026); the two trains being claimed
 * are made up. Picking your trains and the other questions come in step 2.
 */
export function Biljetten({ path = "/", route, price }: { path?: string; route?: number; price?: string }) {
  return (
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/krav" element={<CardPriceQuestion initialPrice={price} />} />
        <Route path="*" element={<TicketStart initial={route} />} />
      </Routes>
      <Toaster position="top-center" />
    </MemoryRouter>
  )
}
