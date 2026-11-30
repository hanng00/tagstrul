import type { PairStats, RouteStats } from "@/types"

/**
 * Route stats for Uppsala C – Stockholm C, computed by the backend's route-stats.ts from
 * every train Trafikverket reported on 27–29 Nov 2026 (340 trains). The user watches 07:40.
 */
export const routeStats: RouteStats = {
  "routeId": "r1",
  "stations": [
    "Uppsala C",
    "Stockholm C"
  ],
  "since": "2026-11-27",
  "until": "2026-11-29",
  "days": 3,
  "total": {
    "runs": 340,
    "onTime": 229,
    "minor": 88,
    "late": 16,
    "cancelled": 7,
    "unknown": 0,
    "medianLateMinutes": 31
  },
  "enoughData": true,
  "months": [
    {
      "month": "2026-11",
      "out": {
        "runs": 168,
        "onTime": 96,
        "minor": 59,
        "late": 10,
        "cancelled": 3,
        "unknown": 0,
        "medianLateMinutes": 34
      },
      "back": {
        "runs": 172,
        "onTime": 133,
        "minor": 29,
        "late": 6,
        "cancelled": 4,
        "unknown": 0,
        "medianLateMinutes": 27
      }
    }
  ],
  "byHour": {
    "out": [
      {
        "hour": 0,
        "runs": 3,
        "paying": 1
      },
      {
        "hour": 5,
        "runs": 1,
        "paying": 0
      },
      {
        "hour": 6,
        "runs": 7,
        "paying": 0
      },
      {
        "hour": 7,
        "runs": 12,
        "paying": 1
      },
      {
        "hour": 8,
        "runs": 9,
        "paying": 0
      },
      {
        "hour": 9,
        "runs": 10,
        "paying": 0
      },
      {
        "hour": 10,
        "runs": 7,
        "paying": 0
      },
      {
        "hour": 11,
        "runs": 12,
        "paying": 0
      },
      {
        "hour": 12,
        "runs": 7,
        "paying": 0
      },
      {
        "hour": 13,
        "runs": 12,
        "paying": 1
      },
      {
        "hour": 14,
        "runs": 7,
        "paying": 1
      },
      {
        "hour": 15,
        "runs": 12,
        "paying": 1
      },
      {
        "hour": 16,
        "runs": 7,
        "paying": 0
      },
      {
        "hour": 17,
        "runs": 11,
        "paying": 0
      },
      {
        "hour": 18,
        "runs": 12,
        "paying": 1
      },
      {
        "hour": 19,
        "runs": 12,
        "paying": 1
      },
      {
        "hour": 20,
        "runs": 8,
        "paying": 0
      },
      {
        "hour": 21,
        "runs": 8,
        "paying": 2
      },
      {
        "hour": 22,
        "runs": 9,
        "paying": 3
      },
      {
        "hour": 23,
        "runs": 2,
        "paying": 1
      }
    ],
    "back": [
      {
        "hour": 0,
        "runs": 3,
        "paying": 0
      },
      {
        "hour": 3,
        "runs": 1,
        "paying": 0
      },
      {
        "hour": 4,
        "runs": 1,
        "paying": 0
      },
      {
        "hour": 5,
        "runs": 2,
        "paying": 0
      },
      {
        "hour": 6,
        "runs": 9,
        "paying": 1
      },
      {
        "hour": 7,
        "runs": 11,
        "paying": 0
      },
      {
        "hour": 8,
        "runs": 7,
        "paying": 0
      },
      {
        "hour": 9,
        "runs": 12,
        "paying": 0
      },
      {
        "hour": 10,
        "runs": 8,
        "paying": 0
      },
      {
        "hour": 11,
        "runs": 12,
        "paying": 0
      },
      {
        "hour": 12,
        "runs": 10,
        "paying": 1
      },
      {
        "hour": 13,
        "runs": 12,
        "paying": 0
      },
      {
        "hour": 14,
        "runs": 7,
        "paying": 0
      },
      {
        "hour": 15,
        "runs": 13,
        "paying": 1
      },
      {
        "hour": 16,
        "runs": 10,
        "paying": 0
      },
      {
        "hour": 17,
        "runs": 13,
        "paying": 0
      },
      {
        "hour": 18,
        "runs": 8,
        "paying": 1
      },
      {
        "hour": 19,
        "runs": 11,
        "paying": 0
      },
      {
        "hour": 20,
        "runs": 7,
        "paying": 1
      },
      {
        "hour": 21,
        "runs": 6,
        "paying": 2
      },
      {
        "hour": 22,
        "runs": 6,
        "paying": 2
      },
      {
        "hour": 23,
        "runs": 3,
        "paying": 1
      }
    ]
  },
  "watched": [
    {
      "direction": "out",
      "time": "07:40",
      "runs": 3,
      "paying": 0,
      "medianLateMinutes": null,
      "earned": 0
    }
  ],
  "source": "trafikverket"
}

/** Pair stats for Uppsala C – Stockholm C, by the backend's buildPairStats on 27–29 Nov 2026. */
export const pairStats: PairStats = {
  "stations": [
    "Uppsala C",
    "Stockholm C"
  ],
  "since": "2026-11-27",
  "until": "2026-11-29",
  "days": 3,
  "total": {
    "runs": 340,
    "onTime": 229,
    "minor": 88,
    "late": 16,
    "cancelled": 7,
    "unknown": 0,
    "medianLateMinutes": 31
  },
  "enoughData": true,
  "departures": {
    "out": [
      {
        "time": "06:39",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "07:10",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "07:39",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "08:10",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "08:44",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "09:09",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "09:44",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "10:08",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "10:44",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "11:08",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "11:44",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "11:52",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "12:09",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "12:44",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "13:09",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "13:44",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "13:51",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "14:09",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "14:44",
        "runs": 3,
        "paying": 1
      },
      {
        "time": "15:08",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "15:35",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "15:44",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "15:51",
        "runs": 3,
        "paying": 1
      },
      {
        "time": "16:09",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "16:44",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "17:10",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "17:36",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "17:44",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "18:09",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "18:20",
        "runs": 3,
        "paying": 1
      },
      {
        "time": "18:38",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "18:51",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "19:09",
        "runs": 3,
        "paying": 1
      },
      {
        "time": "19:35",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "19:39",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "19:50",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "20:08",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "20:37",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "21:10",
        "runs": 3,
        "paying": 1
      },
      {
        "time": "21:39",
        "runs": 3,
        "paying": 1
      },
      {
        "time": "22:02",
        "runs": 3,
        "paying": 1
      },
      {
        "time": "22:10",
        "runs": 3,
        "paying": 1
      },
      {
        "time": "22:37",
        "runs": 3,
        "paying": 1
      }
    ],
    "back": [
      {
        "time": "06:11",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "06:44",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "07:11",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "07:38",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "07:50",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "08:11",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "08:38",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "09:11",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "09:32",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "09:38",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "09:44",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "10:11",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "10:38",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "11:11",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "11:33",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "11:38",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "11:44",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "12:09",
        "runs": 3,
        "paying": 1
      },
      {
        "time": "12:11",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "12:38",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "13:11",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "13:32",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "13:38",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "14:11",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "14:38",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "15:11",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "15:32",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "15:38",
        "runs": 3,
        "paying": 1
      },
      {
        "time": "15:44",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "16:11",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "16:37",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "17:32",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "17:37",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "17:44",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "18:37",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "19:11",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "19:31",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "19:37",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "20:11",
        "runs": 3,
        "paying": 1
      },
      {
        "time": "20:37",
        "runs": 3,
        "paying": 0
      },
      {
        "time": "21:11",
        "runs": 3,
        "paying": 1
      },
      {
        "time": "21:37",
        "runs": 3,
        "paying": 1
      },
      {
        "time": "22:11",
        "runs": 3,
        "paying": 1
      },
      {
        "time": "22:37",
        "runs": 3,
        "paying": 1
      },
      {
        "time": "23:11",
        "runs": 3,
        "paying": 1
      }
    ]
  },
  "monthlyKr": 180,
  "reference": {
    "cardLabel": "Movingo 30 dagar",
    "cardPrice": 2650,
    "tripsPerMonth": 42
  },
  "source": "trafikverket"
}
