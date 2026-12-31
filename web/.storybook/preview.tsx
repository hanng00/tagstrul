import type { Preview } from "@storybook/react-vite"
import { HelmetProvider } from "react-helmet-async"
import { installFakeApi } from "../src/stories/mocks/fetch"
import "../src/index.css"
import "./preview.css"

// Every request the pages make is answered in src/stories/mocks.
installFakeApi()

const preview: Preview = {
  parameters: {
    layout: "centered",
    backgrounds: { disable: true },
    controls: { expanded: true },
  },
  decorators: [
    (Story) => (
      <HelmetProvider>
        <Story />
      </HelmetProvider>
    ),
  ],
}

export default preview
