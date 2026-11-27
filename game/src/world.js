// The game's rules and state, with no drawing and no browser in it: Giblet the turkey,
// Farmer Bramwell's gap, spawning, collisions, score, lives, stages and the two endings.
// step() advances one fixed step and returns what happened as bit flags, so the caller
// can react without the world knowing about screens or sound.
// Nothing here allocates after createWorld returns.

import { CORN, FARMER, FENCE, FIELD, HAYSTACK, KNIFE, LIVES, OVEN, PLAYER, POOL_SIZE, PUMPKIN, PX_PER_M, SEED, TOTAL_DISTANCE } from './config.js';
import { createFarmer } from './farmer.js';
import { stageIndexAt, STAGES } from './stages.js';

export const KIND_KNIFE_FALL = 0;
export const KIND_KNIFE_FLY = 1;
export const KIND_CORN = 2;
export const KIND_SEED = 3;
export const KIND_FENCE = 4;
export const KIND_PUMPKIN = 5;
export const KIND_HAYSTACK = 6;
export const KIND_OVEN = 7;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_STAGE = 16;
export const EVENT_SEED = 32;

/** Stage-door distances (metres) where Bramwell cuts ahead. */
const CORNER_AT = [300, 600];

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function medalFor(score) {
  if (score >= 1000) return 'Gold';
  if (score >= 700) return 'Silver';
  if (score >= 400) return 'Bronze';
  return 'None';
}

export function createWorld(random) {
  const farmer = createFarmer();
  const player = {
    x: 200, y: FIELD.groundY - PLAYER.height, vy: 0, onGround: true,
    width: PLAYER.width, height: PLAYER.height, invulnerable: 0,
    hidden: false, ducking: false, dashTime: 0, dashCooldown: 0, dashCharges: PLAYER.dashCharges, speed: PLAYER.baseSpeed,
  };
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({ active: false, kind: KIND_CORN, x: 0, y: 0, width: 0, height: 0, speed: 0, phase: 'fall', timer: 0 });
  }
  const state = {
    player, items, farmer: farmer.state, score: 0, lives: LIVES, stageIndex: 0,
    distance: 0, elapsed: 0, over: null, medal: 'None', corn: 0, seeds: 0,
  };
  let knifeTimer = STAGES[0].knifeInterval;
  let cornTimer = 1;
  let fenceAt = 40;
  let pumpkinAt = 70;
  let hayAt = 330;
  let ovenAt = 640;
  let seedAt = 120;
  const cornerDone = [false, false];

  function reset() {
    if (typeof random.reset === 'function') random.reset();
    player.x = 200;
    player.y = FIELD.groundY - PLAYER.height;
    player.vy = 0;
    player.onGround = true;
    player.invulnerable = 0;
    player.hidden = false;
    player.ducking = false;
    player.height = PLAYER.height;
    player.dashTime = 0;
    player.dashCooldown = 0;
    player.dashCharges = PLAYER.dashCharges;
    player.speed = PLAYER.baseSpeed;
    for (const item of items) item.active = false;
    farmer.reset();
    state.score = 0;
    state.lives = LIVES;
    state.stageIndex = 0;
    state.distance = 0;
    state.elapsed = 0;
    state.over = null;
    state.medal = 'None';
    state.corn = 0;
    state.seeds = 0;
    knifeTimer = STAGES[0].knifeInterval;
    cornTimer = 1;
    fenceAt = 40;
    pumpkinAt = 70;
    hayAt = 330;
    ovenAt = 640;
    seedAt = 120;
    cornerDone[0] = false;
    cornerDone[1] = false;
  }

  /** Jump to a distance (metres) as if a real run had reached it: stage, spawn cursors
   * and corner flags follow, the farmer falls back, and the run then plays for real. */
  function seekTo(metres) {
    reset();
    player.x = Math.max(200, metres * PX_PER_M);
    state.distance = metres;
    state.elapsed = metres / 6;
    state.stageIndex = stageIndexAt(metres);
    fenceAt = metres + 35 + random() * 20;
    pumpkinAt = metres + 55 + random() * 25;
    hayAt = metres + 40 + random() * 40;
    ovenAt = metres + 45 + random() * 30;
    seedAt = metres + 60 + random() * 60;
    knifeTimer = 0.5;
    cornTimer = 0.5;
    for (let i = 0; i < CORNER_AT.length; i += 1) cornerDone[i] = metres > CORNER_AT[i];
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) if (!items[index].active) return items[index];
    return null;
  }

  function ahead() {
    return player.x + 900 + random() * 300;
  }

  function spawnKnifeFall() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_KNIFE_FALL;
    item.width = KNIFE.width;
    item.height = KNIFE.height;
    item.x = ahead();
    item.y = -item.height;
    item.speed = KNIFE.fallSpeed;
    item.phase = 'telegraph';
    item.timer = KNIFE.telegraph;
  }

  function spawnKnifeFly() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_KNIFE_FLY;
    item.width = KNIFE.flyWidth;
    item.height = KNIFE.flyHeight;
    item.x = ahead();
    item.y = FIELD.groundY - 50;
    item.speed = KNIFE.flySpeed;
    item.phase = 'fly';
    item.timer = 0;
  }

  function spawnCorn() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_CORN;
    item.width = CORN.size;
    item.height = CORN.size;
    item.x = ahead();
    item.y = FIELD.groundY - 44;
    item.speed = 0;
    item.phase = 'still';
    item.timer = 0;
  }

  function spawnSeed() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_SEED;
    item.width = SEED.size;
    item.height = SEED.size;
    item.x = ahead();
    item.y = FIELD.groundY - 132;
    item.speed = 0;
    item.phase = 'still';
    item.timer = 0;
  }

  function spawnFence() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_FENCE;
    item.width = FENCE.width;
    item.height = FENCE.height;
    item.x = ahead();
    item.y = FIELD.groundY - FENCE.height;
    item.speed = 0;
    item.phase = 'still';
    item.timer = 0;
  }

  function spawnPumpkin() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_PUMPKIN;
    item.width = PUMPKIN.width;
    item.height = PUMPKIN.height;
    item.x = ahead();
    item.y = FIELD.groundY - PUMPKIN.height;
    item.speed = 0;
    item.phase = 'still';
    item.timer = 0;
  }

  function spawnHaystack() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_HAYSTACK;
    item.width = HAYSTACK.width;
    item.height = HAYSTACK.height;
    item.x = ahead();
    item.y = FIELD.groundY - HAYSTACK.height;
    item.speed = 0;
    item.phase = 'still';
    item.timer = 0;
  }

  function spawnOven() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_OVEN;
    item.width = OVEN.width;
    item.height = OVEN.height;
    item.x = ahead();
    item.y = FIELD.groundY - OVEN.height;
    item.speed = 0;
    item.phase = 'smoke';
    item.timer = OVEN.smokeTime;
  }

  function takeHit(events) {
    if (player.invulnerable > 0 || player.dashTime > 0 || player.hidden) return events;
    state.lives -= 1;
    player.invulnerable = PLAYER.invulnerable;
    farmer.state.gap = Math.max(0, farmer.state.gap - 60);
    events |= EVENT_HIT;
    if (state.lives <= 0) {
      state.over = 'caught';
      events |= EVENT_OVER;
    }
    return events;
  }

  /**
   * One fixed step. `input` is {dir: -1|0|1, jump, hide, dash}. With `harmless` set
   * (the title screen's backdrop) things fall but nothing touches the player.
   */
  function step(dt, input, harmless) {
    let events = 0;
    if (state.over) return 0;
    const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.25) : 0;
    if (safeDt === 0) return 0;
    state.elapsed += safeDt;
    const dir = input && input.dir ? Math.max(-1, Math.min(1, input.dir)) : 0;

    // Haystack cover: hiding only counts while the turkey stands inside one.
    let inHay = false;
    if (input && input.hide) {
      for (const item of items) {
        if (item.active && item.kind === KIND_HAYSTACK && player.x + player.width > item.x + 10 && player.x < item.x + item.width - 10) { inHay = true; break; }
      }
    }
    player.hidden = inHay;
    // Ducking: ↓ in the open crouches the turkey low enough to slip under a
    // flying knife (but not under a fence). Jumping cancels the duck.
    player.ducking = !!(input && input.hide && !inHay && player.onGround);
    player.height = player.ducking ? 24 : PLAYER.height;
    if (player.onGround && player.y >= FIELD.groundY - PLAYER.height - 1) player.y = FIELD.groundY - player.height;

    if (harmless) {
      knifeTimer -= safeDt;
      if (knifeTimer <= 0) { spawnKnifeFall(); knifeTimer += STAGES[state.stageIndex].knifeInterval; }
      cornTimer -= safeDt;
      if (cornTimer <= 0) { spawnCorn(); cornTimer += 1.4 + random() * 0.8; }
      for (const item of items) {
        if (!item.active) continue;
        if (item.kind === KIND_KNIFE_FALL) {
          if (item.phase === 'telegraph') { item.timer -= safeDt; if (item.timer <= 0) item.phase = 'fall'; }
          else { item.y += item.speed * safeDt; if (item.y > FIELD.groundY) item.active = false; }
        }
      }
      return 0;
    }

    if (input && input.dash && player.dashCharges > 0 && player.dashCooldown <= 0) {
      player.dashCharges -= 1;
      player.dashTime = PLAYER.dashTime;
      player.dashCooldown = PLAYER.dashCooldown;
    }
    if (player.dashTime > 0) player.dashTime = Math.max(0, player.dashTime - safeDt);
    if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - safeDt);
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - safeDt);

    player.speed = player.hidden ? 0 : player.dashTime > 0 ? PLAYER.dashSpeed : player.ducking ? PLAYER.slowSpeed : dir < 0 ? PLAYER.slowSpeed : dir > 0 ? PLAYER.fastSpeed : PLAYER.baseSpeed;
    if (input && input.jump && player.onGround) {
      player.height = PLAYER.height;
      player.y = FIELD.groundY - PLAYER.height;
      player.vy = PLAYER.jumpVelocity;
      player.onGround = false;
    }
    // Groundedness is re-proved every step by the landings below, so walking
    // off an oven edge cannot leave the turkey able to jump mid-air.
    player.onGround = false;
    player.x += player.speed * safeDt;
    const prevBottom = player.y + player.height;
    player.vy += PLAYER.gravity * safeDt;
    player.y += player.vy * safeDt;
    // Ovens are platforms: land on top of one and jump again from it.
    if (player.vy > 0) {
      for (const item of items) {
        if (!item.active || item.kind !== KIND_OVEN) continue;
        if (player.x + player.width > item.x + 4 && player.x < item.x + item.width - 4
          && prevBottom <= item.y + 2 && player.y + player.height >= item.y) {
          player.y = item.y - PLAYER.height;
          player.vy = 0;
          player.onGround = true;
        }
      }
    }
    if (player.y >= FIELD.groundY - player.height) {
      player.y = FIELD.groundY - player.height;
      player.vy = 0;
      player.onGround = true;
    }
    state.distance = player.x / PX_PER_M;

    const nextStage = stageIndexAt(state.distance);
    if (nextStage !== state.stageIndex) {
      state.stageIndex = nextStage;
      events |= EVENT_STAGE;
    }
    for (let i = 0; i < CORNER_AT.length; i += 1) {
      if (!cornerDone[i] && state.distance >= CORNER_AT[i] - 10) {
        cornerDone[i] = true;
        farmer.triggerCorner();
      }
    }
    farmer.update(safeDt, { turkeySpeed: player.speed, hidden: player.hidden, stageIndex: state.stageIndex, distance: state.distance });

    const stage = STAGES[state.stageIndex];
    knifeTimer -= safeDt;
    if (knifeTimer <= 0) {
      spawnKnifeFall();
      if (stage.flyKnives && random() < 0.5) spawnKnifeFly();
      knifeTimer += stage.knifeInterval * (0.8 + random() * 0.4);
    }
    cornTimer -= safeDt;
    if (cornTimer <= 0) { spawnCorn(); cornTimer += stage.cornGap / 6; }
    if (state.distance >= fenceAt) { spawnFence(); fenceAt += stage.fenceGap * (0.8 + random() * 0.4); }
    if (state.distance >= pumpkinAt) { spawnPumpkin(); pumpkinAt += 65 + random() * 40; }
    if (stage.hayGap > 0 && state.distance >= hayAt) { spawnHaystack(); hayAt += stage.hayGap * (0.8 + random() * 0.4); }
    if (stage.ovenGap > 0 && state.distance >= ovenAt) { spawnOven(); ovenAt += stage.ovenGap * (0.8 + random() * 0.4); }
    if (state.distance >= seedAt) { spawnSeed(); seedAt += 150 + random() * 90; }

    for (const item of items) {
      if (!item.active) continue;
      if (item.x + item.width < player.x - 400) { item.active = false; continue; }
      if (item.kind === KIND_KNIFE_FALL) {
        if (item.phase === 'telegraph') {
          item.timer -= safeDt;
          if (item.timer <= 0) item.phase = 'fall';
          continue;
        }
        item.y += item.speed * safeDt;
        if (item.y > FIELD.groundY) { item.active = false; continue; }
        if (!harmless && overlaps(item, player)) { item.active = false; events = takeHit(events); }
        continue;
      }
      if (item.kind === KIND_KNIFE_FLY) {
        item.x -= item.speed * safeDt;
        if (item.x + item.width < player.x - 200) { item.active = false; continue; }
        if (!harmless && overlaps(item, player)) { item.active = false; events = takeHit(events); }
        continue;
      }
      if (item.kind === KIND_OVEN) {
        item.timer -= safeDt;
        if (item.timer <= 0) {
          if (item.phase === 'smoke') { item.phase = 'burst'; item.timer = OVEN.burstTime; }
          else { item.phase = 'smoke'; item.timer = OVEN.smokeTime; }
        }
        if (!harmless && overlaps(item, player)) { events = takeHit(events); continue; }
        if (!harmless && item.phase === 'burst') {
          const steam = { x: item.x, y: FIELD.groundY - OVEN.height - OVEN.steamHeight, width: item.width, height: OVEN.steamHeight };
          if (overlaps(steam, player)) events = takeHit(events);
        }
        continue;
      }
      if (item.kind === KIND_CORN || item.kind === KIND_SEED) {
        if (!harmless && overlaps(item, player)) {
          item.active = false;
          if (item.kind === KIND_CORN) { state.corn += 1; events |= EVENT_CORN; }
          else {
            state.seeds += 1;
            player.dashCharges = Math.min(PLAYER.dashCharges, player.dashCharges + 1);
            events |= EVENT_SEED;
          }
        }
        continue;
      }
      if (item.kind === KIND_FENCE || item.kind === KIND_PUMPKIN) {
        if (!harmless && overlaps(item, player)) events = takeHit(events);
        continue;
      }
      // Haystacks never hurt; they are cover.
    }

    state.score = Math.floor(state.distance) + state.corn * CORN.points + state.seeds * SEED.points + state.stageIndex * 100;
    if (state.over) return events;
    if (farmer.state.gap <= 0) {
      state.over = 'caught';
      events |= EVENT_OVER;
    } else if (state.distance >= TOTAL_DISTANCE) {
      state.over = 'escaped';
      state.medal = medalFor(state.score);
      events |= EVENT_ESCAPED | EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step, seekTo };
}
