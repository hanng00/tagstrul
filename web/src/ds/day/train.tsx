/**
 * The faint train from the picture shown when a link is shared. It only stands where nothing is being picked or read:
 * in the corner when something is done, and on the line above the footer. Never behind trains, days or amounts.
 */
export function FaintTrain() {
  return (
    <svg className="t-faint" viewBox="28 30 442 155" fill="none" aria-hidden="true">
      <path d="M452 30H150Q104 30 74 66L40 108Q26 126 30 140Q34 156 54 156H452Q470 156 470 138V48Q470 30 452 30Z" fill="var(--primary-soft)" />
      <g fill="var(--background)">
        <path d="M146 52H170V98H84L104 74Q122 52 146 52Z" />
        {[192, 272, 352].map((x) => (
          <rect key={x} x={x} y="52" width="62" height="46" rx="9" />
        ))}
        <circle cx="62" cy="126" r="8" />
      </g>
      <g fill="var(--primary-soft)" stroke="var(--background)" strokeWidth="7">
        {[118, 162, 330, 374].map((x) => (
          <circle key={x} cx={x} cy="160" r="18" />
        ))}
      </g>
    </svg>
  )
}
