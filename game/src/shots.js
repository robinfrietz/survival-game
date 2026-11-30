// Deterministic screenshot scenes behind ?shot=start|play|night|end.
// Each scene sets the real game state — survivor, inventory, structures,
// clock and wolves — so the frame is exactly what playing looks like, and
// the same seed always gives the same frame.

import { WORLD } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_WON } from './render.js';

function nearestOfKind(world, kind, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const node of world.state.nodes) {
    if (node.kind !== kind) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestDistance) { best = node; bestDistance = d; }
  }
  return best;
}

function placeSurvivorBeside(player, node, offsetX, offsetY) {
  player.state.x = node.x + offsetX;
  player.state.y = node.y + offsetY;
  player.state.facing = Math.atan2(node.y - player.state.y, node.x - player.state.x);
}

function buildCamp(player, world, withWall) {
  const p = player.state;
  world.addStructure('campfire', p.x + 52, p.y + 30, 0);
  if (withWall) {
    world.addStructure('wall', p.x - 70, p.y - 44, 0.4);
    world.addStructure('wall', p.x - 18, p.y - 66, 0.4);
    world.addStructure('wall', p.x + 34, p.y - 60, 0.4);
  }
}

function setClock(world, day, clock, elapsed, nightsSurvived) {
  world.state.day = day;
  world.state.clock = clock;
  world.state.elapsed = elapsed;
  world.state.stats.nightsSurvived = nightsSurvived;
}

/** Morning of day 1: the survivor mid-gather beside a tree, rock and bush in view. */
function stageStart(game) {
  const { world, player } = game;
  const centreX = WORLD.width / 2;
  const centreY = WORLD.height / 2;
  const tree = nearestOfKind(world, 'tree', centreX, centreY);
  placeSurvivorBeside(player, tree, -44, 26);
  player.state.gatherTarget = tree;
  tree.shake = 0.7;
  player.state.inventory = { wood: 3, stone: 1, berry: 2, meal: 0 };
  player.state.health = 100;
  player.state.hunger = 88;
  world.state.stats.gathered = 6;
  setClock(world, 1, 14, 14, 0);
  return { screen: SCREEN_PLAY, message: 'Day 1 — hold E beside a tree to gather wood.' };
}

/** Late day 2: a stocked inventory, tools made, campfire and walls built. */
function stagePlay(game) {
  const { world, player } = game;
  const centreX = WORLD.width / 2;
  const centreY = WORLD.height / 2;
  const bush = nearestOfKind(world, 'bush', centreX, centreY);
  placeSurvivorBeside(player, bush, -40, 30);
  player.state.gatherTarget = bush;
  player.state.inventory = { wood: 9, stone: 6, berry: 5, meal: 2 };
  player.state.tools = { spear: true, axe: true };
  player.state.health = 92;
  player.state.hunger = 64;
  buildCamp(player, world, true);
  world.state.stats = { gathered: 41, built: 4, cooked: 3, wolvesDown: 1, nightsSurvived: 1 };
  setClock(world, 2, 40, 136, 1);
  return { screen: SCREEN_PLAY, message: 'Camp built: fire, walls, spear and axe. Berries gathered.' };
}

/** Deep night: wolves at the edge of the firelight, survivor inside it. */
function stageNight(game) {
  const { world, player, creatures } = game;
  const centreX = WORLD.width / 2;
  const centreY = WORLD.height / 2;
  const tree = nearestOfKind(world, 'tree', centreX, centreY);
  placeSurvivorBeside(player, tree, -30, 44);
  player.state.inventory = { wood: 4, stone: 2, berry: 1, meal: 1 };
  player.state.tools = { spear: true, axe: false };
  player.state.health = 71;
  player.state.hunger = 38;
  player.state.hurtFlash = 0.6;
  buildCamp(player, world, true);
  setClock(world, 3, 78, 270, 2);
  world.state.stats = { gathered: 63, built: 5, cooked: 4, wolvesDown: 2, nightsSurvived: 2 };
  creatures.clear();
  const p = player.state;
  const spots = [
    { x: p.x + 205, y: p.y - 105 },
    { x: p.x + 235, y: p.y + 80 },
    { x: p.x - 225, y: p.y + 130 },
    { x: p.x - 180, y: p.y - 165 },
  ];
  for (const spot of spots) {
    creatures.wolves.push({
      x: spot.x, y: spot.y, health: 3,
      facing: Math.atan2(p.y - spot.y, p.x - spot.x),
      biteTimer: 0, hurtFlash: 0, walkPhase: 1.2, seed: 0.4,
    });
  }
  return { screen: SCREEN_PLAY, message: 'Night 3 — wolves circle the firelight. Stay close!' };
}

/** The result screen after the fifth dawn, with the run's statistics. */
function stageEnd(game) {
  const { world, player } = game;
  const centreX = WORLD.width / 2;
  const centreY = WORLD.height / 2;
  const rock = nearestOfKind(world, 'rock', centreX, centreY);
  placeSurvivorBeside(player, rock, -42, 28);
  player.state.inventory = { wood: 12, stone: 8, berry: 3, meal: 2 };
  player.state.tools = { spear: true, axe: true };
  player.state.health = 64;
  player.state.hunger = 47;
  buildCamp(player, world, true);
  setClock(world, 6, 10, 490, 5);
  world.state.stats = { gathered: 148, built: 11, cooked: 9, wolvesDown: 7, nightsSurvived: 5 };
  game.best = 5;
  return { screen: SCREEN_WON, message: '' };
}

export function stageShot(name, game) {
  game.world.growForest();
  game.player.reset();
  game.creatures.clear();
  if (name === 'play') return stagePlay(game);
  if (name === 'night') return stageNight(game);
  if (name === 'end') return stageEnd(game);
  return stageStart(game);
}

export { SCREEN_OVER };
