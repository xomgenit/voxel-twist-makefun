// Drawing. The backdrop, the block grid with its bevels and textures, the climber, the aim ghost,
// the HUD (gems, lives, the gravity card with its arrow and countdown) and the title, pause, win
// and lost screens. The renderer reads the game; it never changes it.
import {
  AIR,
  BLOCKS,
  FLIP_PERIOD,
  GEM,
  GEMS,
  GRASS,
  HOTBAR,
  LEAF,
  LIVES,
  MOSS,
  PALETTE,
  PLAYER,
  SAND,
  TILE,
  VIEW,
  WOOD,
} from './config.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const MONO = '"SFMono-Regular", ui-monospace, Consolas, monospace';

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** A deterministic 0..1 value for a cell, so the block texture never flickers between frames. */
function hash(x, y) {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function parse(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shade(hex, amount) {
  const [r, g, b] = parse(hex);
  const mix = (v) => Math.round(amount > 0 ? v + (255 - v) * amount : v * (1 + amount));
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

function alpha(hex, a) {
  const [r, g, b] = parse(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');
  let backdrop = null;

  const panel = (x, y, w, h, radius = 10) => {
    g.fillStyle = PALETTE.hudPanel;
    g.beginPath();
    g.roundRect(x, y, w, h, radius);
    g.fill();
    g.strokeStyle = PALETTE.hudEdge;
    g.lineWidth = 1;
    g.stroke();
  };

  function drawBackdrop(game) {
    if (!backdrop) {
      backdrop = g.createLinearGradient(0, 0, 0, VIEW.height);
      backdrop.addColorStop(0, PALETTE.skyTop);
      backdrop.addColorStop(0.48, PALETTE.skyMiddle);
      backdrop.addColorStop(1, PALETTE.skyBottom);
    }
    g.fillStyle = backdrop;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    // A soft band of light where the two halves of the world meet, and drifting stars behind it.
    const haze = g.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 40, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.8);
    haze.addColorStop(0, 'rgba(79, 227, 208, 0.09)');
    haze.addColorStop(1, 'rgba(79, 227, 208, 0)');
    g.fillStyle = haze;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    g.fillStyle = PALETTE.star;
    for (let i = 0; i < 64; i += 1) {
      const x = (hash(i, 11) * (VIEW.width + 200) - game.camera.x * 0.06) % VIEW.width;
      const y = (hash(i, 23) * (VIEW.height + 200) - game.camera.y * 0.06) % VIEW.height;
      const size = 1 + hash(i, 31) * 1.6;
      g.globalAlpha = 0.25 + hash(i, 41) * 0.5;
      g.fillRect((x + VIEW.width) % VIEW.width, (y + VIEW.height) % VIEW.height, size, size);
    }
    g.globalAlpha = 1;
  }

  function drawTile(id, sx, sy, x, y, time) {
    const block = BLOCKS[id];
    if (id === AIR) return;
    const noise = hash(x, y);
    const lift = (noise - 0.5) * 0.12;

    if (block.name === 'Void') {
      g.fillStyle = '#04050c';
      g.fillRect(sx, sy, TILE + 1, TILE + 1);
      if (noise > 0.55) {
        g.fillStyle = 'rgba(180, 200, 255, 0.5)';
        const px = sx + 4 + hash(y, x) * (TILE - 10);
        const py = sy + 4 + hash(x + 7, y) * (TILE - 10);
        g.fillRect(px, py, 2, 2);
      }
      return;
    }

    if (id === LEAF) {
      g.fillStyle = shade(block.base, lift);
      g.beginPath();
      g.roundRect(sx + 2, sy + 2, TILE - 4, TILE - 4, 7);
      g.fill();
      g.fillStyle = shade(block.trim, 0.05 + noise * 0.08);
      g.fillRect(sx + 6, sy + 6, 7, 6);
      g.fillRect(sx + TILE - 14, sy + TILE - 14, 6, 5);
      return;
    }

    // The body of the block, then a light top-left and a dark bottom-right bevel.
    g.fillStyle = shade(block.base, lift);
    g.fillRect(sx, sy, TILE + 1, TILE + 1);
    g.fillStyle = 'rgba(255, 255, 255, 0.10)';
    g.fillRect(sx, sy, TILE + 1, 3);
    g.fillRect(sx, sy, 3, TILE + 1);
    g.fillStyle = 'rgba(0, 0, 0, 0.20)';
    g.fillRect(sx, sy + TILE - 3, TILE + 1, 3);
    g.fillRect(sx + TILE - 3, sy, 3, TILE + 1);

    if (id === GRASS) {
      g.fillStyle = block.trim;
      g.fillRect(sx + 3, sy + 3, TILE - 5, 6);
      g.fillStyle = 'rgba(0, 0, 0, 0.12)';
      for (let i = 0; i < 3; i += 1) g.fillRect(sx + 5 + hash(x, y + i) * (TILE - 12), sy + 10 + i * 3, 3, 2);
    } else if (id === MOSS) {
      g.fillStyle = block.trim;
      g.fillRect(sx + 3, sy + TILE - 9, TILE - 5, 6);
      g.fillStyle = 'rgba(0, 0, 0, 0.12)';
      for (let i = 0; i < 3; i += 1) g.fillRect(sx + 5 + hash(x + i, y) * (TILE - 12), sy + TILE - 13 - i * 3, 3, 2);
    } else if (id === SAND) {
      g.fillStyle = alpha('#8a6f35', 0.5);
      for (let i = 0; i < 4; i += 1) {
        const px = sx + 3 + hash(x + i * 3, y) * (TILE - 7);
        const py = sy + 4 + hash(x, y + i * 5) * (TILE - 8);
        g.fillRect(px, py, 2, 2);
      }
    } else if (id === WOOD) {
      g.fillStyle = alpha('#3d2a17', 0.55);
      g.fillRect(sx + 7, sy + 3, 2, TILE - 6);
      g.fillRect(sx + TILE - 11, sy + 3, 2, TILE - 6);
      g.fillStyle = alpha('#c49a63', 0.5);
      g.fillRect(sx + 13, sy + 8 + noise * 8, 6, 2);
    } else if (id === GEM) {
      const pulse = 0.65 + 0.35 * Math.sin(time * 3.4 + x * 1.7 + y);
      g.save();
      g.shadowColor = alpha(block.base, 0.9);
      g.shadowBlur = 14 * pulse;
      g.translate(sx + TILE / 2, sy + TILE / 2);
      g.rotate(Math.PI / 4);
      const size = 9 + pulse * 2;
      g.fillStyle = shade(block.trim, 0.1);
      g.fillRect(-size, -size, size * 2, size * 2);
      g.fillStyle = block.base;
      g.fillRect(-size + 3, -size + 3, size * 2 - 6, size * 2 - 6);
      g.fillStyle = 'rgba(255, 255, 255, 0.65)';
      g.fillRect(-size + 4, -size + 4, 4, 4);
      g.restore();
    } else if (id > GRASS) {
      // Stone and dirt get a couple of darker specks so large fills are not flat.
      g.fillStyle = 'rgba(0, 0, 0, 0.10)';
      for (let i = 0; i < 2; i += 1) {
        const px = sx + 5 + hash(x * 3 + i, y) * (TILE - 12);
        const py = sy + 5 + hash(x, y * 3 + i) * (TILE - 12);
        g.fillRect(px, py, 4, 3);
      }
    }
  }

  function drawWorld(game) {
    const { camera, world } = game;
    const shake = game.run.shake > 0 ? Math.sin(game.run.time * 60) * game.run.shake * 12 : 0;
    const x0 = Math.max(0, Math.floor(camera.x / TILE) - 1);
    const y0 = Math.max(0, Math.floor(camera.y / TILE) - 1);
    const x1 = Math.min(world.width - 1, Math.ceil((camera.x + VIEW.width) / TILE) + 1);
    const y1 = Math.min(world.height - 1, Math.ceil((camera.y + VIEW.height) / TILE) + 1);
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id === AIR) continue;
        const sx = Math.round(x * TILE - camera.x) + shake;
        const sy = Math.round(y * TILE - camera.y);
        drawTile(id, sx, sy, x, y, game.run.time);
      }
    }
  }

  function drawPlayer(game) {
    const b = game.player.body;
    const shake = game.run.shake > 0 ? Math.sin(game.run.time * 60) * game.run.shake * 12 : 0;
    const w = PLAYER.width * TILE;
    const h = PLAYER.height * TILE;
    const px = b.x * TILE - game.camera.x + shake;
    const py = b.y * TILE - game.camera.y;

    g.save();
    g.translate(px + w / 2, py + h / 2);
    if (game.gravity.state.dir < 0) g.rotate(Math.PI);
    g.translate(-w / 2, -h / 2);

    const swing = b.onGround && Math.abs(b.vx) > 0.4 ? Math.sin(b.walking) * 4 : 0;

    // Boots.
    g.fillStyle = PALETTE.boot;
    g.fillRect(2, h - 13 + swing, 8, 13);
    g.fillRect(w - 10, h - 13 - swing, 8, 13);

    // Backpack and scarf tail, always trailing against the walk.
    g.fillStyle = PALETTE.suitDark;
    g.beginPath();
    g.roundRect(-2, 15, 7, h * 0.5, 3);
    g.fill();
    g.fillStyle = PALETTE.scarf;
    g.fillRect(b.facing > 0 ? -4 : w - 4, 19, 6, 16 - Math.min(6, Math.abs(b.vx)));

    // Suit.
    g.fillStyle = PALETTE.suit;
    g.beginPath();
    g.roundRect(1, 12, w - 2, h - 24, 5);
    g.fill();
    g.fillStyle = PALETTE.suitDark;
    g.fillRect(4, 30, w - 8, 4);
    g.fillStyle = PALETTE.accent;
    g.fillRect(w / 2 - 2, 38, 4, 4);

    // Helmet and visor.
    g.fillStyle = PALETTE.helmet;
    g.beginPath();
    g.roundRect(0, 0, w, 19, 6);
    g.fill();
    g.fillStyle = shade(PALETTE.helmet, 0.18);
    g.fillRect(3, 2, w - 6, 4);
    g.fillStyle = PALETTE.visor;
    g.beginPath();
    g.roundRect(b.facing > 0 ? w - 14 : 4, 6, 10, 8, 3);
    g.fill();
    g.fillStyle = 'rgba(255, 255, 255, 0.75)';
    g.fillRect(b.facing > 0 ? w - 12 : 6, 8, 3, 2);
    g.restore();
  }

  function drawAim(game, mouse) {
    const cell = game.cellAt(mouse.x, mouse.y);
    if (!game.player.reaches(cell.x, cell.y)) return;
    const sx = Math.round(cell.x * TILE - game.camera.x);
    const sy = Math.round(cell.y * TILE - game.camera.y);
    const { id, count } = game.inventory.selected();

    if (mouse.down) {
      g.fillStyle = 'rgba(255, 255, 255, 0.10)';
      g.fillRect(sx, sy, TILE, TILE);
    } else if (count > 0 && game.world.get(cell.x, cell.y) === AIR) {
      g.globalAlpha = 0.28;
      drawTile(id, sx, sy, cell.x, cell.y, game.run.time);
      g.globalAlpha = 1;
    }

    g.strokeStyle = mouse.down ? PALETTE.warn : 'rgba(255, 255, 255, 0.85)';
    g.lineWidth = 2;
    g.strokeRect(sx + 1.5, sy + 1.5, TILE - 3, TILE - 3);
    g.fillStyle = mouse.down ? PALETTE.warn : 'rgba(255, 255, 255, 0.85)';
    g.fillRect(sx + TILE / 2 - 1, sy - 5, 2, 6);
    g.fillRect(sx + TILE / 2 - 1, sy + TILE - 1, 2, 6);
  }

  function heart(cx, cy, size, filled) {
    g.save();
    g.translate(cx, cy);
    g.beginPath();
    g.moveTo(0, size * 0.32);
    g.bezierCurveTo(size * 0.05, size * 0.02, size * 0.55, -size * 0.12, size * 0.5, size * 0.26);
    g.bezierCurveTo(size * 0.46, size * 0.52, size * 0.16, size * 0.72, 0, size * 0.95);
    g.bezierCurveTo(-size * 0.16, size * 0.72, -size * 0.46, size * 0.52, -size * 0.5, size * 0.26);
    g.bezierCurveTo(-size * 0.55, -size * 0.12, -size * 0.05, size * 0.02, 0, size * 0.32);
    g.closePath();
    g.fillStyle = filled ? PALETTE.danger : 'rgba(255, 255, 255, 0.14)';
    g.fill();
    g.restore();
  }

  function gravityArrow(x, y, dir, size, color) {
    g.save();
    g.translate(x, y);
    g.fillStyle = color;
    g.beginPath();
    if (dir > 0) {
      g.moveTo(0, size);
      g.lineTo(-size * 0.8, -size * 0.3);
      g.lineTo(-size * 0.32, -size * 0.3);
      g.lineTo(-size * 0.32, -size);
      g.lineTo(size * 0.32, -size);
      g.lineTo(size * 0.32, -size * 0.3);
      g.lineTo(size * 0.8, -size * 0.3);
    } else {
      g.moveTo(0, -size);
      g.lineTo(-size * 0.8, size * 0.3);
      g.lineTo(-size * 0.32, size * 0.3);
      g.lineTo(-size * 0.32, size);
      g.lineTo(size * 0.32, size);
      g.lineTo(size * 0.32, size * 0.3);
      g.lineTo(size * 0.8, size * 0.3);
    }
    g.closePath();
    g.fill();
    g.restore();
  }

  function drawHud(game) {
    const { run, gravity } = game;

    // Gems, top left.
    panel(18, 16, 250, 74);
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillStyle = PALETTE.text;
    g.font = `600 15px ${FONT}`;
    g.fillText('GEMS', 34, 38);
    g.font = `700 26px ${FONT}`;
    g.fillText(`${run.gems}/${GEMS}`, 34, 66);
    for (let i = 0; i < GEMS; i += 1) {
      const cx = 120 + i * 23;
      const filled = i < run.gems;
      g.save();
      g.translate(cx, 62);
      g.rotate(Math.PI / 4);
      g.fillStyle = filled ? PALETTE.accent : 'rgba(255, 255, 255, 0.12)';
      if (filled) {
        g.shadowColor = alpha(PALETTE.accent, 0.9);
        g.shadowBlur = 8;
      }
      g.fillRect(-6, -6, 12, 12);
      g.restore();
    }

    // Lives, top left under the gems.
    panel(18, 98, 132, 46);
    g.font = `600 13px ${FONT}`;
    g.fillStyle = PALETTE.muted;
    g.fillText('LIVES', 32, 121);
    for (let i = 0; i < LIVES; i += 1) heart(88 + i * 22, 113, 15, i < run.lives);

    // Gravity card, top right.
    const warn = gravity.warning();
    const pulse = 0.55 + 0.45 * Math.sin(run.time * 9);
    const accent = warn ? PALETTE.warn : PALETTE.accent;
    const cardW = 268;
    panel(VIEW.width - cardW - 18, 16, cardW, 96);
    if (warn) {
      g.save();
      g.globalAlpha = 0.22 * pulse;
      g.fillStyle = PALETTE.warn;
      g.beginPath();
      g.roundRect(VIEW.width - cardW - 18, 16, cardW, 96, 10);
      g.fill();
      g.restore();
    }
    gravityArrow(VIEW.width - cardW + 8, 54, gravity.state.dir, 17, accent);
    g.textAlign = 'left';
    g.font = `700 19px ${FONT}`;
    g.fillStyle = PALETTE.text;
    g.fillText(`GRAVITY ${gravity.state.dir > 0 ? 'DOWN' : 'UP'}`, VIEW.width - cardW + 34, 46);
    g.font = `500 13px ${FONT}`;
    g.fillStyle = warn ? PALETTE.warn : PALETTE.muted;
    g.fillText(warn ? `FLIP IN ${Math.max(0, gravity.state.timer).toFixed(1)}s` : `FLIP IN ${Math.ceil(gravity.state.timer)}s`, VIEW.width - cardW + 34, 68);

    // A thin bar draining toward the flip.
    const barX = VIEW.width - cardW + 34;
    const barY = 82;
    const barW = cardW - 62;
    g.fillStyle = 'rgba(255, 255, 255, 0.10)';
    g.fillRect(barX, barY, barW, 6);
    g.fillStyle = accent;
    g.fillRect(barX, barY, barW * Math.max(0, Math.min(1, gravity.state.timer / FLIP_PERIOD)), 6);

    // Hotbar, bottom middle.
    const slotW = 62;
    const total = HOTBAR.length * (slotW + 8) - 8;
    const startX = VIEW.width / 2 - total / 2;
    const y = VIEW.height - 78;
    HOTBAR.forEach((id, i) => {
      const x = startX + i * (slotW + 8);
      const active = i === game.inventory.state.slot;
      g.fillStyle = active ? 'rgba(24, 34, 56, 0.92)' : 'rgba(8, 12, 24, 0.72)';
      g.beginPath();
      g.roundRect(x, y, slotW, slotW, 8);
      g.fill();
      g.strokeStyle = active ? PALETTE.accent : PALETTE.hudEdge;
      g.lineWidth = active ? 2.5 : 1;
      g.stroke();

      g.globalAlpha = game.inventory.state.counts[id] > 0 ? 1 : 0.3;
      const swatch = 30;
      g.fillStyle = BLOCKS[id].base;
      g.beginPath();
      g.roundRect(x + slotW / 2 - swatch / 2, y + 9, swatch, swatch, 5);
      g.fill();
      g.fillStyle = BLOCKS[id].trim;
      g.fillRect(x + slotW / 2 - swatch / 2 + 3, y + 12, swatch - 6, 5);
      g.globalAlpha = 1;

      g.fillStyle = PALETTE.muted;
      g.font = `600 11px ${FONT}`;
      g.textAlign = 'left';
      g.fillText(String(i + 1), x + 6, y + 14);
      g.fillStyle = PALETTE.text;
      g.font = `700 14px ${FONT}`;
      g.textAlign = 'right';
      g.fillText(String(game.inventory.state.counts[id]), x + slotW - 6, y + slotW - 6);
    });

    // Toast, under the top row.
    if (run.message) {
      g.globalAlpha = Math.min(1, run.messageLeft / 0.4);
      g.font = `600 17px ${FONT}`;
      g.textAlign = 'center';
      const w = g.measureText(run.message).width + 32;
      g.fillStyle = 'rgba(8, 12, 24, 0.78)';
      g.beginPath();
      g.roundRect(VIEW.width / 2 - w / 2, 122, w, 36, 18);
      g.fill();
      g.fillStyle = PALETTE.text;
      g.fillText(run.message, VIEW.width / 2, 145);
      g.globalAlpha = 1;
    }

    // The warning band and the flash of a flip.
    if (warn) {
      const glow = g.createLinearGradient(0, 0, 0, VIEW.height);
      glow.addColorStop(0, alpha(PALETTE.warn, 0.22 * pulse));
      glow.addColorStop(0.22, alpha(PALETTE.warn, 0));
      glow.addColorStop(0.78, alpha(PALETTE.warn, 0));
      glow.addColorStop(1, alpha(PALETTE.warn, 0.22 * pulse));
      g.fillStyle = glow;
      g.fillRect(0, 0, VIEW.width, VIEW.height);
      g.textAlign = 'center';
      g.font = `800 20px ${FONT}`;
      g.fillStyle = alpha(PALETTE.warn, 0.55 + 0.45 * pulse);
      g.fillText('GRAVITY SHIFT', VIEW.width / 2, 196);
    }
    if (gravity.state.flash > 0) {
      g.fillStyle = `rgba(180, 255, 245, ${gravity.state.flash * 0.32})`;
      g.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  function dim(amount = 0.72) {
    g.fillStyle = `rgba(4, 8, 18, ${amount})`;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function centered(text, x, y, font, color) {
    g.font = font;
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillText(text, x, y);
  }

  function keyRow(x, y, key, label, accent) {
    g.textAlign = 'right';
    g.font = `700 15px ${MONO}`;
    g.fillStyle = accent;
    g.fillText(key, x, y);
    g.textAlign = 'left';
    g.font = `500 15px ${FONT}`;
    g.fillStyle = PALETTE.text;
    g.fillText(label, x + 18, y);
  }

  function drawTitle(game, best) {
    dim(0.74);
    const cx = VIEW.width / 2;

    // Floating block motif behind the title.
    const blocks = ['#5fae4a', '#d7bf78', '#6b7280', '#3fd8c6', '#75502f'];
    blocks.forEach((color, i) => {
      const bob = Math.sin(game.run.time * 1.4 + i * 1.1) * 7;
      const size = 30 + (i % 2) * 8;
      const x = cx - 210 + i * 105;
      g.save();
      g.globalAlpha = 0.85;
      g.fillStyle = color;
      g.beginPath();
      g.roundRect(x - size / 2, 150 + bob, size, size, 6);
      g.fill();
      g.fillStyle = 'rgba(255, 255, 255, 0.18)';
      g.fillRect(x - size / 2, 150 + bob, size, 4);
      g.restore();
    });

    centered('BLOCKBOUND', cx, 250, `800 82px ${FONT}`, PALETTE.text);
    centered('GRAVITY  FLIP', cx, 292, `700 24px ${FONT}`, PALETTE.accent);
    centered('Dig six gems out of the floor and the mirrored ceiling above you.', cx, 330, `500 17px ${FONT}`, PALETTE.muted);

    panel(cx - 300, 366, 600, 206, 14);
    keyRow(cx - 30, 398, 'A  D', 'walk left and right', PALETTE.accent);
    keyRow(cx - 30, 428, 'W / SPACE', 'jump', PALETTE.accent);
    keyRow(cx - 30, 458, 'LEFT CLICK', 'dig the aimed block', PALETTE.accent);
    keyRow(cx - 30, 488, 'RIGHT CLICK', 'build the selected block', PALETTE.accent);
    keyRow(cx - 30, 518, '1 - 4', 'choose dirt, sand, stone or wood', PALETTE.accent);
    keyRow(cx - 30, 548, 'P', 'pause', PALETTE.accent);

    centered('Gravity inverts every 18 seconds. When it does, sand and you fall upward.', cx, 606, `600 16px ${FONT}`, PALETTE.warn);
    const pulse = 0.6 + 0.4 * Math.sin(game.run.time * 4);
    g.globalAlpha = pulse;
    centered('PRESS SPACE OR CLICK TO BEGIN', cx, 650, `800 22px ${FONT}`, PALETTE.text);
    g.globalAlpha = 1;
    centered(`seed ${game.seed}${best > 0 ? `   ·   best ${formatTime(best)}` : ''}`, cx, 690, `500 14px ${FONT}`, PALETTE.muted);
  }

  function drawPaused() {
    dim(0.66);
    centered('PAUSED', VIEW.width / 2, 330, `800 56px ${FONT}`, PALETTE.text);
    centered('Press P or Space to keep climbing', VIEW.width / 2, 382, `500 20px ${FONT}`, PALETTE.muted);
  }

  function drawWon(game) {
    dim(0.76);
    const cx = VIEW.width / 2;
    const pulse = 0.7 + 0.3 * Math.sin(game.run.time * 3);
    g.save();
    g.translate(cx, 210);
    g.rotate(Math.PI / 4);
    g.fillStyle = PALETTE.accent;
    g.shadowColor = alpha(PALETTE.accent, 0.9);
    g.shadowBlur = 34 * pulse;
    g.fillRect(-34, -34, 68, 68);
    g.fillStyle = 'rgba(255, 255, 255, 0.6)';
    g.fillRect(-30, -30, 12, 12);
    g.restore();

    centered('ALL SIX GEMS FOUND', cx, 320, `800 54px ${FONT}`, PALETTE.text);
    centered('You read the island upside down and dug it inside out.', cx, 366, `500 19px ${FONT}`, PALETTE.muted);
    centered(`Time ${formatTime(game.run.time)}    ·    Lives left ${game.run.lives}    ·    ${game.run.dug} dug, ${game.run.placed} built`, cx, 420, `600 18px ${FONT}`, PALETTE.accent);
    centered('PRESS SPACE TO PLAY AGAIN', cx, 500, `800 22px ${FONT}`, PALETTE.text);
  }

  function drawLost(game) {
    dim(0.78);
    const cx = VIEW.width / 2;
    centered('LOST TO THE VOID', cx, 300, `800 58px ${FONT}`, PALETTE.danger);
    centered('Three falls and the island keeps what is left.', cx, 348, `500 19px ${FONT}`, PALETTE.muted);
    centered(`${game.run.gems} of ${GEMS} gems in ${formatTime(game.run.time)}`, cx, 404, `700 24px ${FONT}`, PALETTE.text);
    centered('PRESS SPACE TO TRY AGAIN', cx, 484, `800 22px ${FONT}`, PALETTE.text);
  }

  /** Paint one frame of the game. */
  function draw(game, mouse, best = 0) {
    drawBackdrop(game);
    drawWorld(game);
    if (game.run.mode === MODE_PLAY || game.run.mode === MODE_PAUSED) {
      drawPlayer(game);
      drawAim(game, mouse);
    } else {
      drawPlayer(game);
    }
    if (game.run.mode === MODE_PLAY) drawHud(game);
    else if (game.run.mode === MODE_PAUSED) {
      drawHud(game);
      drawPaused();
    } else if (game.run.mode === MODE_TITLE) drawTitle(game, best);
    else if (game.run.mode === MODE_WON) drawWon(game);
    else if (game.run.mode === MODE_LOST) drawLost(game);
  }

  return { draw };
}
