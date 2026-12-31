/** "2026-03-20" as "20 mars 2026". */
export const longDate = (date: string) => new Date(date).toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric" })
