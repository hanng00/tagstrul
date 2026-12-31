# Tågstrul web

React, Vite and Tailwind. Every page is built from one design system.

- `src/ds/day`: the design system. The colours are at the top of `day.css` and follow the phone's light or dark setting.
- `src/features/days`: the app, which is also the start page and every line's page.
- `src/pages`: the pages. `src/App.tsx` lists their addresses, and `src/lib/old-links.ts` leads old ones to where they are now.
- `src/components/InfoPage.tsx`: the frame around every page to read.

```bash
bun install
bun run dev         # the site
bun run storybook   # every flow and page, clickable, on made-up trains: http://localhost:6006
```

The rules behind the design are under *Designsystem › Principer* in Storybook. How the pages fit together is in `docs/app-structure.md`.
