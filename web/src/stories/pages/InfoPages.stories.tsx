import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { QueryClientProvider } from "@tanstack/react-query"
import { MemoryRouter, Route, Routes } from "react-router"
import { AboutPage } from "@/pages/AboutPage"
import { AdminDataPage } from "@/pages/AdminDataPage"
import { AdminPage } from "@/pages/AdminPage"
import { AnswerPage } from "@/pages/AnswerPage"
import { CookiePage } from "@/pages/CookiePage"
import { HomePage } from "@/pages/HomePage"
import { NotFoundPage } from "@/pages/NotFoundPage"
import { PosterPage } from "@/pages/PosterPage"
import { PrivacyPage } from "@/pages/PrivacyPage"
import { RankingPage } from "@/pages/RankingPage"
import { TermsPage } from "@/pages/TermsPage"
import { sampleTrains } from "../fixtures/dayTrains"
import { storyClient } from "../mocks/client"
import { Phone } from "../Phone"

/** Every page of the site, linked to each other as on tagstrul.se. The trains and the numbers are made up. */
function Site({ path, frame = true }: { path: string; frame?: boolean }) {
  const [client] = useState(storyClient)
  const pages = (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<HomePage key="home" source={sampleTrains} entry="google" />} />
          <Route path="/stracka" element={<RankingPage />} />
          <Route path="/stracka/:route" element={<HomePage key="route" source={sampleTrains} entry="route" />} />
          <Route path="/ersattning" element={<AnswerPage />} />
          <Route path="/om" element={<AboutPage />} />
          <Route path="/integritet" element={<PrivacyPage />} />
          <Route path="/villkor" element={<TermsPage />} />
          <Route path="/cookies" element={<CookiePage />} />
          <Route path="/poster" element={<PosterPage source={sampleTrains} />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/admin/data" element={<AdminDataPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
  return frame ? <Phone>{pages}</Phone> : pages
}

const meta = {
  title: "Sidor/Alla sidor",
  component: Site,
  argTypes: { path: { table: { disable: true } }, frame: { table: { disable: true } } },
} satisfies Meta<typeof Site>

export default meta
type Story = StoryObj<typeof meta>
const wide = { layout: "fullscreen" }

export const Stracka: Story = { name: "En sträcka", args: { path: "/stracka/uppsala-c-till-stockholm-c" } }
export const StrackaBred: Story = { name: "En sträcka, hela skärmens bredd", args: { path: "/stracka/uppsala-c-till-stockholm-c", frame: false }, parameters: wide }
export const Strackor: Story = { name: "Oftast sena", args: { path: "/stracka" } }
export const Ersattning: Story = { name: "Så mycket får du", args: { path: "/ersattning" } }
export const OmOss: Story = { name: "Om oss", args: { path: "/om" } }
export const Villkor: Story = { args: { path: "/villkor" } }
export const FinnsInte: Story = { name: "Sidan finns inte", args: { path: "/finns-inte" } }
export const Affisch: Story = { args: { path: "/poster", frame: false }, parameters: wide }
export const Admin: Story = { args: { path: "/admin", frame: false }, parameters: wide }
export const AdminTagdata: Story = { name: "Admin, tågdata", args: { path: "/admin/data", frame: false }, parameters: wide }
