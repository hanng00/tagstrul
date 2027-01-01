import type { Meta, StoryObj } from "@storybook/react-vite"

const meta = {
  title: "Designsystem/Grunder",
  parameters: { layout: "padded" },
} satisfies Meta

export default meta

const colors = [
  { token: "background", use: "Mjukt benvitt, överallt" },
  { token: "card", use: "Ljusare: det du skriver i och det som öppnas" },
  { token: "foreground", use: "Text" },
  { token: "muted-foreground", use: "Grått: inget att göra" },
  { token: "muted", use: "Dagar, fält och tysta knappar" },
  { token: "border", use: "Linjer" },
  { token: "primary", use: "Grönt: dina pengar, huvudknappen" },
  { token: "primary-soft", use: "Pengar som går att hämta eller är på väg" },
  { token: "late", use: "Varmt: förseningen, inget annat" },
]

/** Nine colours, each with one meaning. They follow the phone's light or dark setting. */
export const Farger: StoryObj<typeof meta> = {
  name: "Färger",
  render: () => (
    <div className="grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
      {colors.map((c) => (
        <div key={c.token}>
          <div className="h-20 rounded-2xl border" style={{ background: `var(--${c.token})` }} />
          <p className="mt-2 font-semibold">{c.token}</p>
          <p className="t-small t-quiet">{c.use}</p>
        </div>
      ))}
    </div>
  ),
}
