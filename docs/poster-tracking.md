# Tracking posters

Which poster, at which station, leads to money back? PostHog answers that from the tags in each poster's QR code.

## Tags

| Tag | Value | Meaning |
|---|---|---|
| `utm_source` | `affisch` | it was a poster |
| `utm_medium` | `qr` | it was scanned |
| `utm_campaign` | `2027-01` | print round, the month it goes up |
| `utm_content` | `a`, `b`, `c` | poster version: `a` starts with the train, `b` with the money, `c` asks if you took it |
| `utm_term` | `uppsala-c` | station where it hangs |

Lowercase, no å, ä or ö. PostHog reads all five by itself. Make posters at `/poster`: pick the route and where it hangs, and it tags the QR code. Give every version and station its own code. Never reuse a round for a changed design.

## Funnel

| Step | Event | Sent when |
|---|---|---|
| Scan | `$pageview` with `utm_source=affisch` | the poster's address opens. It shows the app for the poster's route |
| Train picked | `train_picked` | someone picks a train in the app |
| Email saved | `email_saved` | the login code was right. `newAccount` tells sign-ups from logins |
| Claim sent | `claim_submitted` | the train company accepted the claim |
| Payout confirmed | `payout_confirmed` | the user answers that the money came. We never see the payment |

Events are sent from the action (the mutation), not the screen, so a redesign doesn't break them.

The dashboard: https://eu.posthog.com/project/143529/dashboard/1262180 (`train_picked` isn't in it yet).

For new charts: break the funnel down by `utm_content` or `utm_term` with **first step** attribution, since only the scan is sure to carry the tags. Use a window of at least 60 days, because payouts take weeks. For everyone who ever came from a poster, filter on the person property `$initial_utm_source`.

## The cookie banner

| Answer | What PostHog gets |
|---|---|
| None yet | Everything, kept in memory. Nothing is stored on the device. Logging in ties the scan to the account |
| Okej | Same, and a cookie remembers the visitor between visits. Session replay records, with all text masked |
| Bara nödvändiga | Page views only, never tied to an account |

Without a cookie, reloading or closing the page before logging in loses the poster.

## Approaches considered

1. **Count in memory until "Okej"** (chosen by Hannes, 30 December 2026): counts nearly every scan.
2. **Count only after "Okej"**: stricter, but anyone who ignores the banner is invisible.
