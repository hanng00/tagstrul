import { addons } from "storybook/manager-api"
import { create } from "storybook/theming"

// Controls on the right, so a whole phone fits on the canvas.
addons.setConfig({
  panelPosition: "right",
  theme: create({
    base: "light",
    brandTitle: "Tågstrul",
    colorPrimary: "#1f5d45",
    colorSecondary: "#1f5d45",
    appBg: "#f4f5f2",
    appContentBg: "#f4f5f2",
    fontBase: '"Hanken Grotesk Variable", system-ui, sans-serif',
  }),
})
