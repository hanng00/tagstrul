import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { MemoryRouter, Route, Routes } from "react-router"
import { QueryClientProvider } from "@tanstack/react-query"
import { Toaster } from "@/components/ui/sonner"
import { Phone } from "../harness"
import { resetFakeAuth } from "../mocks/auth"
import { storyClient } from "../mocks/client"
import { resetDb } from "../mocks/db"
import { ProtoLayout } from "./nav"
import { prototypeScreens } from "./prototypes"
import { LoginScreen } from "./screens/LoginScreen"
import { StartScreen } from "./screens/StartScreen"

/**
 * A new user, from Logga in to Hem: e-post, the code (any code works), then Kom igång on one
 * screen, the commute, the Movingo card and Swish, and one button. Hem then says what
 * happens next. With a tip's link the commute is already filled in (see Bjud in).
 */
function NewUser() {
  const [client] = useState(() => {
    resetFakeAuth()
    resetDb({ scenario: "newUser", profile: { firstName: "", lastName: "", email: "", phone: "", swishPhone: "", personalNumber: "", onboardingComplete: false } })
    return storyClient({ signedIn: false })
  })
  return (
    <Phone label="Logga in → Kom igång → Hem">
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={["/login"]}>
          <Routes>
            <Route path="/login" element={<LoginScreen />} />
            <Route path="/start" element={<StartScreen />} />
            <Route path="/app" element={<ProtoLayout />}>
              {Object.entries(prototypeScreens()).map(([path, el]) =>
                path === "" ? <Route key="index" index element={el} /> : <Route key={path} path={path} element={el} />
              )}
            </Route>
          </Routes>
        </MemoryRouter>
        <Toaster position="bottom-center" />
      </QueryClientProvider>
    </Phone>
  )
}

const meta = {
  title: "Flöden/Kom igång",
  component: NewUser,
  parameters: { layout: "centered" },
} satisfies Meta<typeof NewUser>

export default meta

export const NyAnvandare: StoryObj<typeof meta> = { name: "Ny användare" }
