// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the real
// rules forward from a fresh world, steered by a simple autopilot (jump the fences, slow
// for falling knives, hide in the hay when Bramwell is close, dash when he is on top of
// you), so the frame is what a real game looks like and the same seed always gives the
// same frame. Kitchen and escaped start from a stage threshold the run could really
// reach, then play the rest for real; they never set an end state by hand.

import { FIELD, KNIFE, OVEN, PLAYER, STEP } from './config.js';
import { EVENT_OVER, KIND_FENCE, KIND_HAYSTACK, KIND_KNIFE_FALL, KIND_KNIFE_FLY, KIND_OVEN, KIND_PUMPKIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const KITCHEN_LIMIT_SECONDS = 40;
const END_LIMIT_SECONDS = 90;

/** Jump when a threat is this many seconds away, so the fence is crossed near the apex
 * and the arc still carries over a second obstacle just behind it. */
const JUMP_TIME = 0.32;
/** Inside this range a solid threat outranks dawdling for a knife: never slow into a fence. */
const SOLID_RANGE = 260;

function nearestThreat(state, kinds, range = SOLID_RANGE) {
  const player = state.player;
  let best = null;
  for (const item of state.items) {
    if (!item.active || !kinds.includes(item.kind)) continue;
    const ahead = item.x - player.x;
    if (ahead < -40 || ahead > range) continue;
    if (best === null || item.x < best.x) best = item;
  }
  return best;
}

function inHaystack(state) {
  const player = state.player;
  for (const item of state.items) {
    if (item.active && item.kind === KIND_HAYSTACK && player.x + player.width > item.x + 10 && player.x < item.x + item.width - 10) return true;
  }
  return false;
}

/** True when a falling knife will be in the turkey's way when the turkey gets there. */
function knifeDanger(state) {
  const player = state.player;
  for (const item of state.items) {
    if (!item.active || item.kind !== KIND_KNIFE_FALL || item.phase !== 'fall') continue;
    const ahead = item.x - player.x;
    if (ahead < -10 || ahead > 420) continue;
    const landIn = (FIELD.groundY - item.y) / KNIFE.fallSpeed;
    const arriveIn = ahead / Math.max(1, player.speed);
    if (arriveIn > landIn) continue; // it lands before we get there: gone
    const knifeY = item.y + KNIFE.fallSpeed * arriveIn;
    if (knifeY < player.y + player.height && knifeY + KNIFE.height > player.y) return true;
  }
  return false;
}

/** The nearest flying knife ahead, with its distance from the turkey's nose. */
function nearestFlyKnife(state) {
  const player = state.player;
  let best = null;
  for (const item of state.items) {
    if (!item.active || item.kind !== KIND_KNIFE_FLY) continue;
    const ahead = item.x - player.x;
    if (ahead > -72 && ahead < 520 && (best === null || item.x < best.item.x)) best = { item, ahead };
  }
  return best;
}

function threatBeyond(state, first, kinds, range) {
  const player = state.player;
  let best = null;
  for (const item of state.items) {
    if (!item.active || !kinds.includes(item.kind) || item === first) continue;
    const ahead = item.x - player.x;
    if (ahead < -40 || ahead > range) continue;
    if (item.x <= first.x) continue; // must sit past the first solid
    if (best === null || item.x < best.x) best = item;
  }
  return best;
}

/** The oven the turkey is standing on, if any. */
function ovenUnder(state) {
  const player = state.player;
  for (const item of state.items) {
    if (!item.active || item.kind !== KIND_OVEN) continue;
    if (player.x + player.width > item.x + 4 && player.x < item.x + item.width - 4
      && Math.abs((player.y + player.height) - item.y) <= 2) return item;
  }
  return null;
}

/**
 * One autopilot decision per step: speed, jump, hide, dash.
 *
 * A flying knife is 72 px wide and the turkey 56 px, so the blade overlaps the
 * turkey for 128 px of travel (0.24 s at the 530 px/s closing speed). The jump
 * only clears the blade's height between 0.12 s and 0.84 s after takeoff, so a
 * blade is jumped when its nose is 0–373 px away (its tail is through before
 * the turkey comes down) and ducked under when it is already on top of us.
 *
 * A leap cancels a duck, so a solid is timed at sprint speed, not the crouch
 * speed — except when a blade's nose is already inside the turkey: then the
 * turkey must stay crouched until the blade passes, or the leap stands it
 * straight into the blade. A bursting oven is the one solid a plain leap
 * cannot beat: the leap lands the turkey on the hot top, where the steam
 * hits — so a bursting oven is dashed through, the dash's invulnerability
 * covering the low part of the arc and stretching the leap past the far edge.
 * The turkey never crouches on an oven top and never waits out a burst by
 * walking back: Bramwell closes 424 px/s on a backing turkey, so the wait
 * costs the run, not just a life. A second solid in the leap's landing band
 * is dashed past, or the leap goes early to land between the two.
 */
export function autopilot(state) {
  const player = state.player;
  const input = { dir: 1, jump: false, hide: false, dash: false };
  const dashReady = player.dashCharges > 0 && player.dashCooldown <= 0;
  // A spare dash is one beyond the reserve kept for bursting ovens: chains
  // and crossing blades may spend it, ovens may spend the last one.
  const spareDash = player.dashCharges >= 2 && player.dashCooldown <= 0;
  // Mid-air the speed stays put: changing it mid-jump lands the turkey on fences.
  // The one mid-air move is a dash over a bursting oven: the dash's
  // invulnerability covers the steam and stretches the leap past the far edge.
  if (!player.onGround) {
    if (dashReady) {
      for (const item of state.items) {
        if (!item.active || item.kind !== KIND_OVEN || item.phase !== 'burst' || item.timer <= 0.2) continue;
        const over = player.x + player.width > item.x && player.x < item.x + item.width;
        const droppingIn = player.y + player.height > item.y - OVEN.steamHeight;
        if (over && droppingIn) { input.dash = true; break; }
      }
    }
    return input;
  }
  const danger = knifeDanger(state);
  const solid = nearestThreat(state, [KIND_FENCE, KIND_PUMPKIN, KIND_OVEN]);
  // Time the leap at sprint speed: a leap cancels a duck.
  const solidTime = solid ? (solid.x - player.x) / PLAYER.fastSpeed : Infinity;
  const solidDist = solid ? solid.x - player.x : Infinity;
  // A solid inside the jump's landing zone (one jump carries ~355 px): jumping
  // for anything else now would land the turkey on it.
  const landingSolid = nearestThreat(state, [KIND_FENCE, KIND_PUMPKIN, KIND_OVEN], 420);
  const landingDist = landingSolid ? landingSolid.x - player.x : Infinity;

  const fly = nearestFlyKnife(state);
  // The blade's nose is inside the turkey's body: a leap now stands the turkey
  // straight into it. Stay crouched until it passes.
  const bladeTouching = fly && fly.ahead < 56;
  // Standing on an oven top: get off before the steam starts — but never leap
  // from up here. world.js resets the turkey's y to the ground on a jump, so
  // a leap from a top drops it inside the oven body. Run off instead, and
  // dash off when the steam is about to start: the dash is fast and its
  // invulnerability covers the steam. Never crouch up here either: the blade
  // flies below the top, and the crouch only slows the exit.
  const top = ovenUnder(state);
  if (top) {
    if ((top.phase === 'burst' || top.timer < 0.6) && dashReady) input.dash = true;
    return input;
  }

  if (fly) {
    if (bladeTouching) {
      // Stay crouched until the blade passes, unless the solid ahead is so
      // close the crouch walks us into it.
      if (solid && solidDist > 0 && solidDist <= 40) {
        if (solid.kind === KIND_OVEN && solid.phase === 'burst' && solid.timer > 0.3 && dashReady) input.dash = true;
        input.jump = true;
        return input;
      }
      if (!top) input.hide = true;
      return input;
    }
    if (fly.ahead <= 373 && !landingSolid) {
      input.jump = true; // the blade passes while we are high
      return input;
    }
    if (fly.ahead <= 373 && landingSolid) {
      // A bursting oven in the landing zone owns the decision: duck the blade
      // first, then dash over the oven — unless it is close enough to dash now.
      if (landingSolid.kind === KIND_OVEN && landingSolid.phase === 'burst' && landingSolid.timer > 0.3) {
        if (landingDist > 0 && landingDist <= 160 && dashReady) { input.dash = true; input.jump = true; return input; }
        if (!top) input.hide = true;
        return input;
      }
      if (landingDist > 0 && landingDist <= 160) {
        input.jump = true; // leap the solid now; the arc clears the blade too
        return input;
      }
      if (!top) input.hide = true; // duck the blade; the fence jump comes after it passes
      return input;
    }
    // Otherwise the blade is far, or a solid owns the landing zone: the solid
    // logic below drives, and its jump clears the blade too.
  }

  // A solid threat close ahead outranks everything: sprint at it and jump on time.
  if (solid) {
    input.dir = 1;
    // A second solid in the leap's landing band: one leap would come down on
    // it (the leap lands 355 px out, so a fence or pumpkin 299–355 px ahead
    // is landed on). Dash to stretch the leap past it, or leap early to land
    // between the two.
    const chain = threatBeyond(state, solid, [KIND_FENCE, KIND_PUMPKIN], 355);
    const chainDist = chain ? chain.x - player.x : Infinity;
    const chained = chain && chainDist >= 299 && chainDist <= 355;
    if (solidTime <= JUMP_TIME && solidTime >= 0) {
      // A falling knife is only a maybe; a due solid is a certain hit. Never
      // dawdle the leap away: the jump window is measured from the turkey's
      // nose, and a late leap clips the solid's top corner.
      if (chained && spareDash) input.dash = true; // stretch the leap past the second solid
      if (solid.kind === KIND_OVEN && solid.phase === 'burst' && solid.timer > 0.3 && dashReady) {
        input.dash = true; // dash through the bursting oven, leap and all
      }
      // A flying knife due to cross just as the jump lands: dash through both.
      const flyCross = fly ? fly.ahead / (PLAYER.fastSpeed + KNIFE.flySpeed) : Infinity;
      if (flyCross >= 0.7 && flyCross <= 1.05 && spareDash) input.dash = true;
      // A due fence is a certain hit if not jumped; a falling knife is only
      // a maybe. Jump.
      input.jump = true;
    } else if (chained && solidTime <= 0.6 && solidTime > JUMP_TIME) {
      if (spareDash) input.dash = true; // stretch the leap past the second solid
      input.jump = true; // leap early, land between the two solids
    } else if (danger) {
      input.dir = -1;
    }
  } else if (danger) {
    // A falling knife about to land where we are heading: dawdle and let it land first.
    input.dir = -1;
  }
  // Bramwell breathing down our neck in a haystack: hide and let him search past.
  if (inHaystack(state) && state.farmer.gap < 140) input.hide = true;
  if (state.farmer.gap < 70 && dashReady) input.dash = true;
  return input;
}

function playFor(world, seconds, stopWhen) {
  for (let index = 0; index < seconds / STEP; index += 1) {
    const events = world.step(STEP, autopilot(world.state), false);
    if (events & EVENT_OVER) return 'over';
    if (stopWhen && stopWhen(world.state)) return 'stop';
  }
  return 'time';
}

/**
 * Set `world` to the named scene (start, play, kitchen or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { dir: 0, jump: false, hide: false, dash: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    playFor(world, PLAY_SECONDS);
    // Keep playing briefly until the frame is busy: a knife and something solid
    // both on screen, so the cover shows the chase, the danger and the HUD.
    playFor(world, 10, (state) => {
      const cam = state.player.x - 300;
      const onScreen = (item) => item.x - cam > 350 && item.x - cam < 1100;
      const knife = state.items.some((item) => item.active && (item.kind === KIND_KNIFE_FALL || item.kind === KIND_KNIFE_FLY) && onScreen(item));
      const solid = state.items.some((item) => item.active && (item.kind === KIND_FENCE || item.kind === KIND_PUMPKIN) && onScreen(item));
      return knife && solid;
    });
    const over = world.state.over !== null;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'kitchen') {
    // Start at the kitchen door, then play until an oven is on screen.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      world.seekTo(600);
      const result = playFor(world, KITCHEN_LIMIT_SECONDS, (state) => state.items.some(
        (item) => item.active && item.kind === KIND_OVEN && item.x - (state.player.x - 300) > 400 && item.x - (state.player.x - 300) < 800,
      ));
      if (result === 'stop') return { screen: SCREEN_PLAY, best: world.state.score };
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // Escaped: start near the woods gate and play the rest for real; closer starts on retry.
  const starts = [820, 850, 880];
  for (const start of starts) {
    world.seekTo(start);
    playFor(world, END_LIMIT_SECONDS);
    if (world.state.over === 'escaped') return { screen: 'escaped', best: world.state.score };
  }
  return { screen: world.state.over === 'escaped' ? 'escaped' : SCREEN_OVER, best: world.state.score };
}
