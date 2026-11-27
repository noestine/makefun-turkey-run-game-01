// Farmer Bramwell's brain: chase, search, corner. The farmer is a gap in pixels behind
// the turkey; the gap shrinks when the turkey is slower than the farmer and grows when it
// is faster. Hidden in a haystack, the farmer stops, sniffs, and searches (gap frozen),
// then gives up and falls back. At each stage door he cuts ahead: a 1.5 s warning, then
// a penalty the turkey dodges only by hiding.

import { FARMER } from './config.js';

export const MODE_CHASE = 'chase';
export const MODE_SEARCH = 'search';
export const MODE_CORNER = 'corner';

export function createFarmer() {
  const state = { gap: FARMER.startGap, mode: MODE_CHASE, searchTimer: 0, cornerTimer: 0 };

  function reset() {
    state.gap = FARMER.startGap;
    state.mode = MODE_CHASE;
    state.searchTimer = 0;
    state.cornerTimer = 0;
  }

  /** The farmer cuts ahead at a stage door: warn first, penalty only after the warning. */
  function triggerCorner() {
    if (state.mode === MODE_CORNER) return;
    state.mode = MODE_CORNER;
    state.cornerTimer = FARMER.cornerWarn;
  }

  function update(dt, ctx) {
    const safeDt = Number.isFinite(dt) && dt > 0 ? dt : 0;
    if (safeDt === 0) return;
    if (state.mode === MODE_SEARCH) {
      state.searchTimer -= safeDt;
      if (state.searchTimer <= 0) {
        state.mode = MODE_CHASE;
        state.gap = FARMER.searchResetGap;
      }
      return;
    }
    if (state.mode === MODE_CORNER) {
      state.cornerTimer -= safeDt;
      if (state.cornerTimer <= 0) {
        state.mode = MODE_CHASE;
        if (!ctx.hidden) state.gap = Math.max(FARMER.minGapAfterCorner, state.gap - FARMER.cornerPenalty);
      }
      return;
    }
    const farmerSpeed = FARMER.speedBase + FARMER.speedPerStage * (ctx.stageIndex || 0);
    // The gap caps so Bramwell never falls so far behind he leaves the screen.
    state.gap = Math.min(260, Math.max(0, state.gap + (ctx.turkeySpeed - farmerSpeed) * safeDt));
    if (ctx.hidden && state.gap < FARMER.searchGap) {
      state.mode = MODE_SEARCH;
      state.searchTimer = FARMER.searchTime;
    }
  }

  return { state, reset, update, triggerCorner };
}
