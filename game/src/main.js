// Lantern Diver — main loop.
// One clear job: own the frame. It wires the canvas, input, world, render
// and audio together, runs the state machine (title → playing → game over),
// and exposes the tiny debug query params the maker uses for screenshots:
//   ?shot=play     start straight into a live game with a lively reef
//   ?shot=gameover show the game-over screen with a finished run's score
//   ?demo=1        attract-mode autopilot plays behind the title

import { WORLD } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld } from './world.js';
import { drawGame } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const scale = Math.min(window.innerWidth / WORLD.width, window.innerHeight / WORLD.height);
  canvas.width = Math.round(WORLD.width * dpr);
  canvas.height = Math.round(WORLD.height * dpr);
  canvas.style.width = `${Math.round(WORLD.width * scale)}px`;
  canvas.style.height = `${Math.round(WORLD.height * scale)}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const input = createInput(canvas);
const audio = createAudio();
const { world, startGame, endGame, update } = createWorld();
const params = new URLSearchParams(window.location.search);

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function playEventSounds(events) {
  for (const e of events) {
    if (e === 'collect') audio.collect(world.combo);
    else if (e === 'golden') audio.golden();
    else if (e === 'nearmiss') audio.nearMiss();
    else if (e === 'hurt') audio.hurt();
    else if (e === 'flare') audio.flare();
    else if (e === 'waveclear') audio.waveClear();
  }
}

function applyShotParam() {
  const shot = params.get('shot');
  if (shot === 'play') {
    startGame();
    // A reef already in motion, so the first frame is a real game.
    world.score = 1250;
    world.pearlsCollected = 7;
    world.pearlsThisWave = 7;
    world.combo = 3;
    world.comboTimer = 2.0;
    world.lantern = 1;
    for (let i = 0; i < 6; i++) update(0.35, input);
    world.demo = true; // autopilot keeps the shot lively
  } else if (shot === 'gameover') {
    startGame();
    world.score = 4870;
    world.wave = 4;
    world.pearlsCollected = 32;
    world.nearMisses = 9;
    world.comboBest = 5;
    world.lives = 0;
    endGame('Stung by a jellyfish');
  }
  if (params.get('demo') === '1') world.demo = true;
}
applyShotParam();

// Exposed for headless play-testing only: the live world state.
window.__lanternDiver = world;

let last = performance.now();
let announcedState = '';

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  input.consumeEdges();

  if (input.mute) {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound muted' : 'Sound on');
  }

  // State machine: every transition is one key or click, and restart is instant.
  if (world.state === 'title') {
    if (input.confirm) {
      audio.unlock();
      audio.click();
      startGame();
      announce('Diving! Catch pearls, dodge jellyfish.');
    }
  } else if (world.state === 'playing' || world.state === 'waveclear') {
    if (input.restart) {
      audio.click();
      startGame();
    }
  } else if (world.state === 'gameover') {
    if (input.restart || input.confirm) {
      audio.click();
      startGame();
    }
  }

  const events = update(dt, input);
  playEventSounds(events);
  audio.tickMusic(dt, world.state === 'playing');

  if (world.state === 'gameover' && announcedState !== 'gameover') {
    audio.gameOver();
    announce(`Game over. Final score ${world.score}. Press R to dive again.`);
  }
  announcedState = world.state;

  drawGame(ctx, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
