/**
 * What went wrong between two stations: trains 20+ min late or cancelled, 30 Nov–29 Dec 2026,
 * in the rush hour (06–09 towards Stockholm, 15–18:30 from it, both elsewhere). Copied from
 * /public/route-stats, for the design. When this is built for real the numbers come live
 * from the same endpoint.
 */
export interface Trouble {
  /** The train with the most trouble. */
  time: string
  times: number
  /** The rest of the rush hour. */
  others: number
}

export const STATIONS = ["Stockholm C", "Uppsala C", "Knivsta", "Märsta", "Arlanda C", "Sala", "Bålsta", "Enköping", "Västerås C", "Köping", "Örebro C", "Strängnäs", "Eskilstuna C"]

/** From, to, then [time, times, others]. Null when every train ran fine; missing when none is direct. */
const PAIRS: Record<string, Record<string, [string, number, number] | null>> = {
  "Stockholm C": {
    "Uppsala C": ["17:11", 4, 36],
    "Knivsta": ["18:11", 4, 16],
    "Märsta": ["17:14", 2, 4],
    "Arlanda C": ["16:44", 6, 27],
    "Sala": ["16:44", 5, 7],
    "Bålsta": ["18:15", 2, 3],
    "Enköping": ["16:07", 3, 8],
    "Västerås C": ["16:07", 3, 10],
    "Köping": ["15:45", 3, 6],
    "Örebro C": ["16:15", 6, 12],
    "Strängnäs": ["16:22", 4, 6],
    "Eskilstuna C": ["16:22", 3, 7],
  },
  "Uppsala C": {
    "Stockholm C": ["07:51", 4, 26],
    "Knivsta": ["17:10", 3, 35],
    "Märsta": ["07:46", 2, 12],
    "Arlanda C": ["16:52", 6, 84],
    "Sala": ["17:24", 5, 17],
    "Västerås C": ["08:38", 4, 12],
    "Örebro C": ["18:09", 4, 8],
    "Strängnäs": ["08:10", 3, 12],
    "Eskilstuna C": ["07:09", 4, 26],
  },
  "Knivsta": {
    "Stockholm C": ["08:20", 3, 13],
    "Uppsala C": ["17:39", 4, 50],
    "Märsta": ["16:48", 2, 11],
    "Arlanda C": ["17:36", 4, 38],
    "Örebro C": ["18:19", 4, 6],
    "Strängnäs": ["08:20", 3, 14],
    "Eskilstuna C": ["07:19", 4, 16],
  },
  "Märsta": {
    "Stockholm C": ["07:17", 2, 5],
    "Uppsala C": ["17:56", 3, 14],
    "Knivsta": ["17:33", 2, 12],
  },
  "Arlanda C": {
    "Stockholm C": ["08:08", 6, 19],
    "Uppsala C": ["17:05", 6, 84],
    "Knivsta": ["18:29", 5, 43],
    "Sala": ["16:04", 7, 13],
    "Örebro C": ["06:28", 3, 7],
    "Strängnäs": ["08:30", 4, 10],
    "Eskilstuna C": ["07:28", 5, 12],
  },
  "Sala": {
    "Stockholm C": ["06:53", 2, 3],
    "Uppsala C": ["06:31", 3, 19],
    "Arlanda C": ["16:58", 5, 11],
    "Västerås C": ["06:03", 4, 37],
    "Eskilstuna C": ["07:02", 5, 41],
  },
  "Bålsta": {
    "Stockholm C": ["07:49", 1, 3],
    "Enköping": ["07:11", 2, 4],
    "Västerås C": ["07:11", 2, 7],
    "Köping": ["16:13", 3, 6],
    "Örebro C": ["16:42", 6, 8],
  },
  "Enköping": {
    "Stockholm C": ["07:35", 1, 3],
    "Bålsta": ["07:35", 1, 5],
    "Västerås C": ["16:51", 3, 12],
    "Köping": ["16:26", 3, 7],
    "Örebro C": ["16:55", 6, 8],
  },
  "Västerås C": {
    "Stockholm C": ["08:48", 2, 4],
    "Uppsala C": ["06:56", 4, 14],
    "Sala": ["06:56", 6, 36],
    "Bålsta": ["18:14", 3, 8],
    "Enköping": ["18:14", 3, 8],
    "Köping": ["16:54", 3, 7],
    "Örebro C": ["17:12", 6, 10],
    "Eskilstuna C": ["07:33", 3, 15],
  },
  "Köping": {
    "Stockholm C": ["07:44", 2, 5],
    "Bålsta": ["17:52", 3, 7],
    "Enköping": ["17:52", 3, 7],
    "Västerås C": ["17:52", 3, 8],
    "Örebro C": ["17:29", 6, 10],
  },
  "Örebro C": {
    "Stockholm C": ["06:08", 4, 11],
    "Uppsala C": ["18:08", 5, 18],
    "Knivsta": ["18:08", 5, 18],
    "Arlanda C": ["07:07", 5, 19],
    "Bålsta": ["07:57", 2, 4],
    "Enköping": ["07:54", 2, 4],
    "Västerås C": ["07:57", 2, 4],
    "Köping": ["07:57", 2, 2],
    "Strängnäs": ["07:07", 3, 10],
    "Eskilstuna C": ["18:08", 3, 8],
  },
  "Strängnäs": {
    "Stockholm C": ["06:48", 3, 11],
    "Uppsala C": ["17:18", 4, 16],
    "Knivsta": ["17:18", 4, 16],
    "Arlanda C": ["08:18", 5, 18],
    "Örebro C": ["06:41", 4, 4],
    "Eskilstuna C": ["08:41", 3, 15],
  },
  "Eskilstuna C": {
    "Stockholm C": ["06:57", 4, 14],
    "Uppsala C": ["17:04", 4, 32],
    "Knivsta": ["17:04", 4, 16],
    "Arlanda C": ["08:04", 5, 18],
    "Sala": ["06:22", 6, 35],
    "Västerås C": ["06:22", 3, 13],
    "Örebro C": ["07:02", 4, 13],
    "Strängnäs": ["08:34", 3, 12],
  },
}

export function troubleBetween(from: string, to: string): Trouble | "none" | "noDirectTrain" {
  const pair = PAIRS[from]?.[to]
  if (pair === undefined) return "noDirectTrain"
  if (pair === null) return "none"
  const [time, times, others] = pair
  return { time, times, others }
}
