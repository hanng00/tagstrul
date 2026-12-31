# Tågstrul web

React, Vite and Tailwind. Everything you see is built from one design system.

- `src/ds`: the design system. Screens use only these components, and have no class strings of their own.
- `src/features/days`: the app, which is also the start page (`src/pages/StartPage.tsx`). Its parts are in `src/ds/day`.
- `src/screens`: the app before it, no longer on the site and only in Storybook (Hem, Kräv ersättning, Pengar, Pendlingar, Profil), plus Logga in and Kom igång. `src/screens/routes.tsx` lists every app screen.
- `src/pages`: the pages outside the app: a line's page, Om oss, the blog and the legal pages.

```bash
bun install
bun run dev         # the app
bun run storybook   # every flow, clickable, on a fake backend: http://localhost:6006
```

Storybook runs the app's real routes and screens (`src/stories/harness.tsx`), so a change to a screen shows up in its flow. The design system's rules are under *Designsystem › Principer*.
