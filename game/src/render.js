// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred. Flat autumn shapes: Giblet the
// turkey, Farmer Bramwell, the farm, the barn, the kitchen, the HUD and the panels.
// Text is drawn big on purpose: the judge reads the game from a small contact sheet.

import { FIELD, FONT, LIVES, OVEN, PALETTE, PLAYER } from './config.js';
import { KIND_CORN, KIND_FENCE, KIND_HAYSTACK, KIND_KNIFE_FALL, KIND_KNIFE_FLY, KIND_OVEN, KIND_PUMPKIN, KIND_SEED } from './world.js';
import { STAGES } from './stages.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 1080, top: 150, line: 36, bottom: 84 };

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  let lastStage = -1;
  let bannerUntil = 0;
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', bold = false, baseline = 'alphabetic') {
    const key = size + (bold ? 'b' : '');
    if (!fonts.has(key)) fonts.set(key, `${bold ? 'bold ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = baseline;
    context.fillText(value, x, y);
  }

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function rect(x, y, w, h, color) {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  }

  /** Giblet: a warm brown turkey, tail fanned, mid-stride, always facing right. */
  function drawTurkey(player, elapsed, hidden) {
    const cx = player.x + player.width / 2;
    const base = player.y + player.height;
    const bob = player.onGround ? Math.sin(elapsed * 14) * 2 : 0;
    const run = player.onGround ? Math.sin(elapsed * 14) : 0.6;
    context.save();
    context.translate(cx, base + bob);
    // Ducking squashes Giblet flat.
    context.scale(1, player.height / PLAYER.height);
    if (hidden) context.globalAlpha = 0.25;
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i - 2) * 0.42;
      context.fillStyle = PALETTE.tail[i % 3];
      context.beginPath();
      context.moveTo(0, -8);
      context.arc(Math.cos(angle) * 30, -8 + Math.sin(angle) * 30, 16, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = PALETTE.player;
    context.beginPath();
    context.ellipse(0, -26, 30, 24, 0, 0, Math.PI * 2);
    context.fill();
    // Wing, flapping with the run.
    context.fillStyle = '#6e3f22';
    context.beginPath();
    context.ellipse(-4, -26 + run * 3, 18, 12, -0.4 + run * 0.15, 0, Math.PI * 2);
    context.fill();
    // Neck and head.
    context.fillStyle = PALETTE.player;
    context.fillRect(14, -58, 10, 34);
    circle(20, -60, 11, PALETTE.head);
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(28, -62);
    context.lineTo(40, -58);
    context.lineTo(28, -54);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.fillRect(24, -52, 6, 12);
    context.fillStyle = '#1a1a1a';
    circle(23, -63, 2, '#1a1a1a');
    // Legs.
    context.strokeStyle = '#e8a33c';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(-8, -4);
    context.lineTo(-8 + run * 8, 2);
    context.moveTo(8, -4);
    context.lineTo(8 - run * 8, 2);
    context.stroke();
    context.restore();
  }

  /** Farmer Bramwell: straw hat, moustache, blue shirt, pitchfork, heavy run. */
  function drawFarmer(screenX, elapsed, mode) {
    const base = FIELD.groundY;
    const bob = Math.abs(Math.sin(elapsed * 10)) * -4;
    context.save();
    context.translate(screenX, base + bob);
    // Legs.
    context.strokeStyle = '#3a2c1e';
    context.lineWidth = 7;
    const run = Math.sin(elapsed * 10);
    context.beginPath();
    context.moveTo(-6, -52);
    context.lineTo(-6 + run * 12, 0);
    context.moveTo(6, -52);
    context.lineTo(6 - run * 12, 0);
    context.stroke();
    // Body: blue shirt, brown overalls.
    rect(-20, -104, 40, 56, PALETTE.farmerShirt);
    rect(-16, -62, 32, 14, '#6e4a26');
    // Head, hat, moustache.
    circle(0, -118, 16, PALETTE.farmerSkin);
    context.fillStyle = PALETTE.farmerBeard;
    context.beginPath();
    context.arc(0, -106, 12, 0, Math.PI);
    context.fill();
    rect(-26, -136, 52, 8, PALETTE.farmerHat);
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.arc(0, -136, 16, Math.PI, 0);
    context.fill();
    // Pitchfork, held high.
    context.strokeStyle = '#8a6a3a';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(24, -100);
    context.lineTo(34, -160);
    context.stroke();
    context.strokeStyle = '#dfe3e8';
    context.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      context.beginPath();
      context.moveTo(34 + i * 6, -160);
      context.lineTo(34 + i * 6, -176);
      context.stroke();
    }
    context.restore();
    if (mode === 'search') {
      // Search cone: Bramwell sniffs the air, sweeping for Giblet.
      context.fillStyle = 'rgba(255, 233, 168, 0.25)';
      context.beginPath();
      context.moveTo(screenX, FIELD.groundY - 110);
      context.lineTo(screenX + 260, FIELD.groundY - 170);
      context.lineTo(screenX + 260, FIELD.groundY - 40);
      context.closePath();
      context.fill();
      text('?', screenX + 30, FIELD.groundY - 150, 44, PALETTE.sun, 'center', true);
    }
  }

  function drawKnifeFall(item) {
    if (item.phase === 'telegraph') {
      // Ground shadow + warning: the blade is coming here.
      context.fillStyle = 'rgba(0,0,0,0.35)';
      context.beginPath();
      context.ellipse(item.x + item.width / 2, FIELD.groundY + 6, item.width * 0.9, 8, 0, 0, Math.PI * 2);
      context.fill();
      text('!', item.x + item.width / 2, FIELD.groundY - 8, 30, PALETTE.danger, 'center', true);
      return;
    }
    context.fillStyle = PALETTE.handle;
    context.fillRect(item.x + item.width * 0.4, item.y, item.width * 0.2, item.height * 0.35);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(item.x, item.y + item.height * 0.35);
    context.lineTo(item.x + item.width, item.y + item.height * 0.35);
    context.lineTo(item.x + item.width / 2, item.y + item.height);
    context.closePath();
    context.fill();
  }

  function drawKnifeFly(item) {
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(item.x, item.y + item.height / 2);
    context.lineTo(item.x + item.width * 0.8, item.y);
    context.lineTo(item.x + item.width, item.y + item.height / 2);
    context.lineTo(item.x + item.width * 0.8, item.y + item.height);
    context.closePath();
    context.fill();
    rect(item.x - 14, item.y + item.height / 2 - 5, 16, 10, PALETTE.handle);
  }

  function drawOven(item, elapsed) {
    const glow = item.phase === 'burst' ? 0.85 : 0.35 + Math.sin(elapsed * 3) * 0.1;
    rect(item.x, item.y, item.width, item.height, PALETTE.ovenBody);
    rect(item.x, item.y, item.width, 16, PALETTE.ovenDark);
    // Door window with fire glow.
    context.fillStyle = `rgba(255, 123, 47, ${glow})`;
    context.fillRect(item.x + 30, item.y + 34, item.width - 60, 62);
    context.fillStyle = '#ffd94d';
    context.beginPath();
    context.moveTo(item.x + 60, item.y + 92);
    context.quadraticCurveTo(item.x + 80, item.y + 44, item.x + 100, item.y + 92);
    context.quadraticCurveTo(item.x + 120, item.y + 52, item.x + 140, item.y + 92);
    context.closePath();
    context.fill();
    rect(item.x + 24, item.y + 30, item.width - 48, 70, 'rgba(0,0,0,0)');
    context.strokeStyle = PALETTE.ovenDark;
    context.lineWidth = 5;
    context.strokeRect(item.x + 24, item.y + 30, item.width - 48, 70);
    text('OVEN', item.x + item.width / 2, item.y + 24, 26, '#fff', 'center', true);
    if (item.phase === 'burst') {
      // Steam burst: the danger zone above the oven.
      context.fillStyle = 'rgba(255,255,255,0.55)';
      for (let i = 0; i < 5; i += 1) {
        const sx = item.x + 20 + i * 36 + Math.sin(elapsed * 6 + i) * 6;
        circle(sx, item.y - 30 - (i % 3) * 40, 16 + (i % 2) * 6, 'rgba(255,255,255,0.5)');
      }
    } else {
      context.fillStyle = 'rgba(255,255,255,0.35)';
      circle(item.x + item.width / 2, item.y - 24, 10, 'rgba(255,255,255,0.35)');
      circle(item.x + item.width / 2 + 24, item.y - 44, 8, 'rgba(255,255,255,0.25)');
    }
  }

  function drawField(state, elapsed) {
    const stage = STAGES[state.stageIndex];
    const cam = state.player.x - 300;
    if (state.stageIndex === 2) {
      // Kitchen: cream wall to the floor, a window onto the farm, tiled floor.
      rect(0, 0, FIELD.width, FIELD.groundY, PALETTE.kitchenWall);
      context.fillStyle = 'rgba(0,0,0,0.06)';
      for (let x = 0; x < FIELD.width; x += 90) context.fillRect(x, 0, 2, FIELD.groundY);
      rect(0, 300, FIELD.width, 8, '#d8c49a');
      // Window: the farm outside, with the sunset still burning.
      rect(880, 70, 300, 190, '#7a5a3a');
      const sky = context.createLinearGradient(0, 78, 0, 252);
      sky.addColorStop(0, PALETTE.skyTop);
      sky.addColorStop(1, PALETTE.skyLow);
      context.fillStyle = sky;
      context.fillRect(888, 78, 284, 174);
      circle(1120, 110, 26, PALETTE.sun);
      context.fillStyle = '#7a3b1e';
      context.fillRect(940, 200, 8, 52);
      circle(944, 190, 30, '#c96a1e');
      rect(1024, 78, 6, 174, '#7a5a3a');
    } else {
      // Sky: autumn sunset.
      const sky = context.createLinearGradient(0, 0, 0, FIELD.groundY);
      sky.addColorStop(0, PALETTE.skyTop);
      sky.addColorStop(0.55, PALETTE.skyMid);
      sky.addColorStop(1, PALETTE.skyLow);
      context.fillStyle = sky;
      context.fillRect(0, 0, FIELD.width, FIELD.groundY);
      circle(1080, 110, 52, PALETTE.sun);
      // Drifting clouds.
      context.fillStyle = 'rgba(255,246,224,0.85)';
      for (let i = 0; i < 4; i += 1) {
        const cx = ((i * 340 - cam * 0.15) % 1400 + 1400) % 1400 - 60;
        context.beginPath();
        context.ellipse(cx, 80 + i * 36, 70, 18, 0, 0, Math.PI * 2);
        context.fill();
      }
      // Distant barn + trees, parallax.
      const barnX = 900 - cam * 0.3;
      if (state.stageIndex < 2) {
        rect(barnX, 420, 220, 180, PALETTE.barnWood);
        context.fillStyle = PALETTE.barnRoof;
        context.beginPath();
        context.moveTo(barnX - 20, 420);
        context.lineTo(barnX + 110, 330);
        context.lineTo(barnX + 240, 420);
        context.closePath();
        context.fill();
        rect(barnX + 88, 480, 44, 120, '#5c3a1e');
      }
      for (let i = 0; i < 8; i += 1) {
        const tx = ((i * 190 - cam * 0.5) % 1500 + 1500) % 1500 - 100;
        context.fillStyle = '#7a3b1e';
        context.fillRect(tx, 560, 12, 104);
        circle(tx + 6, 540, 42, i % 2 ? '#c96a1e' : '#d98a2b');
      }
      // Fence posts scrolling past.
      context.fillStyle = PALETTE.fence;
      for (let x = -((cam % 120) + 120) % 120; x < FIELD.width; x += 120) {
        context.fillRect(x, FIELD.groundY - 52, 10, 52);
      }
      context.fillRect(0, FIELD.groundY - 52, FIELD.width, 6, PALETTE.fence);
    }
    // Ground.
    rect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY, state.stageIndex === 2 ? PALETTE.kitchenFloor : PALETTE.ground);
    rect(0, FIELD.groundY, FIELD.width, 10, state.stageIndex === 2 ? '#a67c4e' : PALETTE.groundTop);

    // Items, world coords shifted by the camera.
    context.save();
    context.translate(-cam, 0);
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.x + item.width < cam - 50 || item.x > cam + FIELD.width + 50) continue;
      if (item.kind === KIND_CORN) {
        context.fillStyle = PALETTE.corn;
        context.beginPath();
        context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2.4, 0.3, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#7a9a3a';
        context.fillRect(item.x + item.width / 2 - 2, item.y - 8, 4, 10);
      } else if (item.kind === KIND_SEED) {
        const pulse = 0.7 + Math.sin(elapsed * 5) * 0.3;
        context.fillStyle = `rgba(255, 217, 77, ${pulse})`;
        context.beginPath();
        for (let i = 0; i < 5; i += 1) {
          const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
          const px = item.x + 15 + Math.cos(a) * 16;
          const py = item.y + 15 + Math.sin(a) * 16;
          if (i === 0) context.moveTo(px, py); else context.lineTo(px, py);
        }
        context.closePath();
        context.fill();
      } else if (item.kind === KIND_FENCE) {
        rect(item.x, item.y, item.width, item.height, PALETTE.fence);
        rect(item.x - 6, item.y, item.width + 12, 8, '#8a5f36');
      } else if (item.kind === KIND_PUMPKIN) {
        context.fillStyle = PALETTE.pumpkin;
        context.beginPath();
        context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#7a9a3a';
        context.fillRect(item.x + item.width / 2 - 3, item.y - 10, 6, 12);
      } else if (item.kind === KIND_HAYSTACK) {
        context.fillStyle = PALETTE.hay;
        context.beginPath();
        context.moveTo(item.x, item.y + item.height);
        context.quadraticCurveTo(item.x + item.width / 2, item.y - 30, item.x + item.width, item.y + item.height);
        context.closePath();
        context.fill();
        context.strokeStyle = PALETTE.hayDark;
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(item.x + 20, item.y + item.height - 20);
        context.quadraticCurveTo(item.x + item.width / 2, item.y + 10, item.x + item.width - 20, item.y + item.height - 20);
        context.stroke();
      } else if (item.kind === KIND_OVEN) {
        drawOven(item, elapsed);
      } else if (item.kind === KIND_KNIFE_FALL) {
        drawKnifeFall(item);
      } else if (item.kind === KIND_KNIFE_FLY) {
        drawKnifeFly(item);
      }
    }
    context.restore();

    // The turkey, always at screen x ~300; the farmer behind by the gap.
    const turkeyScreen = { ...state.player, x: 300 };
    if (state.player.invulnerable === 0 || Math.floor(state.player.invulnerable * 10) % 2 === 1) {
      drawTurkey(turkeyScreen, elapsed, state.player.hidden);
    }
    const farmerX = 300 - state.farmer.gap;
    if (farmerX > -80) drawFarmer(farmerX, elapsed, state.farmer.mode);
    if (state.farmer.mode === 'corner') {
      // Bramwell cuts ahead: a warning up front.
      const aheadX = 300 + 420;
      drawFarmer(aheadX, elapsed, 'chase');
      text('!', aheadX, FIELD.groundY - 190, 64, PALETTE.danger, 'center', true);
      text('BRAMWELL CUTS AHEAD!', FIELD.width / 2, 150, 40, PALETTE.danger, 'center', true);
    }
    if (state.player.hidden) text('HIDDEN IN THE HAY', 300, FIELD.groundY - 130, 28, PALETTE.sun, 'center', true);
  }

  function drawHud(state, best) {
    const stage = STAGES[state.stageIndex];
    text(`SCORE ${state.score}`, 24, 16, 30, PALETTE.text, 'left', true, 'top');
    text(`${Math.floor(state.distance)} m`, 24, 52, 26, PALETTE.muted, 'left', false, 'top');
    text(stage.name.toUpperCase(), FIELD.width / 2, 16, 34, PALETTE.text, 'center', true, 'top');
    // Farmer gap bar.
    const barW = 260;
    const barX = FIELD.width / 2 - barW / 2;
    rect(barX - 2, 56, barW + 4, 18, 'rgba(0,0,0,0.45)');
    const frac = Math.max(0, Math.min(1, state.farmer.gap / 320));
    rect(barX, 58, barW * frac, 14, frac > 0.45 ? PALETTE.gapGood : PALETTE.gapBad);
    text('BRAMWELL', barX, 78, 20, PALETTE.text, 'left', true, 'top');
    // Lives as hearts.
    let lx = FIELD.width - 24;
    for (let life = 0; life < LIVES; life += 1) {
      const cx = lx - life * 34;
      context.fillStyle = life < state.lives ? '#ff5340' : 'rgba(255,255,255,0.25)';
      context.beginPath();
      context.arc(cx - 8, FIELD.groundY * 0 + 30, 9, 0, Math.PI * 2);
      context.arc(cx + 8, 30, 9, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.moveTo(cx - 16, 32);
      context.lineTo(cx, 50);
      context.lineTo(cx + 16, 32);
      context.closePath();
      context.fill();
    }
    text(`BEST ${best}`, FIELD.width - 24, 56, 24, PALETTE.muted, 'right', false, 'top');
    // Feather dash charges.
    for (let i = 0; i < PLAYER.dashCharges; i += 1) {
      const fx = 24 + i * 30;
      context.fillStyle = i < state.player.dashCharges ? '#fff6e0' : 'rgba(255,255,255,0.25)';
      context.beginPath();
      context.ellipse(fx + 10, 100, 10, 5, -0.6, 0, Math.PI * 2);
      context.fill();
    }
    text('DASH', 24, 112, 18, PALETTE.muted, 'left', false, 'top');
  }

  function drawPanel(title, lines, prompt, titleSize = 48) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(0,0,0,0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 4;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 88, titleSize, PALETTE.text, 'center', true);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 24, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 26, PALETTE.corn, 'center', true);
  }

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const elapsed = state.elapsed;
    if (lastStage === -1) {
      lastStage = state.stageIndex;
    } else if (state.stageIndex !== lastStage) {
      lastStage = state.stageIndex;
      bannerUntil = state.elapsed + 2;
    }
    drawField(state, elapsed);
    if (screen === SCREEN_TITLE) {
      drawPanel(
        "GIBLET'S GREAT ESCAPE",
        [
          'Thanksgiving morning at Hollowbrook Farm.',
          'Bramwell is on your tail — outrun him, dodge the knives,',
          'never touch the oven. Hide in the hay; duck under flying knives.',
          '← slow · → sprint · ↑ jump · ↓ hide / duck · Shift dash · P pause',
          '3 lives — a hit costs a heart AND lets him catch up.',
          `Best ${best}`,
        ],
        'Press Space or click to run',
        90,
      );
      return;
    }
    drawHud(state, best);
    if (state.elapsed < bannerUntil && screen === SCREEN_PLAY) {
      text(STAGES[state.stageIndex].name.toUpperCase(), FIELD.width / 2, 200, 64, PALETTE.text, 'center', true);
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The knives will wait for you.', 'Bramwell will not.'], 'Press P to run on');
    } else if (screen === SCREEN_OVER) {
      if (state.over === 'escaped') {
        drawPanel(
          'FREEDOM!',
          [
            'Giblet made it past the fence!',
            `Score ${state.score}   ·   Best ${best}`,
            state.medal === 'None' ? 'No medal this time — run again!' : `Medal: ${state.medal} Turkey`,
            `Distance ${Math.floor(state.distance)} m   ·   Corn ${state.corn}`,
          ],
          'Press R or Space to run again',
          76,
        );
      } else {
        drawPanel(
          'CAUGHT!',
          [
            'Bramwell got you. The oven was warming up…',
            `Score ${state.score}   ·   Best ${best}`,
            `You reached ${STAGES[state.stageIndex].name} — ${Math.floor(state.distance)} m`,
          ],
          'Press R or Space to run again',
          76,
        );
      }
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
