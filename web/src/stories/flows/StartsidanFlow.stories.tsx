import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { MemoryRouter, Route, Routes } from "react-router"
import { QueryClientProvider } from "@tanstack/react-query"
import { LandingPage } from "@/pages/LandingPage"
import AppSection from "@/screens/routes"
import { LoginScreen } from "@/screens/LoginScreen"
import { StartScreen } from "@/screens/StartScreen"
import { Phone } from "../harness"
import { resetFakeAuth } from "../mocks/auth"
import { storyClient } from "../mocks/client"
import { resetDb } from "../mocks/db"

/**
 * The start page. Above the fold, the common commutes roll by with what their trains have
 * paid, each with a button that starts watching that one: Logga in, then Kom igång with the
 * route filled in. In Storybook every route shows the same numbers.
 */
function Startsidan() {
  const [client] = useState(() => {
    resetFakeAuth()
    resetDb({ scenario: "newUser", profile: { firstName: "", lastName: "", email: "", phone: "", swishPhone: "", personalNumber: "", onboardingComplete: false } })
    return storyClient({ signedIn: false })
  })
  return (
    <Phone label="Startsidan → Logga in → Kom igång">
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={["/"]}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginScreen />} />
            <Route path="/onboarding" element={<StartScreen />} />
            <Route path="/app/*" element={<AppSection />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </Phone>
  )
}

const meta = {
  title: "Dagens app/Startsidan",
  component: Startsidan,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Startsidan>

export default meta

export const Startsida: StoryObj<typeof meta> = { name: "Startsidan" }
