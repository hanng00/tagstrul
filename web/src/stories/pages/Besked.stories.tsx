import type { Meta, StoryObj } from "@storybook/react-vite"
import { MemoryRouter } from "react-router"
import { CookieConsentBanner } from "@/components/CookieConsentBanner"
import { ErrorBoundary } from "@/components/ErrorBoundary"
import { Loading } from "@/components/Message"
import { HomePage } from "@/pages/HomePage"
import { sampleTrains } from "../fixtures/dayTrains"
import { Phone } from "../Phone"

/** What shows for a moment, or when something breaks. */
const meta = {
  title: "Sidor/Besked",
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Phone>
          <Story />
        </Phone>
      </MemoryRouter>
    ),
  ],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

function Broken(): never {
  throw new Error("Så här ser det ut när något går sönder")
}

export const Laddar: Story = { render: () => <Loading /> }
export const Fel: Story = { name: "Något gick fel", render: () => <ErrorBoundary><Broken /></ErrorBoundary> }
export const Cookies: Story = {
  render: () => {
    localStorage.clear()
    return (
      <>
        <HomePage source={sampleTrains} entry="google" />
        <div className="global-banners">
          <CookieConsentBanner />
        </div>
      </>
    )
  },
}
