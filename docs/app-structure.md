# Tågstrul: structure, hierarchy and flows

A first-principles pass on how the app is put together, so screens stop appearing "out of nowhere".

## What people come for

Ranked by how often it happens and how much it matters at that moment:

1. **Get money for a late train.** Time-bound (claim deadlines), the reason the app exists.
2. **Know the money arrived.** Closing the loop. Rare, but it's the moment of payoff.
3. **Trust that we're watching.** "Did my train count? Did you see yesterday?"
4. **Set up and maintain.** Commutes, departures, Movingo cards, Swish. Rare.
5. **Tell a colleague.** Occasional, triggered by a late train.

Each job has a home: 1–3 live on **Hem**, 4 on **Pendlingar** and **Profil**, and 5 hangs off a late train.

## Rules

1. **Hem is a fixed stack of snippets.** The order never changes; only what's inside each snippet does. Nothing is inserted between snippets when there's news.
2. **One snippet pattern.** `Rubrik | Visa mer ›` and then the single most important content. "Visa mer" opens a screen with **the same name** as the header.
3. **A question lives in its domain.** "Har du fått 170 kr?" is about money, so it's the first item inside **Pengar**, not its own section. The Pengar header gets a count badge while a question is waiting.
4. **Sub-screens say where they came from.** `‹ Hem` above a title that matches the link you tapped. Back always returns to that parent.
5. **Each tab has its own stack.** A link from Hem into a commute pushes onto Hem's stack (`‹ Hem`). The tab bar stays and the active tab stays lit.
6. **Pushes open the place the content already lives**, scrolled to it and highlighted. They never open a screen that exists only for the push.
7. **Drawers are for editing one thing** (a departure, which card). Screens are for reading lists.

## 1. Hierarchy

```mermaid
flowchart TD
    App(["Tågstrul"]) --> Hem["Hem (tab)"]
    App --> Pend["Pendlingar (tab)"]
    App --> Prof["Profil (tab)"]

    Hem --> Krav["Kräv ersättning"]
    Krav --> Skickat["Skickat"]
    Krav -.-> KortLada[/"Välj kort (drawer)"/]
    Hem --> Pengar["Pengar"]
    Hem --> Veckan["Dina tåg"]
    Veckan --> Resor["Pendling (‹ Dina tåg)"]
    Resor -.-> Resa[/"Resa (drawer)"/]

    Pend --> PendDetalj["Pendling (‹ Pendlingar)"]
    PendDetalj -.-> Resa
    Pend -.-> Avgang[/"Avgång (drawer)"/]
    Pend -.-> NyPend[/"Ny pendling (drawer)"/]

    Prof -.-> Kort[/"Movingo-kort (drawer)"/]
    Prof --> Uppg["Dina uppgifter (redigeras på plats)"]
    Prof --> Tipsa["Tipsa en kollega"]
```

Solid arrows are screens (slide in from the right, `‹ Parent`). Dotted arrows are drawers (slide up).

## 2. Hem, snippet by snippet

```mermaid
flowchart TD
    subgraph Hem["Hem: same order every time"]
        direction TB
        H1["<b>Att kräva</b><br/>3 resor, 297 kr<br/>or: Allt krävt + since when"]
        H2["<b>Pengar</b> ● 1 | Visa mer ›<br/>Har du fått 170 kr? [Ja] [Annat] [Nej]<br/>Fått tillbaka 340 kr · 1 krav väntar ~85 kr"]
        H3["<b>Dina tåg</b> | Visa mer ›<br/>Mina / Alla avgångar, 4 dagar"]
        H1 --> H2 --> H3
    end
    H1 -- "Kräv" --> Krav["Kräv ersättning"]
    H2 -- "Visa mer" --> Pengar["Pengar<br/>Behöver ditt svar · Hos tågbolaget · Klart"]
    H3 -- "Visa mer" --> DT["Dina tåg (‹ Hem)<br/>7 dagar, länk till resorna"]
```

The snippet, as a component:

```
┌───────────────────────────────────┐
│ Pengar  ●1               Visa mer ›│  header: title, optional badge, link
│                                   │
│ <the one thing that matters now>  │  1 card or ≤ 3 rows
└───────────────────────────────────┘
```

What goes first inside each snippet:

| Snippet | Most important content | Otherwise |
|---|---|---|
| Att kräva | The trips to claim and the Kräv button | "Allt krävt." with since when and what's out |
| Pengar | A due question ("Har du fått 170 kr?") | Fått tillbaka + what's with the train company |
| Dina tåg | This week's departures | The same, all on time |

## 3. Entry points and flows

```mermaid
flowchart LR
    P1(["Push: 07:40 blev 42 min sen"]) --> K["Hem › Kräv ersättning"]
    P2(["Push: Har du fått 170 kr?"]) --> PH["Hem, Pengar snippet<br/>scrolled to + highlighted"]
    SMS(["SMS: tips från en kollega"]) --> L["Tipslänken<br/>ditt tåg, 85 kr"] --> In["Logga in"] --> On["Kom igång: pendling ifylld"] --> K
    Open(["Öppna appen"]) --> Hem["Hem"]
    Hem --> K
    Hem --> PH
    K --> S["Skickat"] --> Hem
    PH -- "Ja / Annat belopp / Nej" --> Hem
```

### Claim

```mermaid
flowchart LR
    A["Hem: Kräv 85 kr"] --> B{"Kort sparat<br/>som gällde dagen?"}
    B -- "Ja, ett" --> C["Kräv ersättning<br/>allt ifyllt"]
    B -- "Flera" --> D[/"Välj kort (drawer)"/] --> C
    B -- "Inget" --> E["Kräv ersättning<br/>+ kortnummer"] --> C
    C -- "Skicka" --> F["Skickat"] --> G["Hem: Pengar visar ~85 kr väntar"]
```

Returning user: two taps (Kräv, Skicka).

### Har du fått pengarna?

```mermaid
flowchart LR
    A(["~4 veckor efter kravet"]) --> B["Push"] --> C["Hem › Pengar: frågan"]
    C -- "Ja, 170 kr" --> D["Fått tillbaka +170 kr"]
    C -- "Annat belopp" --> E["Belopp"] --> D
    C -- "Nej" --> F{"Inte än eller nej?"}
    F -- "Inte än" --> G["Fråga igen om en vecka"]
    F -- "De sa nej" --> H["Klart: nej"]
```

### Invite

```mermaid
sequenceDiagram
    participant H as Den som tipsar
    participant App as Tågstrul
    participant S as Kollegan
    App->>H: Push: tåget var 42 min sent
    H->>App: Tipsa en kollega
    App->>S: SMS med länk
    S->>App: Landningssida, loggar in, pendling ifylld
    App->>S: Hem: 1 resa att kräva
    S->>App: Kräv, Skicka
    App->>H: Kollegan krävde 85 kr
```

## What the design-system round fixed

The earlier prototype broke these rules. All of them are now fixed in Storybook:

- "Behöver ditt svar" was its own section that came and went. It is now the first item inside **Pengar**, with a count badge (rules 1 and 3).
- There were two "see more" patterns. Every snippet now uses `SectionHeader` with `Visa mer ›` in the header (rule 2).
- The Pengar snippet opened a screen called "Mina krav". It now opens **Pengar** (rules 2 and 4).
- Dina tåg jumped into the Pendlingar stack. It now pushes its own screen on Hem's stack, `‹ Hem` (rule 5).
- Tipsa en kollega had no home. It now lives under **Profil** and is offered after Skickat and after "Ja, pengarna kom".

## Invites: where they show, and why anyone would

**Today.** The real app has no invite feature. In the prototype the only way in is a push after a late train ("Sitter en kollega på samma tåg? Tipsa dem…"). There is no permanent home, and the only reward is a "Sara krävde" banner. The incentive is purely to help someone, which works in the moment and is gone after it.

**Constraints.** Tågstrul is free, with donations. The FAQ says a small fee on payouts may come later. So there's no money to hand out now, and nothing should promise a discount that doesn't exist.

**Ask at the high points**, when the user has just felt the value:

```mermaid
flowchart LR
    A(["Push: 07:40 blev 42 min sen"]) -- "Tipsa" --> T["Tipsa en kollega"]
    B["Skickat: 85 kr på väg"] -- "Satt någon mer på 07:40?" --> T
    C["Pengar: Ja, 170 kr kom"] -- "Tipsa någon som också pendlar" --> T
    P["Profil › Tipsa en kollega<br/>(always there)"] --> T
    T --> S["Skickat till Sara"] --> R["Profil: Dina tips har gett 410 kr"]
```

**Incentives, honest ones first:**

1. **Show what the tips did.** "Dina tips har gett kollegor 410 kr" in Profil, updated whenever someone you tipped gets paid. It's social credit, it costs nothing and it's true.
2. **Same train, same money.** The invite names the exact train and the amount they lost ("85 kr från 07:40 i morse"). That's the strongest pull, and the prototype already does it.
3. **Later, if a fee comes:** "Tipsa en kollega så slipper ni båda avgiften på nästa krav." Only once there's a fee. That's a product decision to make, not something to promise now.
