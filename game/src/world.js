// The Emberwild world: terrain decoration, gatherable resource nodes
// (trees, rocks, berry bushes), placed structures (campfires, walls) and the
// day-night clock. Pure state and rules — no drawing, no browser.

import { DAY_LENGTH, DAY_SECONDS, NODES, WORLD } from './config.js';
import { randomRange } from './random.js';

export const NODE_TREE = 'tree';
export const NODE_ROCK = 'rock';
export const NODE_BUSH = 'bush';

export const YIELD = { [NODE_TREE]: 'wood', [NODE_ROCK]: 'stone', [NODE_BUSH]: 'berry' };
export const NODE_HEALTH = { [NODE_TREE]: 3, [NODE_ROCK]: 3, [NODE_BUSH]: 2 };

export function createWorld(random) {
  const state = {
    nodes: [],
    structures: [],
    tufts: [],
    day: 1,
    clock: 6, // seconds into the current cycle; starts just after dawn
    elapsed: 0,
    stats: { gathered: 0, built: 0, cooked: 0, wolvesDown: 0, nightsSurvived: 0 },
  };

  function scatter(count, margin) {
    const points = [];
    for (let i = 0; i < count; i += 1) {
      points.push({
        x: randomRange(random, margin, WORLD.width - margin),
        y: randomRange(random, margin, WORLD.height - margin),
      });
    }
    return points;
  }

  function growForest() {
    state.nodes.length = 0;
    state.structures.length = 0;
    state.tufts.length = 0;
    const centre = { x: WORLD.width / 2, y: WORLD.height / 2 };
    const addNode = (kind, radius) => {
      for (let tries = 0; tries < 40; tries += 1) {
        const x = randomRange(random, 70, WORLD.width - 70);
        const y = randomRange(random, 70, WORLD.height - 70);
        if (Math.hypot(x - centre.x, y - centre.y) < 110) continue;
        if (state.nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 64)) continue;
        state.nodes.push({
          kind, x, y, radius,
          health: NODE_HEALTH[kind],
          maxHealth: NODE_HEALTH[kind],
          shake: 0, regrow: 0,
          seed: random(),
        });
        return;
      }
    };
    for (let i = 0; i < NODES.trees; i += 1) addNode(NODE_TREE, 26);
    for (let i = 0; i < NODES.rocks; i += 1) addNode(NODE_ROCK, 20);
    for (let i = 0; i < NODES.bushes; i += 1) addNode(NODE_BUSH, 18);
    for (const p of scatter(260, 30)) {
      state.tufts.push({ x: p.x, y: p.y, kind: Math.floor(random() * 3), seed: random() });
    }
    state.day = 1;
    state.clock = 6;
    state.elapsed = 0;
    state.stats = { gathered: 0, built: 0, cooked: 0, wolvesDown: 0, nightsSurvived: 0 };
  }

  function isNight() {
    return state.clock >= DAY_SECONDS;
  }

  /** 0 at dawn, 0.5 at dusk, approaching 1 at the next dawn. */
  function dayFraction() {
    return state.clock / DAY_LENGTH;
  }

  /** How dark it is: 0 in full day, 1 in deep night, smooth at the edges. */
  function darkness() {
    const f = dayFraction();
    const duskStart = (DAY_SECONDS - 6) / DAY_LENGTH;
    const nightStart = DAY_SECONDS / DAY_LENGTH;
    const dawnStart = (DAY_LENGTH - 7) / DAY_LENGTH;
    if (f < duskStart) return 0;
    if (f < nightStart) return (f - duskStart) / (nightStart - duskStart);
    if (f < dawnStart) return 1;
    return 1 - (f - dawnStart) / (1 - dawnStart);
  }

  function nearestNode(x, y, maxDistance) {
    let best = null;
    let bestDistance = maxDistance;
    for (const node of state.nodes) {
      if (node.health <= 0) continue;
      const d = Math.hypot(node.x - x, node.y - y) - node.radius;
      if (d < bestDistance) { best = node; bestDistance = d; }
    }
    return best;
  }

  function nearestCampfire(x, y, maxDistance) {
    let best = null;
    let bestDistance = maxDistance;
    for (const s of state.structures) {
      if (s.kind !== 'campfire') continue;
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < bestDistance) { best = s; bestDistance = d; }
    }
    return best;
  }

  function addStructure(kind, x, y, angle) {
    const structure = { kind, x, y, angle: angle || 0, health: kind === 'wall' ? 30 : 999, seed: random() };
    state.structures.push(structure);
    state.stats.built += 1;
    return structure;
  }

  function stepClock(dt) {
    let dawned = false;
    state.elapsed += dt;
    state.clock += dt;
    if (state.clock >= DAY_LENGTH) {
      state.clock -= DAY_LENGTH;
      state.day += 1;
      state.stats.nightsSurvived += 1;
      dawned = true;
    }
    for (const node of state.nodes) {
      if (node.shake > 0) node.shake = Math.max(0, node.shake - dt * 3);
      if (node.health <= 0 && node.regrow > 0) {
        node.regrow -= dt;
        if (node.regrow <= 0) node.health = node.maxHealth;
      }
    }
    return dawned;
  }

  growForest();
  return { state, growForest, isNight, dayFraction, darkness, nearestNode, nearestCampfire, addStructure, stepClock };
}
