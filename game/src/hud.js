// The heads-up display, drawn in the same wood-and-ember art as the world:
// health and hunger bars, the inventory grid, the craft list with costs, a
// day-night dial with the day count, a minimap, and threat arrows that point
// at off-screen wolves so danger is visible before it arrives.

import { FONT, PALETTE, RECIPES, VIEW, WORLD } from './config.js';
import { CRAFT_OK, CRAFT_OWNED, costText, craftStatus } from './crafting.js';

const ITEMS = [
  { id: 'wood', label: 'Wood', color: '#a4713d' },
  { id: 'stone', label: 'Stone', color: '#9aa1a9' },
  { id: 'berry', label: 'Berry', color: '#c73e5d' },
  { id: 'meal', label: 'Meal', color: '#f2a93b' },
];

export function createHud(context) {
  function text(value, x, y, size, color, align) {
    context.font = `${size}px ${FONT}`;
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function panel(x, y, width, height) {
    context.fillStyle = PALETTE.panel;
    context.beginPath();
    context.roundRect(x, y, width, height, 10);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1.5;
    context.stroke();
  }

  function drawVitalBar(label, value, x, y, width, color) {
    text(label, x, y + 4, 15, PALETTE.text, 'left');
    context.fillStyle = 'rgba(0,0,0,0.55)';
    context.fillRect(x + 62, y - 11, width, 16);
    context.fillStyle = color;
    context.fillRect(x + 64, y - 9, Math.max(0, (width - 4) * (value / 100)), 12);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(x + 62, y - 11, width, 16);
    text(String(Math.ceil(value)), x + 66 + width, y + 4, 15, PALETTE.text, 'left');
  }

  function drawVitals(player) {
    panel(16, 14, 348, 86);
    drawVitalBar('Health', player.state.health, 30, 46, 196, PALETTE.health);
    drawVitalBar('Hunger', player.state.hunger, 30, 78, 196, PALETTE.hunger);
    if (player.state.hunger <= 0) text('STARVING — eat!', 30, 96, 13, PALETTE.danger, 'left');
    else if (player.state.hunger < 25) text('Hungry — eat berries (Q)', 30, 96, 13, PALETTE.hunger, 'left');
  }

  function drawInventory(player) {
    const x = 16;
    const y = VIEW.height - 108;
    panel(x, y, 348, 92);
    text('Inventory', x + 14, y + 24, 15, PALETTE.muted, 'left');
    const tools = [];
    if (player.state.tools.spear) tools.push('Spear');
    if (player.state.tools.axe) tools.push('Axe');
    if (tools.length) text(tools.join(' · '), x + 334, y + 24, 14, PALETTE.panelEdge, 'right');
    ITEMS.forEach((item, index) => {
      const cellX = x + 14 + index * 82;
      const cellY = y + 34;
      context.fillStyle = 'rgba(0,0,0,0.45)';
      context.fillRect(cellX, cellY, 74, 48);
      context.strokeStyle = 'rgba(201,164,92,0.5)';
      context.strokeRect(cellX, cellY, 74, 48);
      context.fillStyle = item.color;
      context.beginPath();
      context.arc(cellX + 16, cellY + 24, 8, 0, Math.PI * 2);
      context.fill();
      text(item.label, cellX + 28, cellY + 20, 12, PALETTE.muted, 'left');
      text(String(player.state.inventory[item.id]), cellX + 28, cellY + 40, 20, PALETTE.text, 'left');
    });
  }

  function drawCraftList(player) {
    const x = VIEW.width - 316;
    const y = 14;
    panel(x, y, 300, 196);
    text('Craft  (keys 1–4)', x + 14, y + 26, 16, PALETTE.text, 'left');
    RECIPES.forEach((recipe, index) => {
      const rowY = y + 40 + index * 38;
      const status = craftStatus(recipe, player);
      const color = status === CRAFT_OK ? PALETTE.text : status === CRAFT_OWNED ? PALETTE.panelEdge : 'rgba(244,236,216,0.38)';
      text(`${recipe.key}  ${recipe.name}`, x + 14, rowY + 18, 16, color, 'left');
      text(status === CRAFT_OWNED ? 'made' : costText(recipe), x + 286, rowY + 18, 13, color, 'right');
    });
    text('F cook meal at fire · Q eat berry · R eat meal', x + 14, y + 188, 12, PALETTE.muted, 'left');
  }

  function drawDayDial(world) {
    const cx = VIEW.width / 2;
    const cy = 52;
    panel(cx - 150, 14, 300, 76);
    const fraction = world.dayFraction();
    context.strokeStyle = 'rgba(244,236,216,0.35)';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(cx - 96, cy + 2, 24, Math.PI, 0);
    context.stroke();
    const angle = Math.PI - fraction * Math.PI;
    const sunX = cx - 96 + Math.cos(angle) * 24;
    const sunY = cy + 2 - Math.sin(angle) * 24;
    context.fillStyle = world.isNight() ? '#dfe6f2' : '#ffd75e';
    context.beginPath();
    context.arc(sunX, sunY, 6, 0, Math.PI * 2);
    context.fill();
    text(`Day ${world.state.day}`, cx - 58, cy - 4, 24, PALETTE.text, 'left');
    const left = 5 - world.state.stats.nightsSurvived;
    text(left > 0 ? `${left} night${left === 1 ? '' : 's'} to go` : 'All 5 nights survived', cx + 136, cy - 4, 13, PALETTE.panelEdge, 'right');
    text(world.isNight() ? 'NIGHT — wolves hunt' : 'Daylight — gather & build', cx - 58, cy + 20, 14, world.isNight() ? PALETTE.danger : PALETTE.muted, 'left');
  }

  function drawMinimap(world, player, wolves) {
    const size = 132;
    const x = VIEW.width - size - 16;
    const y = VIEW.height - size - 16;
    panel(x - 6, y - 6, size + 12, size + 12);
    const sx = size / WORLD.width;
    const sy = size / WORLD.height;
    context.fillStyle = '#2c4a24';
    context.fillRect(x, y, size, size);
    for (const node of world.state.nodes) {
      if (node.health <= 0) continue;
      context.fillStyle = node.kind === 'tree' ? '#3d7a36' : node.kind === 'rock' ? '#9aa1a9' : '#c73e5d';
      context.fillRect(x + node.x * sx - 1.5, y + node.y * sy - 1.5, 3, 3);
    }
    for (const s of world.state.structures) {
      context.fillStyle = s.kind === 'campfire' ? '#ffb13a' : '#c9a45c';
      context.fillRect(x + s.x * sx - 2, y + s.y * sy - 2, 4, 4);
    }
    context.fillStyle = '#ffd75e';
    context.beginPath();
    context.arc(x + player.state.x * sx, y + player.state.y * sy, 3.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.danger;
    for (const wolf of wolves) {
      context.beginPath();
      context.arc(x + wolf.x * sx, y + wolf.y * sy, 3, 0, Math.PI * 2);
      context.fill();
    }
    text('Map', x + 2, y - 12, 12, PALETTE.muted, 'left');
  }

  /** Red edge arrows pointing at wolves outside the camera view. */
  function drawThreatArrows(camera, wolves) {
    for (const wolf of wolves) {
      const sx = wolf.x - camera.x;
      const sy = wolf.y - camera.y;
      if (sx > -20 && sx < VIEW.width + 20 && sy > -20 && sy < VIEW.height + 20) continue;
      const cx = VIEW.width / 2;
      const cy = VIEW.height / 2;
      const angle = Math.atan2(sy - cy, sx - cx);
      const ax = cx + Math.cos(angle) * (VIEW.width / 2 - 44);
      const ay = cy + Math.sin(angle) * (VIEW.height / 2 - 44);
      context.save();
      context.translate(ax, ay);
      context.rotate(angle);
      context.fillStyle = PALETTE.danger;
      context.beginPath();
      context.moveTo(16, 0);
      context.lineTo(-10, -10);
      context.lineTo(-4, 0);
      context.lineTo(-10, 10);
      context.closePath();
      context.fill();
      context.restore();
      text('WOLF', ax, ay - 18, 12, PALETTE.danger, 'center');
    }
  }

  function drawMessage(message) {
    if (!message) return;
    context.font = `600 20px ${FONT}`;
    const width = context.measureText(message).width + 36;
    panel((VIEW.width - width) / 2, VIEW.height - 150, width, 40);
    text(message, VIEW.width / 2, VIEW.height - 124, 20, PALETTE.text, 'center');
  }

  function drawControlsHint() {
    text('WASD move · E hold to gather · Mouse aim · Click / Space attack · 1–4 craft', VIEW.width / 2, VIEW.height - 14, 14, 'rgba(244,236,216,0.75)', 'center');
  }

  return { drawVitals, drawInventory, drawCraftList, drawDayDial, drawMinimap, drawThreatArrows, drawMessage, drawControlsHint, panel, text };
}
