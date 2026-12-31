import { addons } from "storybook/manager-api"
import { create } from "storybook/theming"

// Controls on the right, so a whole phone fits on the canvas.
addons.setConfig({
  panelPosition: "right",
  theme: create({
    base: "light",
    brandTitle: "Tågstrul",
    colorPrimary: "#1f6b4c",
    colorSecondary: "#1f6b4c",
    appBg: "#ffffff",
    appContentBg: "#ffffff",
    fontBase: '"Hanken Grotesk Variable", system-ui, sans-serif',
  }),
})
