import { MemoryRouter, Route, Routes } from "react-router"
import { HomePage } from "@/pages/HomePage"
import type { Entry } from "@/features/days/state"
import { sampleTrains } from "../fixtures/dayTrains"
import { Phone } from "../Phone"

/** The new app from one way in, clickable from start to finish. The trains are made up. */
export function DayFlow({ entry, frame = true, gifts }: { entry: Entry; frame?: boolean; gifts?: boolean }) {
  const app = (
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<HomePage source={sampleTrains} entry={entry} gifts={gifts} />} />
        <Route path="*" element={<p className="p-8 text-center text-[15px]">Den här sidan finns under Sidor / Alla sidor. Starta om storyn för att börja om.</p>} />
      </Routes>
    </MemoryRouter>
  )
  return frame ? <Phone>{app}</Phone> : app
}
