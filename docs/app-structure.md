# Tågstrul: pages and flows

## What people come for

1. **Get money for a late train.** The reason Tågstrul exists.
2. **Know that the money came.**
3. **Find out what a late train is worth**, before they trust us with anything.

## Four kinds of page

| Page | Answers | Leads with |
|---|---|---|
| `/`, and `/stracka/:route` for each line | What can I get? | the amount for the line, then the days |
| `/ersattning` | How much do I get? | the amount for their own card |
| `/stracka` | Which trains are late most often? | the worst line, then all of them |
| `/om` | Can I trust you? | who made it, and why we ask for what we ask for |

Terms, privacy and cookies share one page to read. `/poster` is an A4 to print. `/admin` and `/admin/data` need an admin login.

A line's page is the app opened on that line, so a visitor from Google and one who scanned a poster can start at once.

## One app, four ways in

```mermaid
flowchart LR
    G(["Google"]) --> D
    P(["Poster: the line is chosen"]) --> D
    T(["Tip: the train is chosen"]) --> D
    N(["Notification"]) --> Q["Did you take this train?"] --> D
    D["Pick a day, tap your train"] --> E["Email"] --> W["Who gets the money"] --> C["Movingo card"] --> S["Sent"]
    D -- "signed in, card saved" --> S
    S --> M["Has it come?"]
```

Each ask has its reason beside it, and the amount stays in view. The Movingo number is the hardest thing to find, so it comes last.

## Two sums

- **Up to**: the best late rush-hour train each way, every weekday in the last 30 days, on that line's card.
- **A daily commuter**: an average trip's payout times 42 trips. `/stracka` and the lines' own pages count it the same way.

A cancelled train counts by when the next one arrived, in both.

## Old addresses

`/ny`, `/login`, `/onboarding`, `/app/*` and `/blogg/*` still lead somewhere, because notifications, bookmarks and search results keep them for a long time. The rules are in `web/src/lib/old-links.ts`.
