import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { AppStory, Phone } from "../harness"
import { resetFakeAuth } from "../mocks/auth"

/**
 * A new user, from Logga in to Hem: e-post, the code (any code works), then Kom igång on one
 * screen, the commute, the Movingo card and Swish, and one button. Hem then says what
 * happens next. With a tip's link the commute is already filled in (see Bjud in), and from
 * the start page with ?fran=…&till=….
 */
function NewUser({ path }: { path: string }) {
  useState(resetFakeAuth)
  return (
    <Phone label="Logga in → Kom igång → Hem">
      <AppStory
        path={path}
        signedOut
        data={{ scenario: "newUser", profile: { firstName: "", lastName: "", email: "", phone: "", swishPhone: "", personalNumber: "", onboardingComplete: false } }}
      />
    </Phone>
  )
}

const meta = {
  title: "Dagens app/Kom igång",
  component: NewUser,
  parameters: { layout: "centered" },
  argTypes: { path: { table: { disable: true } } },
} satisfies Meta<typeof NewUser>

export default meta

export const NyAnvandare: StoryObj<typeof meta> = { name: "Ny användare", args: { path: "/login" } }

export const FranStartsidan: StoryObj<typeof meta> = {
  name: "Från startsidan, sträckan vald",
  args: { path: "/login?fran=Västerås C&till=Stockholm C" },
}
