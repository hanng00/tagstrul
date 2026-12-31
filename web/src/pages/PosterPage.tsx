import { Logo } from "@/components/Logo"
import { SEO } from "@/components/SEO"
import { EXAMPLE_CARD, TIERS } from "@/data/compensation"
import { Late } from "@/ds/day"
import { num } from "@/features/days/trains"

/** An A4 to print and put up. Always light, since it is paper. */
export function PosterPage() {
  return (
    <main className="t-poster-page">
      <SEO title="Affisch" description="Skriv ut en affisch för Tågstrul och sätt upp den där pendlare ser den." canonical="/poster" />
      <div className="t-poster" data-theme="light">
        <Logo size="large" />
        <h1>Tåget var sent. Pengarna är dina.</h1>
        <div className="t-poster-tiers">
          {TIERS.map((t) => (
            <div key={t.percent}>
              <Late minutes={Number.parseInt(t.minutes)}>{Number.parseInt(t.minutes)} min sent</Late>
              <b>{t.exampleKr} kr</b>
            </div>
          ))}
        </div>
        <p>Välj dagen du åkte och tryck på ditt tåg. Vi fyller i kravet, och pengarna kommer på Swish.</p>
        <footer>
          <img src="/qr-tagstrul.svg" alt="QR-kod till tagstrul.se" />
          <div>
            <b>tagstrul.se</b>
            Gratis för dig med Movingo
            <small>
              Beloppen är för ett 30-dagarskort mellan Uppsala och Stockholm för {num(EXAMPLE_CARD.price)} kr. Varje sen resa räknas.
            </small>
          </div>
        </footer>
      </div>
    </main>
  )
}
