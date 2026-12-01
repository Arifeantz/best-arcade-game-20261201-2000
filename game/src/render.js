// Lantern Diver — render.
// One clear job: everything the player sees. Canvas drawing only: the reef,
// the diver, pearls and jellies, particles, the HUD (score top, lives in a
// corner, wave number) and the title / game-over screens. No game logic.

import { WORLD, DIVER, COLORS } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  g.addColorStop(0, COLORS.deepTop);
  g.addColorStop(1, COLORS.deepBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  // God rays from the surface.
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = '#bfe9ff';
  for (let i = 0; i < 4; i++) {
    const x = 120 + i * 230 + Math.sin(world.time * 0.3 + i * 2) * 24;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 90, 0);
    ctx.lineTo(x + 190, WORLD.height);
    ctx.lineTo(x + 40, WORLD.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Sandy floor.
  ctx.fillStyle = COLORS.sand;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.floorY);
  ctx.quadraticCurveTo(240, WORLD.floorY - 14, 480, WORLD.floorY);
  ctx.quadraticCurveTo(720, WORLD.floorY + 10, WORLD.width, WORLD.floorY - 6);
  ctx.lineTo(WORLD.width, WORLD.height);
  ctx.lineTo(0, WORLD.height);
  ctx.closePath();
  ctx.fill();

  // Swaying seaweed silhouettes.
  for (const s of world.seaweed) {
    const sway = Math.sin(s.phase) * 10 + s.lean;
    ctx.strokeStyle = '#0e4d3f';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.x, WORLD.height);
    ctx.quadraticCurveTo(s.x + sway * 0.4, WORLD.height - s.height * 0.6, s.x + sway, WORLD.height - s.height);
    ctx.stroke();
    ctx.strokeStyle = '#146b55';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(s.x + 12, WORLD.height);
    ctx.quadraticCurveTo(s.x + 12 + sway * 0.5, WORLD.height - s.height * 0.45, s.x + 12 + sway * 0.8, WORLD.height - s.height * 0.75);
    ctx.stroke();
  }

  // Rising bubbles.
  for (const b of world.bubbles) {
    ctx.strokeStyle = 'rgba(191,233,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawPearl(ctx, p, time) {
  const glow = p.golden ? COLORS.goldGlow : COLORS.pearlGlow;
  const core = p.golden ? COLORS.gold : COLORS.pearl;
  const pulse = 1 + Math.sin(p.bob * 2) * 0.08;
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = 18;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r * 0.72 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(p.x - p.r * 0.25, p.y - p.r * 0.28, p.r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  if (p.golden) {
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 5, time * 2, time * 2 + Math.PI * 1.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawJelly(ctx, j) {
  const squish = 1 + Math.sin(j.pulse) * 0.12;
  ctx.save();
  ctx.translate(j.x, j.y);
  ctx.shadowColor = COLORS.jelly;
  ctx.shadowBlur = 16;
  // Dome.
  ctx.fillStyle = COLORS.jelly;
  ctx.beginPath();
  ctx.arc(0, 0, j.r * squish, Math.PI, 0);
  ctx.quadraticCurveTo(j.r * squish, j.r * 0.45, 0, j.r * 0.35);
  ctx.quadraticCurveTo(-j.r * squish, j.r * 0.45, -j.r * squish, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Glowing core.
  ctx.fillStyle = COLORS.jellyCore;
  ctx.beginPath();
  ctx.arc(0, -j.r * 0.25, j.r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  // Eyes: the nearest threat reads at a glance.
  ctx.fillStyle = '#2b0a24';
  ctx.beginPath();
  ctx.arc(-j.r * 0.32, -j.r * 0.1, 3.4, 0, Math.PI * 2);
  ctx.arc(j.r * 0.32, -j.r * 0.1, 3.4, 0, Math.PI * 2);
  ctx.fill();
  // Tentacles.
  ctx.strokeStyle = 'rgba(255,122,217,0.85)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let t = -2; t <= 2; t++) {
    const x0 = t * (j.r * 0.36);
    const wave = Math.sin(j.pulse * 1.3 + t) * 7;
    ctx.beginPath();
    ctx.moveTo(x0, j.r * 0.3);
    ctx.quadraticCurveTo(x0 + wave, j.r * 0.9, x0 + wave * 1.4, j.r * 1.35);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDiver(ctx, world) {
  const d = world.diver;
  ctx.save();
  if (d.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.translate(d.x, d.y);

  // Lantern glow around the diver.
  const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 110);
  glow.addColorStop(0, 'rgba(255,233,168,0.34)');
  glow.addColorStop(1, 'rgba(255,233,168,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 110, 0, Math.PI * 2);
  ctx.fill();

  // Flippers, kicking.
  const kick = Math.sin(d.kick) * 7;
  ctx.fillStyle = '#e8a33d';
  ctx.beginPath();
  ctx.ellipse(-DIVER.radius * 0.9 * d.face, 12 + kick * 0.4, 12, 6, d.face * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-DIVER.radius * 0.9 * d.face, 12 - kick * 0.4, 12, 6, -d.face * 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Body: amber suit.
  ctx.fillStyle = COLORS.diverSuit;
  ctx.beginPath();
  ctx.ellipse(0, 2, DIVER.radius * 0.95, DIVER.radius * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c77f1a';
  ctx.fillRect(-DIVER.radius * 0.7, 6, DIVER.radius * 1.4, 5);

  // Helmet dome with glass.
  ctx.fillStyle = '#f7f3e8';
  ctx.beginPath();
  ctx.arc(2 * d.face, -10, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.diverGlass;
  ctx.beginPath();
  ctx.arc(6 * d.face, -10, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#12333a';
  ctx.beginPath();
  ctx.arc(8 * d.face, -11, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(3 * d.face, -14, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Hand lantern, swinging ahead.
  const swing = Math.sin(world.time * 3) * 4;
  ctx.strokeStyle = '#8a6d1f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(10 * d.face, 2);
  ctx.lineTo(24 * d.face, 10 + swing);
  ctx.stroke();
  ctx.save();
  ctx.shadowColor = COLORS.lantern;
  ctx.shadowBlur = 16;
  ctx.fillStyle = COLORS.lantern;
  ctx.beginPath();
  ctx.arc(26 * d.face, 12 + swing, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();

  // Flare ring while the lantern is charged and ready.
  if (world.lantern >= 1 && world.state === 'playing') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,233,168,0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(d.x, d.y, DIVER.flareRadius, world.time * 0.8, world.time * 0.8 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  // Top bar.
  ctx.fillStyle = 'rgba(3,22,29,0.72)';
  ctx.fillRect(0, 0, WORLD.width, WORLD.hudHeight);
  ctx.fillStyle = 'rgba(126,240,193,0.35)';
  ctx.fillRect(0, WORLD.hudHeight - 2, WORLD.width, 2);

  // Lives, top-left corner, as hearts.
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  for (let i = 0; i < world.lives; i++) {
    const x = 28 + i * 34;
    const y = 36;
    ctx.fillStyle = '#ff5d7a';
    ctx.beginPath();
    ctx.arc(x - 6, y - 4, 7, 0, Math.PI * 2);
    ctx.arc(x + 6, y - 4, 7, 0, Math.PI * 2);
    ctx.moveTo(x - 12, y - 1);
    ctx.lineTo(x, y + 11);
    ctx.lineTo(x + 12, y - 1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('LIVES', 20, 58);

  // Score, top centre.
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('SCORE', WORLD.width / 2, 22);
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(String(world.score).padStart(6, '0'), WORLD.width / 2, 54);

  // Combo meter under the score.
  if (world.combo >= 2) {
    ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#7ef0c1';
    const w = 120 * (world.comboTimer / 2.5);
    ctx.fillText(`COMBO x${world.combo}`, WORLD.width / 2, WORLD.hudHeight + 18);
    ctx.fillStyle = 'rgba(126,240,193,0.35)';
    ctx.fillRect(WORLD.width / 2 - 60, WORLD.hudHeight + 22, 120, 5);
    ctx.fillStyle = '#7ef0c1';
    ctx.fillRect(WORLD.width / 2 - 60, WORLD.hudHeight + 22, Math.max(0, w), 5);
  }

  // Wave, top-right corner.
  ctx.textAlign = 'right';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('WAVE', WORLD.width - 20, 22);
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(String(world.wave), WORLD.width - 20, 54);

  // Lantern charge, bottom-left.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('LANTERN — SPACE = FLARE', 20, WORLD.height - 34);
  ctx.fillStyle = 'rgba(255,233,168,0.25)';
  roundRect(ctx, 20, WORLD.height - 28, 180, 10, 5);
  ctx.fill();
  ctx.fillStyle = world.lantern >= 1 ? '#ffe9a8' : '#c99a2e';
  roundRect(ctx, 20, WORLD.height - 28, 180 * world.lantern, 10, 5);
  ctx.fill();
  if (world.lantern >= 1) {
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('FLARE READY!', 210, WORLD.height - 18);
  }

  // Wave progress: pearls left in this wave, bottom-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(`PEARLS ${world.pearlsThisWave}/10 THIS WAVE`, WORLD.width - 20, WORLD.height - 18);
}

function drawBanner(ctx, world) {
  if (world.bannerTimer <= 0 || !world.banner) return;
  const alpha = Math.min(1, world.bannerTimer * 2);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.waveBanner;
  ctx.shadowColor = '#7ef0c1';
  ctx.shadowBlur = 18;
  ctx.fillText(world.banner, WORLD.width / 2, 150);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(2,14,19,0.55)';
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = '#ff9f1c';
  ctx.shadowBlur = 24;
  ctx.fillText('LANTERN DIVER', WORLD.width / 2, 220);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Pearls of the Deep', WORLD.width / 2, 258);
  ctx.font = '19px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('Swim with ARROWS / WASD or your MOUSE. Catch pearls, chain combos,', WORLD.width / 2, 320);
  ctx.fillText('graze jellyfish for CLOSE bonuses — but one touch stings. SPACE fires', WORLD.width / 2, 346);
  ctx.fillText('a FLARE when your lantern is full. 3 lives. How deep can you go?', WORLD.width / 2, 372);
  ctx.fillStyle = '#7ef0c1';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  const blink = 0.65 + Math.sin(world.time * 4) * 0.35;
  ctx.globalAlpha = blink;
  ctx.fillText('PRESS ENTER OR CLICK TO DIVE', WORLD.width / 2, 440);
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('M = mute · R = restart · an original arcade game, drawn and sounded in code', WORLD.width / 2, 500);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(20,4,10,0.62)';
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d7a';
  ctx.font = 'bold 58px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = '#ff5d5d';
  ctx.shadowBlur = 22;
  ctx.fillText('GAME OVER', WORLD.width / 2, 200);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(world.deathCause || 'The reef claims another diver', WORLD.width / 2, 244);
  ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('FINAL SCORE', WORLD.width / 2, 300);
  ctx.font = 'bold 52px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(String(world.score).padStart(6, '0'), WORLD.width / 2, 356);
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(`Wave ${world.wave}  ·  ${world.pearlsCollected} pearls  ·  ${world.nearMisses} close calls  ·  best combo x${world.comboBest}`, WORLD.width / 2, 404);
  if (world.score >= world.best && world.score > 0) {
    ctx.fillStyle = '#7ef0c1';
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('★ NEW BEST ★', WORLD.width / 2, 438);
  }
  const blink = 0.65 + Math.sin(world.time * 4) * 0.35;
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#7ef0c1';
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PRESS R OR ENTER TO DIVE AGAIN', WORLD.width / 2, 500);
  ctx.globalAlpha = 1;
}

export function drawGame(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world);
  for (const p of world.pearls) drawPearl(ctx, p, world.time);
  for (const j of world.jellies) drawJelly(ctx, j);
  drawDiver(ctx, world);
  drawParticles(ctx, world);
  drawFloaters(ctx, world);
  ctx.restore();

  drawHud(ctx, world);
  drawBanner(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'gameover') drawGameOver(ctx, world);

  // Red flash on taking a hit.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255,40,60,${world.flash * 0.35})`;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  }
}
