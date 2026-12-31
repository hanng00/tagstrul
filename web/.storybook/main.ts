import path from "node:path"
import type { StorybookConfig } from "@storybook/react-vite"

/** Where the screens think the API lives. Nothing is there: src/stories/mocks answers instead. */
export const FAKE_API = "https://api.storybook.invalid"

const config: StorybookConfig = {
  stories: ["../src/**/*.mdx", "../src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-docs"],
  framework: { name: "@storybook/react-vite", options: {} },
  staticDirs: ["../public"],
  storySorts: [{ order: ["Introduktion", "Flöden", ["Google", "Affisch", "Tips", "Tillbaka"], "Sidor", "Designsystem", ["Principer", "Grunder", "Dagar", "Komponenter"], "Dagens app", ["Startsidan", "Hem", "Kräv ersättning", "Har du fått pengarna?", "Pendlingar", "Tipsa en kollega", "Bjud in", "Kom igång"]] }],
  core: { disableTelemetry: true },
  // Never let a story reach the real API or analytics, whatever .env says.
  // Login uses a stand-in for Cognito (src/stories/mocks/auth.ts).
  viteFinal: async (config) => ({
    ...config,
    resolve: {
      ...config.resolve,
      alias: [
        { find: /^@\/lib\/auth$/, replacement: path.resolve(import.meta.dirname, "../src/stories/mocks/auth.ts") },
        { find: "@", replacement: path.resolve(import.meta.dirname, "../src") },
      ],
    },
    define: {
      ...config.define,
      "import.meta.env.VITE_API_URL": JSON.stringify(FAKE_API),
      "import.meta.env.VITE_POSTHOG_KEY": JSON.stringify(""),
    },
  }),
}

export default config
