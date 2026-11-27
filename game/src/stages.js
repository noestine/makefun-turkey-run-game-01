// The three stages of one escape, Farmyard to Barn to Kitchen, then the woods gate.
// Each stage tunes how fast the farmer runs, how often knives fall, and what spawns.
// Distances are metres from the farmhouse door; the gate is at TOTAL_DISTANCE.

import { TOTAL_DISTANCE } from './config.js';

export const STAGES = [
  {
    name: 'Farmyard',
    start: 0,
    end: 300,
    knifeInterval: 1.6,
    flyKnives: false,
    fenceGap: 55,
    cornGap: 18,
    hayGap: 0,
    ovenGap: 0,
    farmerSpeed: 250,
  },
  {
    name: 'Barn',
    start: 300,
    end: 600,
    knifeInterval: 1.2,
    flyKnives: false,
    fenceGap: 45,
    cornGap: 16,
    hayGap: 90,
    ovenGap: 0,
    farmerSpeed: 262,
  },
  {
    name: 'Kitchen',
    start: 600,
    end: 900,
    knifeInterval: 0.9,
    flyKnives: true,
    fenceGap: 40,
    cornGap: 16,
    hayGap: 0,
    ovenGap: 110,
    farmerSpeed: 274,
  },
  { name: 'Woods', start: 900, end: 900, knifeInterval: 1, flyKnives: false, fenceGap: 0, cornGap: 0, hayGap: 0, ovenGap: 0, farmerSpeed: 274 },
];

export { TOTAL_DISTANCE };

/** The stage a distance in metres belongs to; out-of-range distances clamp to an end. */
export function stageAt(distance) {
  if (!Number.isFinite(distance) || distance <= 0) return STAGES[0];
  for (let index = 0; index < STAGES.length; index += 1) {
    if (distance < STAGES[index].end || index === STAGES.length - 1) return STAGES[index];
  }
  return STAGES[STAGES.length - 1];
}

/** Index of the stage a distance belongs to (0 Farmyard, 1 Barn, 2 Kitchen, 3 Woods). */
export function stageIndexAt(distance) {
  if (!Number.isFinite(distance) || distance <= 0) return 0;
  if (distance >= 900) return 3;
  if (distance >= 600) return 2;
  if (distance >= 300) return 1;
  return 0;
}
