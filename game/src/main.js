// Emberwild boot and game loop: keyboard + mouse input, fixed-step
// simulation, crafting/eating/attacking actions, screens (title, play,
// paused, game over, won), and the ?shot= scenes used for screenshots.

import { BEST_KEY, PLAYER, RECIPES, STEP, WIN_DAYS } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { EVENT_DIED, EVENT_GATHER, EVENT_HURT, createPlayer } from './player.js';
import { EVENT_BITE, EVENT_WOLF_DOWN, createCreatures } from './creatures.js';
import { cookMeal, craftRecipe, recipeById } from './crafting.js';
import { createAudio } from './audio.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON, createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const player = createPlayer();
const creatures = createCreatures(random);
const audio = createAudio();
const renderer = createRenderer(canvas);
const game = { world, player, creatures, best: 0 };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off; the best then lasts this visit only.
  }
}

function announce(message) {
  status.textContent = message;
}

function createInputState() {
  const keys = new Set();
  const pressed = new Set();
  let mouseX = null;
  let mouseY = null;
  let mouseDown = false;

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => { keys.clear(); mouseDown = false; });
  canvas.addEventListener('pointermove', (event) => {
    mouseX = event.clientX;
    mouseY = event.clientY;
  });
  canvas.addEventListener('pointerdown', (event) => {
    mouseX = event.clientX;
    mouseY = event.clientY;
    mouseDown = true;
    pressed.add('MouseAttack');
    audio.unlock();
  });
  window.addEventListener('pointerup', () => { mouseDown = false; });

  return {
    held(code) { return keys.has(code); },
    wasPressed(code) {
      const hit = pressed.has(code);
      if (hit) pressed.delete(code);
      return hit;
    },
    clearPressed() { pressed.clear(); },
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      return { x, y };
    },
    gathering() { return keys.has('KeyE'); },
    mouseScreen() { return mouseX === null ? null : { x: mouseX, y: mouseY, down: mouseDown }; },
  };
}

function screenToWorld(screenPoint) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const px = (screenPoint.x - rect.left) * scaleX;
  const py = (screenPoint.y - rect.top) * scaleY;
  const viewScale = Math.min(canvas.width / 1280, canvas.height / 720);
  const viewX = (canvas.width - 1280 * viewScale) / 2;
  const viewY = (canvas.height - 720 * viewScale) / 2;
  const camera = renderer.cameraFor(player);
  return {
    x: (px - viewX) / viewScale + camera.x,
    y: (py - viewY) / viewScale + camera.y,
  };
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, scene.screen, scene.message);
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInputState();
  let screen = SCREEN_TITLE;
  let message = '';
  let messageTimer = 0;
  let accumulator = 0;
  let last = performance.now();
  let wasNight = false;
  game.best = readBest();

  function say(text, seconds) {
    message = text;
    messageTimer = seconds || 2.6;
    announce(text);
  }

  function startGame() {
    world.growForest();
    player.reset();
    creatures.clear();
    wasNight = false;
    screen = SCREEN_PLAY;
    say('Day 1 — gather wood, stone and berries before dark.', 4);
  }

  function finishGame(won) {
    screen = won ? SCREEN_WON : SCREEN_OVER;
    const nights = world.state.stats.nightsSurvived;
    if (nights > game.best) {
      game.best = nights;
      saveBest(nights);
    }
    announce(won ? 'You survived five nights.' : `Game over on day ${world.state.day}.`);
  }

  function handleActions() {
    const confirm = input.wasPressed('Space') || input.wasPressed('Enter') || input.wasPressed('MouseAttack');
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); return; }
      if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); return; }
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WON) {
      if (confirm) startGame();
      input.clearPressed();
      return;
    }
    if (screen !== SCREEN_PLAY) { input.clearPressed(); return; }

    for (const recipe of RECIPES) {
      if (input.wasPressed(`Digit${recipe.key}`) || input.wasPressed(`Numpad${recipe.key}`)) {
        const made = craftRecipe(recipe, player, world);
        if (made) {
          audio.craft();
          say(`${recipe.name} ready. ${recipe.hint}`, 3);
        } else {
          audio.denied();
          say(`Need more for ${recipe.name}.`, 1.8);
        }
      }
    }
    if (input.wasPressed('KeyF')) {
      if (cookMeal(player, world)) { audio.cook(); say('Cooked a meal. Press R to eat it.', 2.4); }
      else { audio.denied(); say('Cooking needs 2 berries beside a campfire.', 2.2); }
    }
    if (input.wasPressed('KeyQ')) {
      if (player.eatBerry()) { audio.eat(); say('Ate a berry.', 1.4); }
      else { audio.denied(); say('No berries to eat.', 1.4); }
    }
    if (input.wasPressed('KeyR')) {
      if (player.eatMeal()) { audio.eat(); say('Ate a cooked meal.', 1.6); }
      else { audio.denied(); say('No cooked meal. Cook at a campfire with F.', 2); }
    }
    if ((input.wasPressed('MouseAttack') || input.wasPressed('Space')) && player.state.attackTimer <= 0) {
      player.state.attackTimer = PLAYER.attackCooldown;
      audio.swing();
      const hit = creatures.wolvesInArc(player.state.x, player.state.y, player.state.facing, player.attackRange());
      for (const wolf of hit) {
        if (creatures.strikeWolf(wolf, player.attackDamage(), player.state.x, player.state.y)) {
          world.state.stats.wolvesDown += 1;
          audio.wolfDown();
          say('Wolf driven off!', 1.8);
        } else {
          audio.hit();
        }
      }
    }
    input.clearPressed();
  }

  function step() {
    const move = input.moveVector();
    const mouse = input.mouseScreen();
    const aim = mouse ? screenToWorld(mouse) : null;
    const events = player.step(STEP, {
      moveX: move.x,
      moveY: move.y,
      aimX: aim ? aim.x : null,
      aimY: aim ? aim.y : null,
      gathering: input.gathering(),
    }, world);
    if (events & EVENT_GATHER) audio.gather();
    if (events & EVENT_HURT) audio.hit();
    if (events & EVENT_DIED) { finishGame(false); return; }

    const dawned = world.stepClock(STEP);
    const night = world.isNight();
    if (night && !wasNight) {
      audio.nightFall();
      say(`Night ${world.state.day} — stay by the fire!`, 3.4);
    }
    if (dawned) {
      audio.dawn();
      if (world.state.stats.nightsSurvived >= WIN_DAYS) { finishGame(true); return; }
      say(`Dawn of day ${world.state.day}. ${WIN_DAYS - world.state.stats.nightsSurvived} night(s) to go.`, 3.4);
    }
    wasNight = night;

    const wolfEvents = creatures.step(STEP, world, player, world.state.day);
    if (wolfEvents & EVENT_BITE) {
      audio.hit();
      if (player.state.dead) { finishGame(false); return; }
      say('A wolf bites you! Fight (click) or reach the fire.', 2);
    }
    if (wolfEvents & EVENT_WOLF_DOWN) audio.wolfDown();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    if (messageTimer > 0) {
      messageTimer -= Math.min((now - last) / 1000 + 0.016, 0.05);
      if (messageTimer <= 0) message = '';
    }
    renderer.draw(game, screen, message);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberwild. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shotName) runShot(shotName);
else runGame();
