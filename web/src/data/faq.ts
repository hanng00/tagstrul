import { compensationAnswer } from "./compensation"

/** The questions people ask before signing up. On the start page and Om oss. */
export const faqItems = [
  {
    question: "Vilka biljetter och sträckor stöds?",
    answer:
      "Movingo-kort, på Mälartåg och på SJ-tågen där kortet gäller (t.ex. Uppsala–Stockholm, Enköping–Stockholm, Eskilstuna–Stockholm). Enkelbiljetter, Tåg i Bergslagen och lokaltrafik stöds inte.",
  },
  {
    question: "Hur mycket ersättning får jag?",
    answer: compensationAnswer,
  },
  {
    question: "Hur lång tid tar det att få pengarna?",
    answer:
      "Normalt 2–4 veckor från att du skickar in kravet. Vi hjälper dig följa upp statusen.",
  },
  {
    question: "Behöver jag spara kvitto?",
    answer:
      "Nej, med Movingo-kort räcker kortnumret. Du behöver inget kvitto eller biljett.",
  },
  {
    question: "Är tjänsten gratis?",
    answer:
      "Ja, just nu är Tågstrul helt gratis. I framtiden kan vi ta en liten avgift på utbetalda ersättningar, men du betalar aldrig i förskott.",
  },
  {
    question: "Är mina uppgifter säkra?",
    answer:
      "Vi lagrar endast det som krävs för att skicka in krav. Vi säljer aldrig din data och du kan radera ditt konto när som helst.",
  },
  {
    question: "Vad händer om kravet avslås?",
    answer:
      "Du förlorar ingenting. Tjänsten är gratis och du kan alltid överklaga själv om du vill.",
  },
]
