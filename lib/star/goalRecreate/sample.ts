/**
 * The sample the goal recreation page shows with no goals handed to it: the
 * four goals of Manchester United 0-4 Brentford (28 Nov 2026, ESPN event
 * 401879226), as made by scripts/matchday/goals.mjs.
 */
import type { RecreateMatch } from "./plan";

export const SAMPLE_MATCH: RecreateMatch = {
  "home": {
    "name": "Manchester United",
    "abbr": "MUN",
    "kit": {
      "shirt": "#da020e",
      "trim": "#ffffff",
      "shorts": "#ffffff",
      "socks": "#111111"
    }
  },
  "away": {
    "name": "Brentford",
    "abbr": "BRE",
    "kit": {
      "shirt": "#0f1c3f",
      "trim": "#ffffff",
      "shorts": "#0f1c3f",
      "socks": "#0f1c3f"
    }
  },
  "goals": [
    {
      "minute": "19'",
      "period": 1,
      "team": "Brentford",
      "teamAbbr": "BRE",
      "side": "away",
      "scorerName": "Callum Wilson",
      "assister": "Dango Ouattara",
      "bodyPart": "right foot",
      "situation": "open play",
      "assistType": "pass",
      "startXY": {
        "x": 34.54,
        "y": 16.38
      },
      "spotFromText": false,
      "goalMouthTarget": "centre",
      "goalMouth": {
        "x": 32.98,
        "z": 1.05
      },
      "score": {
        "home": 0,
        "away": 1
      }
    },
    {
      "minute": "32'",
      "period": 1,
      "team": "Brentford",
      "teamAbbr": "BRE",
      "side": "away",
      "scorerName": "Callum Wilson",
      "assister": "Dango Ouattara",
      "bodyPart": "left foot",
      "situation": "open play",
      "assistType": "pass",
      "startXY": {
        "x": 31.42,
        "y": 8.09
      },
      "spotFromText": false,
      "goalMouthTarget": "centre",
      "goalMouth": {
        "x": 33.39,
        "z": 1.05
      },
      "score": {
        "home": 0,
        "away": 2
      }
    },
    {
      "minute": "82'",
      "period": 2,
      "team": "Brentford",
      "teamAbbr": "BRE",
      "side": "away",
      "scorerName": "Kristoffer Ajer",
      "assister": "Dango Ouattara",
      "bodyPart": "right foot",
      "situation": "corner",
      "assistType": "corner",
      "startXY": {
        "x": 35.5,
        "y": 4.2
      },
      "spotFromText": false,
      "goalMouthTarget": "top right",
      "goalMouth": {
        "x": 36.4,
        "z": 2.05
      },
      "score": {
        "home": 0,
        "away": 3
      }
    },
    {
      "minute": "90'+1'",
      "period": 2,
      "team": "Brentford",
      "teamAbbr": "BRE",
      "side": "away",
      "scorerName": "Kevin Schade",
      "assister": "Michael Kayode",
      "bodyPart": "right foot",
      "situation": "open play",
      "assistType": "through ball",
      "startXY": {
        "x": 42.98,
        "y": 9.45
      },
      "spotFromText": false,
      "goalMouthTarget": "bottom left",
      "goalMouth": {
        "x": 31.6,
        "z": 0.25
      },
      "score": {
        "home": 0,
        "away": 4
      }
    }
  ]
};
