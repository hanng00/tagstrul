import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { QueryClientProvider } from "@tanstack/react-query"
import { MemoryRouter, Route, Routes } from "react-router"
import { AboutPage } from "@/pages/AboutPage"
import { BlogIndexPage } from "@/pages/BlogIndexPage"
import { BlogPostPage } from "@/pages/BlogPostPage"
import { CookiePage } from "@/pages/CookiePage"
import { PrivacyPage } from "@/pages/PrivacyPage"
import { RouteIndexPage } from "@/pages/RouteIndexPage"
import { RoutePage } from "@/pages/RoutePage"
import { TermsPage } from "@/pages/TermsPage"
import { Phone } from "../harness"
import { storyClient } from "../mocks/client"

/** The pages to read, linked to each other as on the site. The trains are made up. */
function InfoPages({ path, frame = true }: { path: string; frame?: boolean }) {
  const [client] = useState(() => storyClient({ signedIn: false }))
  const pages = (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/om" element={<AboutPage />} />
          <Route path="/integritet" element={<PrivacyPage />} />
          <Route path="/villkor" element={<TermsPage />} />
          <Route path="/cookies" element={<CookiePage />} />
          <Route path="/stracka" element={<RouteIndexPage />} />
          <Route path="/stracka/:route" element={<RoutePage />} />
          <Route path="/blogg" element={<BlogIndexPage />} />
          <Route path="/blogg/:slug" element={<BlogPostPage />} />
          <Route path="*" element={<p className="p-8 text-center text-[15px]">Härifrån går länken till startsidan. Den finns under Sidor / Startsidan.</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
  return frame ? <Phone>{pages}</Phone> : pages
}

const meta = {
  title: "Sidor/Sidor att läsa",
  component: InfoPages,
  argTypes: { path: { table: { disable: true } }, frame: { table: { disable: true } } },
} satisfies Meta<typeof InfoPages>

export default meta
type Story = StoryObj<typeof meta>

export const Stracka: Story = { name: "En sträcka", args: { path: "/stracka/stockholm-c-till-uppsala-c" } }
export const StrackaBred: Story = { name: "En sträcka, hela skärmens bredd", args: { path: "/stracka/stockholm-c-till-uppsala-c", frame: false }, parameters: { layout: "fullscreen" } }
export const Strackor: Story = { name: "Alla sträckor", args: { path: "/stracka" } }
export const Guide: Story = { name: "En guide", args: { path: "/blogg/hur-mycket-ersattning-forsening" } }
export const OmOss: Story = { name: "Om oss", args: { path: "/om" } }
