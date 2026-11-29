/**
 * Train operators we know how to handle. Every observed train is tagged with one,
 * because the operator decides which compensation rules apply and where a claim goes.
 *
 * - `malartag`: Mälartåg, including the former Upptåget lines in Uppsala county
 *   (Uppsala–Gävle, Uppsala–Sala, Uppsala–Knivsta–Arlanda/Märsta).
 * - `sl`: SL pendeltåg. We only track it between Uppsala and Arlanda, where UL's fares
 *   apply and Movingo (Uppsala–Arlanda/Märsta, which includes UL validity) is valid.
 */
export type Operator = 'sj' | 'malartag' | 'sl' | 'unknown';

/**
 * Maps the operator name a data source reports (for example SJ's `operator` field,
 * or Trafikverket's `Operator`/`ProductInformation`) to our own operator id.
 */
export function normalizeOperator(raw: string | undefined | null): Operator {
  const name = (raw ?? '').trim().toLowerCase();
  if (!name) return 'unknown';
  if (
    name.includes('mälartåg') ||
    name.includes('malartag') ||
    name.includes('mälardalstrafik') ||
    name.includes('upptåget') ||
    name.includes('upptaget')
  )
    return 'malartag';
  if (name === 'sl' || name.startsWith('sl ') || name.includes('pendeltåg')) return 'sl';
  if (name === 'sj' || name.startsWith('sj ') || name.includes('sj ab')) return 'sj';
  return 'unknown';
}
