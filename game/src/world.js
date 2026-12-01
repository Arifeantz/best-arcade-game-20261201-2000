// Lantern Diver — world.
// One clear job: the simulation. Entities, spawning, movement, collisions,
// scoring, combos, near-misses, flares, waves, lives and game over. It
// knows nothing about drawing or sound; it reports events the main loop
// turns into sound and particles.

import { WORLD, DIVER, PEARL, JELLY, WAVES, LIVES } from './config.js';

function rand(min, max) {
  return min + Math.random() * (max - min);
}

export function createWorld() {
  const world = {
    state: 'title', // title | playing | waveclear | gameover
    time: 0,
    score: 0,
    best: 0,
    lives: LIVES.start,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    comboBest: 0,
    lantern: 0, // 0..1 charge; full charge enables a flare
    pearlsCollected: 0,
    pearlsThisWave: 0,
    nearMisses: 0,
    flaresUsed: 0,
    jelliesCleared: 0,
    shake: 0,
    flash: 0,
    banner: '',
    bannerTimer: 0,
    deathCause: '',
    demo: false, // attract-mode autopilot behind the title screen
    diver: {
      x: DIVER.startX,
      y: DIVER.startY,
      vx: 0,
      vy: 0,
      face: 1,
      kick: 0,
      invulnerable: 0,
    },
    pearls: [],
    jellies: [],
    bubbles: [],
    particles: [],
    floaters: [], // floating score popups: {x, y, text, color, life}
    pearlTimer: 0,
    jellyTimer: 0,
    seaweed: [],
  };

  // Fixed seaweed silhouettes so the reef reads the same every run.
  for (let i = 0; i < 9; i++) {
    world.seaweed.push({
      x: 30 + i * 108 + rand(-24, 24),
      height: rand(70, 150),
      phase: rand(0, Math.PI * 2),
      lean: rand(-14, 14),
    });
  }

  function spawnPearl() {
    const golden = Math.random() < PEARL.goldenChance;
    world.pearls.push({
      x: rand(40, WORLD.width - 40),
      y: -20,
      r: golden ? PEARL.radius + 3 : PEARL.radius,
      golden,
      fall: PEARL.fallSpeed * (1 + (world.wave - 1) * WAVES.speedGrowth) * rand(0.85, 1.2),
      phase: rand(0, Math.PI * 2),
      baseX: 0,
      bob: rand(0, Math.PI * 2),
    });
    const p = world.pearls[world.pearls.length - 1];
    p.baseX = p.x;
  }

  function spawnJelly() {
    world.jellies.push({
      x: rand(50, WORLD.width - 50),
      y: -30,
      r: JELLY.radius,
      fall: JELLY.fallSpeed * (1 + (world.wave - 1) * WAVES.speedGrowth) * rand(0.85, 1.15),
      phase: rand(0, Math.PI * 2),
      pulse: rand(0, Math.PI * 2),
      drift: rand(-18, 18),
      nearMissed: false,
      squish: 1,
    });
  }

  function spawnBubble() {
    world.bubbles.push({
      x: rand(20, WORLD.width - 20),
      y: WORLD.height + 8,
      r: rand(2, 6),
      speed: rand(18, 55),
      wobble: rand(0, Math.PI * 2),
    });
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const s = rand(speed * 0.3, speed);
      world.particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 30,
        life: rand(0.35, 0.8),
        maxLife: 0.8,
        color,
        r: rand(2, 5),
      });
    }
  }

  function floater(x, y, text, color) {
    world.floaters.push({ x, y, text, color, life: 1.1 });
  }

  function resetRun() {
    world.score = 0;
    world.lives = LIVES.start;
    world.wave = 1;
    world.combo = 0;
    world.comboTimer = 0;
    world.comboBest = 0;
    world.lantern = 0;
    world.pearlsCollected = 0;
    world.pearlsThisWave = 0;
    world.nearMisses = 0;
    world.flaresUsed = 0;
    world.jelliesCleared = 0;
    world.deathCause = '';
    world.pearls = [];
    world.jellies = [];
    world.particles = [];
    world.floaters = [];
    world.pearlTimer = 0.4;
    world.jellyTimer = 1.6;
    world.diver.x = DIVER.startX;
    world.diver.y = DIVER.startY;
    world.diver.vx = 0;
    world.diver.vy = 0;
    world.diver.invulnerable = 0;
    world.shake = 0;
    world.flash = 0;
  }

  function startGame() {
    resetRun();
    world.demo = false;
    world.state = 'playing';
    world.banner = 'WAVE 1 — DIVE!';
    world.bannerTimer = 1.6;
  }

  function endGame(cause) {
    world.state = 'gameover';
    world.deathCause = cause;
    world.best = Math.max(world.best, world.score);
    world.banner = '';
  }

  function loseLife(cause) {
    world.lives -= 1;
    world.combo = 0;
    world.comboTimer = 0;
    world.diver.invulnerable = DIVER.invulnerableSeconds;
    world.shake = 14;
    world.flash = 0.55;
    burst(world.diver.x, world.diver.y, '#ff5d5d', 18, 220);
    if (world.lives <= 0) endGame(cause);
  }

  function collectPearl(pearl, events) {
    world.combo = world.comboTimer > 0 ? Math.min(world.combo + 1, PEARL.maxCombo) : 1;
    world.comboTimer = PEARL.comboWindowSeconds;
    world.comboBest = Math.max(world.comboBest, world.combo);
    const points = (pearl.golden ? PEARL.goldenPoints : PEARL.basePoints) * world.combo;
    world.score += points;
    world.pearlsCollected += 1;
    world.pearlsThisWave += 1;
    world.lantern = Math.min(1, world.lantern + (pearl.golden ? 0.5 : 0.14));
    burst(pearl.x, pearl.y, pearl.golden ? '#ffd166' : '#bfe9ff', pearl.golden ? 16 : 8, 160);
    floater(pearl.x, pearl.y - 14, `+${points}`, pearl.golden ? '#ffd166' : '#eafcff');
    if (world.combo >= 3) floater(pearl.x, pearl.y - 38, `COMBO x${world.combo}`, '#7ef0c1');
    events.push(pearl.golden ? 'golden' : 'collect');
    if (world.pearlsThisWave >= WAVES.pearlsToClear) {
      const bonus = WAVES.waveClearBonus * world.wave;
      world.score += bonus;
      world.wave = Math.min(world.wave + 1, WAVES.maxWave);
      world.pearlsThisWave = 0;
      world.state = 'waveclear';
      world.banner = `WAVE ${world.wave} — BONUS +${bonus}`;
      world.bannerTimer = 2.0;
      events.push('waveclear');
    }
  }

  function fireFlare(events) {
    if (world.lantern < 1 || world.state !== 'playing') return;
    world.lantern = 0;
    world.flaresUsed += 1;
    world.shake = 8;
    events.push('flare');
    let cleared = 0;
    world.jellies = world.jellies.filter((j) => {
      const d = Math.hypot(j.x - world.diver.x, j.y - world.diver.y);
      if (d < DIVER.flareRadius + j.r) {
        cleared += 1;
        world.score += JELLY.basePoints;
        burst(j.x, j.y, '#ff7ad9', 10, 180);
        return false;
      }
      return true;
    });
    if (cleared > 0) {
      world.jelliesCleared += cleared;
      floater(world.diver.x, world.diver.y - 40, `FLARE +${cleared * JELLY.basePoints}`, '#ffe9a8');
    }
  }

  // The attract-mode pilot: steers the diver at the nearest pearl and away
  // from jellies, so the title screen shows a living game.
  function demoPilot(dt) {
    const d = world.diver;
    let tx = WORLD.width / 2;
    let ty = WORLD.height * 0.6;
    let bestDist = Infinity;
    for (const p of world.pearls) {
      const dist = Math.hypot(p.x - d.x, p.y - d.y);
      if (dist < bestDist) {
        bestDist = dist;
        tx = p.x;
        ty = p.y;
      }
    }
    for (const j of world.jellies) {
      const dist = Math.hypot(j.x - d.x, j.y - d.y);
      if (dist < 90) {
        tx = d.x + (d.x - j.x);
        ty = d.y + (d.y - j.y);
      }
    }
    const dx = tx - d.x;
    const dy = ty - d.y;
    const len = Math.hypot(dx, dy) || 1;
    d.vx += (dx / len) * DIVER.accel * 0.6 * dt;
    d.vy += (dy / len) * DIVER.accel * 0.6 * dt;
  }

  function moveDiver(dt, input) {
    const d = world.diver;
    if (world.demo) {
      demoPilot(dt);
    } else if (input.usingMouse && input.mouseActive && input.mouseX !== null) {
      // Mouse: swim toward the pointer, same-frame, no click needed.
      const dx = input.mouseX - d.x;
      const dy = input.mouseY - d.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const speed = Math.min(DIVER.maxSpeed, dist * 6);
        d.vx += ((dx / dist) * speed - d.vx) * Math.min(1, dt * 10);
        d.vy += ((dy / dist) * speed - d.vy) * Math.min(1, dt * 10);
      }
    } else {
      let ax = 0;
      let ay = 0;
      if (input.left) ax -= 1;
      if (input.right) ax += 1;
      if (input.up) ay -= 1;
      if (input.down) ay += 1;
      if (ax !== 0 || ay !== 0) {
        const len = Math.hypot(ax, ay);
        d.vx += (ax / len) * DIVER.accel * dt;
        d.vy += (ay / len) * DIVER.accel * dt;
      }
    }
    const speed = Math.hypot(d.vx, d.vy);
    if (speed > DIVER.maxSpeed) {
      d.vx = (d.vx / speed) * DIVER.maxSpeed;
      d.vy = (d.vy / speed) * DIVER.maxSpeed;
    }
    d.vx *= Math.pow(DIVER.drag, dt * 60);
    d.vy *= Math.pow(DIVER.drag, dt * 60);
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.x = Math.max(DIVER.radius, Math.min(WORLD.width - DIVER.radius, d.x));
    d.y = Math.max(WORLD.hudHeight + DIVER.radius, Math.min(WORLD.floorY - DIVER.radius, d.y));
    if (Math.abs(d.vx) > 20) d.face = d.vx > 0 ? 1 : -1;
    d.kick += dt * (6 + Math.min(10, speed / 40));
  }

  function updateEntities(dt, events) {
    // Pearls drift down and sway; collecting one is a circle overlap.
    for (let i = world.pearls.length - 1; i >= 0; i--) {
      const p = world.pearls[i];
      p.y += p.fall * dt;
      p.phase += dt * 2;
      p.x = p.baseX + Math.sin(p.phase) * PEARL.swayAmplitude * 0.4;
      p.bob += dt * 3;
      if (p.y > WORLD.height + 30) {
        world.pearls.splice(i, 1);
        world.combo = 0;
        world.comboTimer = 0;
        continue;
      }
      const d = Math.hypot(p.x - world.diver.x, p.y - world.diver.y);
      if (world.state === 'playing' && d < p.r + DIVER.radius - 2) {
        world.pearls.splice(i, 1);
        collectPearl(p, events);
      }
    }

    // Jellies drift down and pulse. A touch costs a life; a close pass
    // that does not touch pays a near-miss bonus — risk is rewarded.
    for (let i = world.jellies.length - 1; i >= 0; i--) {
      const j = world.jellies[i];
      j.y += j.fall * dt;
      j.phase += dt * 1.4;
      j.pulse += dt * 4;
      j.x += Math.sin(j.phase) * j.drift * dt;
      if (j.y > WORLD.height + 40) {
        world.jellies.splice(i, 1);
        continue;
      }
      const d = Math.hypot(j.x - world.diver.x, j.y - world.diver.y);
      if (world.state !== 'playing') continue;
      if (d < j.r + DIVER.radius - 6) {
        if (world.diver.invulnerable <= 0) {
          loseLife('Stung by a jellyfish');
          events.push('hurt');
        }
      } else if (!j.nearMissed && d < JELLY.nearMissRadius + DIVER.radius && world.diver.invulnerable <= 0) {
        j.nearMissed = true;
        world.nearMisses += 1;
        world.score += JELLY.nearMissPoints;
        floater(world.diver.x, world.diver.y - 34, `CLOSE +${JELLY.nearMissPoints}`, '#ff9ecf');
        events.push('nearmiss');
      }
    }
  }

  function updateAmbient(dt) {
    for (let i = world.bubbles.length - 1; i >= 0; i--) {
      const b = world.bubbles[i];
      b.y -= b.speed * dt;
      b.wobble += dt * 2;
      b.x += Math.sin(b.wobble) * 8 * dt;
      if (b.y < -10) world.bubbles.splice(i, 1);
    }
    if (Math.random() < dt * 3) spawnBubble();
    for (let i = world.particles.length - 1; i >= 0; i--) {
      const p = world.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 60 * dt;
      if (p.life <= 0) world.particles.splice(i, 1);
    }
    for (let i = world.floaters.length - 1; i >= 0; i--) {
      const f = world.floaters[i];
      f.life -= dt;
      f.y -= 34 * dt;
      if (f.life <= 0) world.floaters.splice(i, 1);
    }
    for (const s of world.seaweed) s.phase += dt * 0.8;
  }

  function update(dt, input) {
    world.time += dt;
    world.shake = Math.max(0, world.shake - dt * 40);
    world.flash = Math.max(0, world.flash - dt * 1.6);
    if (world.bannerTimer > 0) world.bannerTimer -= dt;
    if (world.diver.invulnerable > 0) world.diver.invulnerable -= dt;
    if (world.comboTimer > 0) {
      world.comboTimer -= dt;
      if (world.comboTimer <= 0) world.combo = 0;
    }
    updateAmbient(dt);

    const events = [];
    if (world.state === 'title') {
      world.demo = true;
      world.pearlTimer -= dt;
      if (world.pearlTimer <= 0) {
        spawnPearl();
        world.pearlTimer = PEARL.spawnEverySeconds;
      }
      world.jellyTimer -= dt;
      if (world.jellyTimer <= 0) {
        spawnJelly();
        world.jellyTimer = JELLY.spawnEverySeconds * 1.4;
      }
      moveDiver(dt, input);
      updateEntities(dt, events);
      return events;
    }

    if (world.state === 'waveclear') {
      moveDiver(dt, input);
      updateEntities(dt, events);
      if (world.bannerTimer <= 0) {
        world.state = 'playing';
        world.banner = `WAVE ${world.wave}`;
        world.bannerTimer = 1.2;
      }
      return events;
    }

    if (world.state !== 'playing') return events;

    if (input.flare) fireFlare(events);
    world.pearlTimer -= dt;
    if (world.pearlTimer <= 0) {
      spawnPearl();
      world.pearlTimer = PEARL.spawnEverySeconds * (1 - Math.min(0.45, (world.wave - 1) * 0.05));
    }
    world.jellyTimer -= dt;
    if (world.jellyTimer <= 0) {
      spawnJelly();
      world.jellyTimer = JELLY.spawnEverySeconds * Math.pow(WAVES.jellyGrowth, world.wave - 1);
    }
    moveDiver(dt, input);
    updateEntities(dt, events);
    return events;
  }

  return { world, startGame, resetRun, endGame, fireFlare, update };
}
