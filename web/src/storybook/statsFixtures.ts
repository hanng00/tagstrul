import type { RouteStats } from "@/types"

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
