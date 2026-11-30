// Drawing only: world state in, pixels out. Top-down canvas art drawn with
// shapes — grass tufts, trees, rocks, berry bushes, campfires with real
// light, wooden walls, the hooded survivor and grey wolves with red eyes.
// Night is a darkness layer cut by campfire light and the survivor's glow.

import { CAMPFIRE, FONT, PALETTE, VIEW, WORLD } from './config.js';
import { createHud } from './hud.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WON = 'won';

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const hud = createHud(context);
  const view = { scale: 1, x: 0, y: 0 };
  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = VIEW.width;
  lightCanvas.height = VIEW.height;
  const lightContext = lightCanvas.getContext('2d');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    view.x = (canvas.width - VIEW.width * view.scale) / 2;
    view.y = (canvas.height - VIEW.height * view.scale) / 2;
  }

  function cameraFor(player) {
    return {
      x: Math.max(0, Math.min(WORLD.width - VIEW.width, player.state.x - VIEW.width / 2)),
      y: Math.max(0, Math.min(WORLD.height - VIEW.height, player.state.y - VIEW.height / 2)),
    };
  }

  function drawGround(world, camera, time) {
    context.fillStyle = PALETTE.grassDay;
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    // Chequered mowing stripes so movement reads at a glance.
    context.fillStyle = PALETTE.grassDark;
    const tile = 120;
    const startX = Math.floor(camera.x / tile) * tile;
    const startY = Math.floor(camera.y / tile) * tile;
    for (let x = startX; x < camera.x + VIEW.width + tile; x += tile) {
      for (let y = startY; y < camera.y + VIEW.height + tile; y += tile) {
        if (((x / tile) + (y / tile)) % 2 === 0) context.fillRect(x - camera.x, y - camera.y, tile, tile);
      }
    }
    for (const tuft of world.state.tufts) {
      const x = tuft.x - camera.x;
      const y = tuft.y - camera.y;
      if (x < -20 || y < -20 || x > VIEW.width + 20 || y > VIEW.height + 20) continue;
      if (tuft.kind === 0) {
        context.strokeStyle = PALETTE.grassLight;
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x - 3, y - 8 - tuft.seed * 5);
        context.moveTo(x + 3, y);
        context.lineTo(x + 5, y - 7 - tuft.seed * 4);
        context.stroke();
      } else if (tuft.kind === 1) {
        context.fillStyle = '#e8d44d';
        context.beginPath();
        context.arc(x, y, 2.4, 0, Math.PI * 2);
        context.fill();
      } else {
        context.fillStyle = 'rgba(122,92,62,0.5)';
        context.beginPath();
        context.ellipse(x, y, 9, 5, tuft.seed * 3, 0, Math.PI * 2);
        context.fill();
      }
    }
    // Drifting weather: soft rain streaks on a slow cycle.
    const rain = (Math.sin(time * 0.11) + 1) / 2 > 0.72;
    if (rain) {
      context.strokeStyle = 'rgba(180,205,230,0.35)';
      context.lineWidth = 1.5;
      context.beginPath();
      for (let i = 0; i < 46; i += 1) {
        const rx = ((i * 173 + time * 420) % (VIEW.width + 60)) - 30;
        const ry = ((i * 291 + time * 640) % (VIEW.height + 40)) - 20;
        context.moveTo(rx, ry);
        context.lineTo(rx - 5, ry + 13);
      }
      context.stroke();
    }
  }

  function drawTree(node, x, y) {
    context.fillStyle = PALETTE.trunk;
    context.fillRect(x - 4, y - 4, 8, 14);
    context.fillStyle = PALETTE.canopy;
    context.beginPath();
    context.arc(x, y - 14, node.radius, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.canopyLight;
    context.beginPath();
    context.arc(x - node.radius * 0.35, y - 14 - node.radius * 0.3, node.radius * 0.55, 0, Math.PI * 2);
    context.arc(x + node.radius * 0.4, y - 10 - node.radius * 0.2, node.radius * 0.45, 0, Math.PI * 2);
    context.fill();
  }

  function drawRock(node, x, y) {
    context.fillStyle = PALETTE.rockDark;
    context.beginPath();
    context.ellipse(x, y + 3, node.radius, node.radius * 0.72, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.rock;
    context.beginPath();
    context.ellipse(x - 3, y - 3, node.radius * 0.78, node.radius * 0.55, -0.3, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(40,44,50,0.5)';
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(x - 8, y - 6);
    context.lineTo(x + 2, y + 1);
    context.lineTo(x + 9, y - 3);
    context.stroke();
  }

  function drawBush(node, x, y) {
    context.fillStyle = PALETTE.bush;
    context.beginPath();
    context.arc(x, y, node.radius, 0, Math.PI * 2);
    context.arc(x - 10, y + 5, node.radius * 0.65, 0, Math.PI * 2);
    context.arc(x + 11, y + 4, node.radius * 0.6, 0, Math.PI * 2);
    context.fill();
    if (node.health > 0) {
      context.fillStyle = PALETTE.berry;
      for (let i = 0; i < 6; i += 1) {
        const a = node.seed * 6 + i * 1.05;
        context.beginPath();
        context.arc(x + Math.cos(a) * 10, y + Math.sin(a) * 8, 3.2, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  function drawNode(node, camera, highlighted) {
    const shakeX = node.shake > 0 ? Math.sin(node.shake * 22) * 3 * node.shake : 0;
    const x = node.x - camera.x + shakeX;
    const y = node.y - camera.y;
    if (x < -60 || y < -60 || x > VIEW.width + 60 || y > VIEW.height + 60) return;
    context.fillStyle = 'rgba(0,0,0,0.22)';
    context.beginPath();
    context.ellipse(x, y + node.radius * 0.55, node.radius * 0.9, node.radius * 0.34, 0, 0, Math.PI * 2);
    context.fill();
    if (node.kind === 'tree') drawTree(node, x, y);
    else if (node.kind === 'rock') drawRock(node, x, y);
    else drawBush(node, x, y);
    if (highlighted) {
      context.strokeStyle = '#ffd75e';
      context.lineWidth = 2.5;
      context.beginPath();
      context.arc(x, y, node.radius + 8, 0, Math.PI * 2);
      context.stroke();
      hud.text('Hold E — gather', x, y - node.radius - 18, 15, '#ffd75e', 'center');
    }
    if (node.health > 0 && node.health < node.maxHealth) {
      context.fillStyle = 'rgba(0,0,0,0.5)';
      context.fillRect(x - 16, y + node.radius + 6, 32, 5);
      context.fillStyle = '#ffd75e';
      context.fillRect(x - 16, y + node.radius + 6, 32 * (node.health / node.maxHealth), 5);
    }
  }

  function drawCampfire(structure, camera, time) {
    const x = structure.x - camera.x;
    const y = structure.y - camera.y;
    context.fillStyle = PALETTE.rockDark;
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      context.beginPath();
      context.arc(x + Math.cos(a) * 16, y + Math.sin(a) * 12, 5, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = PALETTE.trunk;
    context.save();
    context.translate(x, y);
    context.rotate(0.6);
    context.fillRect(-13, -3, 26, 6);
    context.rotate(-1.2);
    context.fillRect(-13, -3, 26, 6);
    context.restore();
    const flicker = 1 + Math.sin(time * 11 + structure.seed * 9) * 0.16;
    const flame = (radius, color, lift) => {
      context.fillStyle = color;
      context.beginPath();
      context.ellipse(x, y - lift, radius * flicker, radius * 1.5 * flicker, 0, 0, Math.PI * 2);
      context.fill();
    };
    flame(11, PALETTE.fireOuter, 8);
    flame(7.5, PALETTE.fireMid, 9);
    flame(4, PALETTE.fireCore, 10);
    context.fillStyle = 'rgba(255,177,58,0.9)';
    for (let i = 0; i < 4; i += 1) {
      const rise = ((time * 26 + i * 17 + structure.seed * 40) % 34);
      context.beginPath();
      context.arc(x + Math.sin(time * 3 + i * 2) * 5, y - 12 - rise, 1.7, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawWall(structure, camera) {
    const x = structure.x - camera.x;
    const y = structure.y - camera.y;
    context.save();
    context.translate(x, y);
    context.rotate(structure.angle);
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.fillRect(-30, -6, 60, 16);
    context.fillStyle = PALETTE.wallWood;
    context.fillRect(-30, -10, 60, 16);
    context.fillStyle = PALETTE.wallDark;
    context.fillRect(-30, -10, 60, 4);
    for (let i = -24; i <= 24; i += 12) context.fillRect(i - 1.5, -10, 3, 16);
    if (structure.health < 30) {
      context.strokeStyle = 'rgba(30,20,10,0.7)';
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(-14, -8);
      context.lineTo(-4, 0);
      context.lineTo(-10, 5);
      context.moveTo(10, -8);
      context.lineTo(16, 1);
      context.stroke();
    }
    context.restore();
  }

  function drawSurvivor(player, camera) {
    const p = player.state;
    const x = p.x - camera.x;
    const y = p.y - camera.y;
    const bob = p.moving ? Math.sin(p.walkPhase) * 2 : 0;
    context.fillStyle = 'rgba(0,0,0,0.3)';
    context.beginPath();
    context.ellipse(x, y + 13, 15, 6, 0, 0, Math.PI * 2);
    context.fill();
    context.save();
    context.translate(x, y + bob * 0.4);
    context.rotate(p.facing);
    context.fillStyle = '#54432c';
    const step = p.moving ? Math.sin(p.walkPhase) * 6 : 0;
    context.fillRect(-4 + step, -13, 7, 6);
    context.fillRect(-4 - step, 7, 7, 6);
    // Body in a mustard coat, rust hood, face toward the aim.
    context.fillStyle = p.hurtFlash > 0.4 ? '#ff8a7a' : PALETTE.playerBody;
    context.beginPath();
    context.arc(0, 0, 15, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.playerHood;
    context.beginPath();
    context.arc(2, 0, 10, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#f2c99a';
    context.beginPath();
    context.arc(6, 0, 6, 0, Math.PI * 2);
    context.fill();
    // Tool in hand: spear or axe changes the silhouette.
    context.strokeStyle = '#6b4a29';
    context.lineWidth = 3.5;
    context.beginPath();
    context.moveTo(8, 10);
    context.lineTo(p.tools.spear ? 34 : 22, 16);
    context.stroke();
    if (p.tools.spear) {
      context.fillStyle = '#cfd6de';
      context.beginPath();
      context.moveTo(34, 16);
      context.lineTo(44, 19);
      context.lineTo(35, 22);
      context.closePath();
      context.fill();
    } else if (p.tools.axe) {
      context.fillStyle = '#9aa1a9';
      context.fillRect(18, 8, 9, 10);
    }
    context.restore();
    if (p.hurtFlash > 0) {
      context.strokeStyle = `rgba(255,81,71,${p.hurtFlash * 0.8})`;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(x, y, 21, 0, Math.PI * 2);
      context.stroke();
    }
  }

  function drawWolf(wolf, camera) {
    const x = wolf.x - camera.x;
    const y = wolf.y - camera.y;
    if (x < -50 || y < -50 || x > VIEW.width + 50 || y > VIEW.height + 50) return;
    context.fillStyle = 'rgba(0,0,0,0.3)';
    context.beginPath();
    context.ellipse(x, y + 9, 17, 6, 0, 0, Math.PI * 2);
    context.fill();
    context.save();
    context.translate(x, y);
    context.rotate(wolf.facing);
    const legSwing = Math.sin(wolf.walkPhase) * 5;
    context.fillStyle = PALETTE.wolfDark;
    context.fillRect(-8 + legSwing, -13, 5, 7);
    context.fillRect(4 - legSwing, -13, 5, 7);
    context.fillRect(-8 - legSwing, 6, 5, 7);
    context.fillRect(4 + legSwing, 6, 5, 7);
    context.fillStyle = wolf.hurtFlash > 0.4 ? '#8a4a44' : PALETTE.wolfBody;
    context.beginPath();
    context.ellipse(0, 0, 19, 11, 0, 0, Math.PI * 2);
    context.fill();
    // Tail and head with a snout, ears and glowing eyes.
    context.strokeStyle = PALETTE.wolfDark;
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(-17, 0);
    context.lineTo(-27, -4);
    context.stroke();
    context.fillStyle = PALETTE.wolfBody;
    context.beginPath();
    context.arc(17, 0, 9, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.ellipse(25, 0, 7, 4.5, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.wolfDark;
    context.beginPath();
    context.moveTo(12, -8);
    context.lineTo(16, -14);
    context.lineTo(19, -7);
    context.moveTo(12, 8);
    context.lineTo(16, 14);
    context.lineTo(19, 7);
    context.fill();
    context.fillStyle = PALETTE.wolfEye;
    context.beginPath();
    context.arc(20, -3.5, 1.8, 0, Math.PI * 2);
    context.arc(20, 3.5, 1.8, 0, Math.PI * 2);
    context.fill();
    context.restore();
    if (wolf.health < 3) {
      context.fillStyle = 'rgba(0,0,0,0.55)';
      context.fillRect(x - 16, y - 26, 32, 5);
      context.fillStyle = PALETTE.danger;
      context.fillRect(x - 16, y - 26, 32 * (wolf.health / 3), 5);
    }
  }

  function drawNight(world, camera, player, time) {
    const dark = world.darkness();
    if (dark <= 0.02) return;
    lightContext.setTransform(1, 0, 0, 1, 0, 0);
    lightContext.clearRect(0, 0, VIEW.width, VIEW.height);
    lightContext.fillStyle = `rgba(6, 10, 26, ${0.78 * dark})`;
    lightContext.fillRect(0, 0, VIEW.width, VIEW.height);
    lightContext.globalCompositeOperation = 'destination-out';
    const cutLight = (x, y, radius, strength) => {
      const gradient = lightContext.createRadialGradient(x, y, 8, x, y, radius);
      gradient.addColorStop(0, `rgba(0,0,0,${strength})`);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      lightContext.fillStyle = gradient;
      lightContext.beginPath();
      lightContext.arc(x, y, radius, 0, Math.PI * 2);
      lightContext.fill();
    };
    for (const s of world.state.structures) {
      if (s.kind !== 'campfire') continue;
      const flicker = 1 + Math.sin(time * 9 + s.seed * 7) * 0.07;
      cutLight(s.x - camera.x, s.y - camera.y, CAMPFIRE.lightRadius * flicker, 0.95);
    }
    cutLight(player.state.x - camera.x, player.state.y - camera.y, 130, 0.55);
    lightContext.globalCompositeOperation = 'source-over';
    context.drawImage(lightCanvas, 0, 0);
    // Fireflies drift in the dark.
    if (dark > 0.5) {
      context.fillStyle = 'rgba(214,240,140,0.8)';
      for (let i = 0; i < 14; i += 1) {
        const fx = ((i * 211 + Math.sin(time * 0.7 + i) * 30 + VIEW.width) % VIEW.width);
        const fy = ((i * 157 + Math.cos(time * 0.5 + i * 2) * 24 + VIEW.height) % VIEW.height);
        context.beginPath();
        context.arc(fx, fy, 1.8, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  function drawPanelScreen(title, lines, prompt) {
    context.fillStyle = 'rgba(8, 14, 10, 0.62)';
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    const width = 640;
    const height = 150 + lines.length * 30;
    const x = (VIEW.width - width) / 2;
    const y = (VIEW.height - height) / 2;
    hud.panel(x, y, width, height);
    hud.text(title, VIEW.width / 2, y + 66, 46, PALETTE.text, 'center');
    lines.forEach((line, index) => {
      hud.text(line, VIEW.width / 2, y + 112 + index * 30, 19, PALETTE.muted, 'center');
    });
    hud.text(prompt, VIEW.width / 2, y + height - 26, 20, '#ffd75e', 'center');
  }

  function draw(game, screen, message) {
    const { world, player, creatures } = game;
    const camera = cameraFor(player);
    const time = world.state.elapsed;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    drawGround(world, camera, time);
    const target = player.state.gatherTarget;
    const drawables = [];
    for (const node of world.state.nodes) drawables.push({ y: node.y, kind: 'node', item: node });
    for (const s of world.state.structures) drawables.push({ y: s.y, kind: 'structure', item: s });
    for (const wolf of creatures.wolves) drawables.push({ y: wolf.y, kind: 'wolf', item: wolf });
    drawables.push({ y: player.state.y, kind: 'player', item: player });
    drawables.sort((a, b) => a.y - b.y);
    for (const entry of drawables) {
      if (entry.kind === 'node') drawNode(entry.item, camera, entry.item === target);
      else if (entry.kind === 'structure') {
        if (entry.item.kind === 'campfire') drawCampfire(entry.item, camera, time);
        else drawWall(entry.item, camera);
      } else if (entry.kind === 'wolf') drawWolf(entry.item, camera);
      else drawSurvivor(player, camera);
    }
    drawNight(world, camera, player, time);

    if (screen === SCREEN_TITLE) {
      drawPanelScreen('Emberwild — Five Nights', [
        'Gather wood, stone and berries by day.',
        'Craft a campfire, walls, a spear and an axe (keys 1–4).',
        'Cook at the fire, eat to keep hunger up, and hold the',
        'firelight against the wolves for five nights.',
        '',
        'WASD move · Hold E to gather · Click to attack',
      ], 'Press Space or click to begin');
      return;
    }
    hud.drawVitals(player);
    hud.drawDayDial(world);
    hud.drawCraftList(player);
    hud.drawInventory(player);
    hud.drawMinimap(world, player, creatures.wolves);
    hud.drawThreatArrows(camera, creatures.wolves);
    hud.drawControlsHint();
    hud.drawMessage(message);

    const stats = world.state.stats;
    if (screen === SCREEN_PAUSED) {
      drawPanelScreen('Paused', ['The forest waits.'], 'Press P to resume');
    } else if (screen === SCREEN_OVER) {
      drawPanelScreen('The night took you', [
        `Days survived: ${world.state.day}   Nights survived: ${stats.nightsSurvived}`,
        `Gathered: ${stats.gathered}   Built: ${stats.built}   Meals cooked: ${stats.cooked}`,
        `Wolves driven off: ${stats.wolvesDown}`,
        `Best so far: ${game.best} night${game.best === 1 ? '' : 's'}`,
      ], 'Press Space or click to try again');
    } else if (screen === SCREEN_WON) {
      drawPanelScreen('Five nights survived!', [
        'Dawn breaks over a quiet forest. You made it.',
        `Gathered: ${stats.gathered}   Built: ${stats.built}   Meals cooked: ${stats.cooked}`,
        `Wolves driven off: ${stats.wolvesDown}   Health left: ${Math.ceil(player.state.health)}`,
      ], 'Press Space or click to play again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, cameraFor };
}
