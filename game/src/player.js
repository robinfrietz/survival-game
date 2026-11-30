// The survivor: movement, gathering, eating, attacking and the two vitals
// (health and hunger) that decide whether the night is survived.

import { CAMPFIRE, FOOD, NODES, PLAYER, WORLD } from './config.js';
import { YIELD } from './world.js';

export const EVENT_GATHER = 1;
export const EVENT_HURT = 2;
export const EVENT_EAT = 4;
export const EVENT_ATTACK = 8;
export const EVENT_DIED = 16;

export function createPlayer() {
  const state = {
    x: WORLD.width / 2,
    y: WORLD.height / 2,
    facing: 0,
    health: 100,
    hunger: 100,
    inventory: { wood: 0, stone: 0, berry: 0, meal: 0 },
    tools: { spear: false, axe: false },
    gatherTimer: 0,
    gatherTarget: null,
    attackTimer: 0,
    hurtFlash: 0,
    walkPhase: 0,
    moving: false,
    dead: false,
  };

  function reset() {
    state.x = WORLD.width / 2;
    state.y = WORLD.height / 2;
    state.facing = 0;
    state.health = 100;
    state.hunger = 100;
    state.inventory = { wood: 0, stone: 0, berry: 0, meal: 0 };
    state.tools = { spear: false, axe: false };
    state.gatherTimer = 0;
    state.gatherTarget = null;
    state.attackTimer = 0;
    state.hurtFlash = 0;
    state.dead = false;
  }

  function gatherSeconds() {
    return state.tools.axe ? PLAYER.gatherSecondsAxe : PLAYER.gatherSeconds;
  }

  function attackRange() {
    return state.tools.spear ? PLAYER.attackRangeSpear : PLAYER.attackRange;
  }

  function attackDamage() {
    return state.tools.spear ? PLAYER.attackDamageSpear : PLAYER.attackDamage;
  }

  function canAfford(cost) {
    return Object.entries(cost).every(([item, amount]) => state.inventory[item] >= amount);
  }

  function payCost(cost) {
    for (const [item, amount] of Object.entries(cost)) state.inventory[item] -= amount;
  }

  function eatBerry() {
    if (state.inventory.berry <= 0 || state.hunger >= 100) return false;
    state.inventory.berry -= 1;
    state.hunger = Math.min(100, state.hunger + FOOD.berryHunger);
    return true;
  }

  function eatMeal() {
    if (state.inventory.meal <= 0) return false;
    state.inventory.meal -= 1;
    state.hunger = Math.min(100, state.hunger + FOOD.mealHunger);
    state.health = Math.min(100, state.health + FOOD.mealHealth);
    return true;
  }

  function hurt(amount) {
    if (state.dead) return 0;
    state.health -= amount;
    state.hurtFlash = 1;
    if (state.health <= 0) {
      state.health = 0;
      state.dead = true;
      return EVENT_HURT | EVENT_DIED;
    }
    return EVENT_HURT;
  }

  /**
   * Advance the survivor one fixed step. `input` is { moveX, moveY, aimX,
   * aimY, gathering } in world terms; `world` supplies nodes and campfires.
   */
  function step(dt, input, world) {
    let events = 0;
    if (state.dead) return events;

    const length = Math.hypot(input.moveX, input.moveY);
    state.moving = length > 0.01;
    if (state.moving) {
      const nx = input.moveX / length;
      const ny = input.moveY / length;
      state.x += nx * PLAYER.speed * dt;
      state.y += ny * PLAYER.speed * dt;
      state.walkPhase += dt * 9;
      if (input.aimX === null) state.facing = Math.atan2(ny, nx);
    }
    if (input.aimX !== null) state.facing = Math.atan2(input.aimY - state.y, input.aimX - state.x);
    state.x = Math.max(PLAYER.radius, Math.min(WORLD.width - PLAYER.radius, state.x));
    state.y = Math.max(PLAYER.radius, Math.min(WORLD.height - PLAYER.radius, state.y));

    // Keep the survivor out of solid trunks and rocks.
    for (const node of world.state.nodes) {
      if (node.health <= 0 || node.kind === 'bush') continue;
      const dx = state.x - node.x;
      const dy = state.y - node.y;
      const min = node.radius * 0.55 + PLAYER.radius;
      const d = Math.hypot(dx, dy);
      if (d > 0.001 && d < min) {
        state.x = node.x + (dx / d) * min;
        state.y = node.y + (dy / d) * min;
      }
    }

    if (state.attackTimer > 0) state.attackTimer -= dt;
    if (state.hurtFlash > 0) state.hurtFlash = Math.max(0, state.hurtFlash - dt * 2.5);

    // Gathering: hold the gather key beside a node; each swing takes a bite.
    const target = input.gathering ? world.nearestNode(state.x, state.y, PLAYER.reach) : null;
    if (target !== state.gatherTarget) {
      state.gatherTarget = target;
      state.gatherTimer = 0;
    }
    if (target) {
      state.facing = Math.atan2(target.y - state.y, target.x - state.x);
      state.gatherTimer += dt;
      if (state.gatherTimer >= gatherSeconds()) {
        state.gatherTimer = 0;
        target.health -= 1;
        target.shake = 1;
        state.inventory[YIELD[target.kind]] += 1;
        world.state.stats.gathered += 1;
        events |= EVENT_GATHER;
        if (target.health <= 0) target.regrow = NODES.respawnSeconds;
      }
    } else {
      state.gatherTimer = 0;
    }

    // Hunger always falls; an empty stomach eats health, a full one heals.
    state.hunger = Math.max(0, state.hunger - PLAYER.hungerDrain * dt);
    if (state.hunger <= 0) events |= hurt(PLAYER.starveDamage * dt);
    else if (state.hunger > 55 && state.health < 100) {
      const fire = world.nearestCampfire(state.x, state.y, CAMPFIRE.warmRadius);
      state.health = Math.min(100, state.health + PLAYER.regenPerSecond * dt * (fire ? 2 : 1));
    }
    return events;
  }

  reset();
  return { state, reset, step, canAfford, payCost, eatBerry, eatMeal, hurt, attackRange, attackDamage };
}
