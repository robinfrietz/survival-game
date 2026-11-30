// Night wolves: the threat that makes the day-night rhythm matter. They
// spawn at the treeline after dusk, hunt the survivor, shy away from
// campfire light, chew through wooden walls, and leave at dawn.

import { WOLF, WORLD } from './config.js';
import { randomRange } from './random.js';

export const EVENT_BITE = 1;
export const EVENT_WOLF_DOWN = 2;
export const EVENT_WALL_HIT = 4;

export function createCreatures(random) {
  const wolves = [];
  let spawnedTonight = 0;
  let wasNight = false;

  function clear() {
    wolves.length = 0;
    spawnedTonight = 0;
    wasNight = false;
  }

  function spawnWolf(playerX, playerY) {
    const angle = randomRange(random, 0, Math.PI * 2);
    const distance = randomRange(random, 520, 720);
    const x = Math.max(30, Math.min(WORLD.width - 30, playerX + Math.cos(angle) * distance));
    const y = Math.max(30, Math.min(WORLD.height - 30, playerY + Math.sin(angle) * distance));
    wolves.push({
      x, y, health: WOLF.health, facing: 0, biteTimer: 0,
      hurtFlash: 0, walkPhase: randomRange(random, 0, 6), seed: random(),
    });
    spawnedTonight += 1;
  }

  /** A wolf the player just hit: knockback plus damage; returns true if it fell. */
  function strikeWolf(wolf, damage, fromX, fromY) {
    wolf.health -= damage;
    wolf.hurtFlash = 1;
    const dx = wolf.x - fromX;
    const dy = wolf.y - fromY;
    const d = Math.hypot(dx, dy) || 1;
    wolf.x += (dx / d) * 26;
    wolf.y += (dy / d) * 26;
    if (wolf.health <= 0) {
      wolves.splice(wolves.indexOf(wolf), 1);
      return true;
    }
    return false;
  }

  function wolvesInArc(x, y, facing, range) {
    return wolves.filter((wolf) => {
      const dx = wolf.x - x;
      const dy = wolf.y - y;
      if (Math.hypot(dx, dy) > range + WOLF.radius) return false;
      let diff = Math.atan2(dy, dx) - facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return Math.abs(diff) < 1.15;
    });
  }

  function nearestWolfDistance(x, y) {
    let best = Infinity;
    for (const wolf of wolves) best = Math.min(best, Math.hypot(wolf.x - x, wolf.y - y));
    return best;
  }

  /**
   * One fixed step for the pack. `world` gives campfires and walls;
   * `player` is hurt through its own hurt() when a bite lands.
   */
  function step(dt, world, player, nightNumber) {
    let events = 0;
    const night = world.isNight();
    if (night && !wasNight) spawnedTonight = 0;
    wasNight = night;
    if (!night) {
      if (wolves.length > 0) wolves.length = 0;
      return events;
    }

    const wanted = Math.min(WOLF.maxAlive, WOLF.perNight + (nightNumber - 1) * WOLF.perNightGrowth);
    if (spawnedTonight < wanted && wolves.length < wanted) spawnWolf(player.state.x, player.state.y);

    const structures = world.state.structures;
    for (const wolf of wolves) {
      if (wolf.hurtFlash > 0) wolf.hurtFlash = Math.max(0, wolf.hurtFlash - dt * 3);
      if (wolf.biteTimer > 0) wolf.biteTimer -= dt;
      wolf.walkPhase += dt * 10;

      const dx = player.state.x - wolf.x;
      const dy = player.state.y - wolf.y;
      const distance = Math.hypot(dx, dy) || 1;
      let moveX = dx / distance;
      let moveY = dy / distance;

      // Firelight pushes wolves back out of the warm circle. The fear
      // radius is tighter than the visible light, and the push grows
      // quadratically toward the fire: a wolf at the edge of the light
      // still prowls, but one that steps well inside is turned around
      // outright, so the pack visibly circles the fire instead of
      // drifting through it.
      for (const s of structures) {
        if (s.kind !== 'campfire') continue;
        const fx = wolf.x - s.x;
        const fy = wolf.y - s.y;
        const fd = Math.hypot(fx, fy);
        if (fd < WOLF.fireFearRadius && fd > 0.001) {
          const closeness = 1 - fd / WOLF.fireFearRadius;
          const push = closeness * closeness * 4.2 + closeness * 1.2;
          moveX += (fx / fd) * push;
          moveY += (fy / fd) * push;
        }
      }

      // Walls block the path; a blocked wolf chews instead of passing.
      let blocked = false;
      for (const s of structures) {
        if (s.kind !== 'wall') continue;
        const wx = wolf.x - s.x;
        const wy = wolf.y - s.y;
        const wd = Math.hypot(wx, wy);
        if (wd < 34 && wd > 0.001) {
          blocked = true;
          wolf.x = s.x + (wx / wd) * 34;
          wolf.y = s.y + (wy / wd) * 34;
          if (wolf.biteTimer <= 0) {
            wolf.biteTimer = WOLF.biteCooldown;
            s.health -= 6;
            events |= EVENT_WALL_HIT;
            if (s.health <= 0) structures.splice(structures.indexOf(s), 1);
          }
        }
      }

      if (!blocked && distance > WOLF.radius + 14) {
        const ml = Math.hypot(moveX, moveY) || 1;
        wolf.x += (moveX / ml) * WOLF.speed * dt;
        wolf.y += (moveY / ml) * WOLF.speed * dt;
        wolf.facing = Math.atan2(moveY, moveX);
      } else {
        wolf.facing = Math.atan2(dy, dx);
      }

      if (distance <= WOLF.radius + 20 && wolf.biteTimer <= 0) {
        wolf.biteTimer = WOLF.biteCooldown;
        player.hurt(WOLF.biteDamage);
        events |= EVENT_BITE;
      }
    }
    return events;
  }

  return { wolves, clear, spawnWolf, strikeWolf, wolvesInArc, nearestWolfDistance, step };
}
