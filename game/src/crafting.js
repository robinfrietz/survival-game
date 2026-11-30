// Crafting and cooking: turning gathered wood, stone and berries into the
// things that answer the night — firelight, walls, a spear, a faster axe,
// and cooked meals that beat raw berries.

import { CAMPFIRE, FOOD, RECIPES } from './config.js';

export const CRAFT_OK = 'ok';
export const CRAFT_POOR = 'poor';
export const CRAFT_OWNED = 'owned';

export function recipeById(id) {
  return RECIPES.find((recipe) => recipe.id === id) || null;
}

export function costText(recipe) {
  return Object.entries(recipe.cost).map(([item, amount]) => `${amount} ${item}`).join(' + ');
}

/** Why a recipe can or cannot be crafted right now, for the HUD to show. */
export function craftStatus(recipe, player) {
  if ((recipe.id === 'spear' && player.state.tools.spear) || (recipe.id === 'axe' && player.state.tools.axe)) {
    return CRAFT_OWNED;
  }
  return player.canAfford(recipe.cost) ? CRAFT_OK : CRAFT_POOR;
}

/**
 * Craft one recipe. Campfires and walls are placed in the world (a wall goes
 * just ahead of the survivor, a campfire at their feet); tools are kept.
 * Returns the placed structure, the tool id, or null when it cannot be made.
 */
export function craftRecipe(recipe, player, world) {
  if (craftStatus(recipe, player) !== CRAFT_OK) return null;
  player.payCost(recipe.cost);
  const p = player.state;
  if (recipe.id === 'campfire') {
    return world.addStructure('campfire', p.x + Math.cos(p.facing) * 34, p.y + Math.sin(p.facing) * 34, 0);
  }
  if (recipe.id === 'wall') {
    return world.addStructure('wall', p.x + Math.cos(p.facing) * 46, p.y + Math.sin(p.facing) * 46, p.facing + Math.PI / 2);
  }
  if (recipe.id === 'spear') p.tools.spear = true;
  if (recipe.id === 'axe') p.tools.axe = true;
  return recipe.id;
}

/** Cook two berries into one meal beside a campfire; true when a meal was made. */
export function cookMeal(player, world) {
  if (player.state.inventory.berry < FOOD.cookBerries) return false;
  if (!world.nearestCampfire(player.state.x, player.state.y, CAMPFIRE.warmRadius)) return false;
  player.state.inventory.berry -= FOOD.cookBerries;
  player.state.inventory.meal += 1;
  world.state.stats.cooked += 1;
  return true;
}
