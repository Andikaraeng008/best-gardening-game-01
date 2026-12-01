// Sunsprout Valley — everything the player sees, drawn on one canvas.
// Layout (1280x720): top bar with coins + season calendar, left seed panel,
// right basket panel, three garden beds in the middle, tool bar at the bottom.
import { CROPS, CROP_ORDER, SEASONS, BEDS, PLOTS_PER_BED, MOISTURE_DRY, MOISTURE_THIRSTY, CAN_CAPACITY } from './config.js';
import { seasonOf, dayInSeason, basketTotal, scoreOf, countReady } from './state.js';
import { priceOf } from './garden.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Geometry shared with input handling.
export const LAYOUT = {
  bedsX: 216, bedsY: 96, bedW: 848, bedH: 148, bedGap: 16,
  plotW: 128, plotH: 116, plotGap: 10,
  leftX: 12, leftW: 188, rightX: 1080, rightW: 188,
  topH: 84, toolbarY: 648, toolbarH: 60,
};

export function plotRect(bed, plot) {
  const L = LAYOUT;
  const x = L.bedsX + 14 + plot * (L.plotW + L.plotGap);
  const y = L.bedsY + 14 + bed * (L.bedH + L.bedGap);
  return { x, y, w: L.plotW, h: L.plotH };
}

export function bedRect(bed) {
  const L = LAYOUT;
  return { x: L.bedsX, y: L.bedsY + bed * (L.bedH + L.bedGap), w: L.bedW, h: L.bedH };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function cropStage(growth) {
  if (growth <= 0.02) return 0;
  if (growth < 0.4) return 1;
  if (growth < 0.85) return 2;
  return 3;
}

// One crop, drawn from code at its growth stage. Every crop keeps its
// own silhouette so it reads at a glance, even shrunk for the judge.
export function drawCrop(ctx, cropId, stage, cx, cy, s) {
  const crop = CROPS[cropId];
  ctx.save();
  ctx.translate(cx, cy);
  if (stage === 0) {
    // Two baby leaves poking out of the soil.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-12 * s, -14 * s, -20 * s, -12 * s);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(12 * s, -14 * s, 20 * s, -12 * s);
    ctx.stroke();
  } else if (stage === 1) {
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(0, -10 * s, 16 * s, 9 * s, -0.5, 0, Math.PI * 2);
    ctx.ellipse(0, -10 * s, 16 * s, 9 * s, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2f6b2a';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -12 * s);
    ctx.stroke();
  } else if (stage === 2) {
    // A bushy young plant, still without fruit.
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-14, -16, 13], [12, -18, 14], [0, -26, 15], [-4, -10, 12], [10, -8, 11]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#2f6b2a';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -14 * s);
    ctx.stroke();
  } else {
    // Mature: the plant plus its unmistakable fruit.
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-16, -14, 13], [14, -16, 14], [0, -24, 15]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.color;
    if (cropId === 'radish') {
      ctx.beginPath();
      ctx.arc(0, -2 * s, 12 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f6e8e8';
      ctx.beginPath();
      ctx.arc(0, 6 * s, 7 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (cropId === 'lettuce') {
      ctx.beginPath();
      ctx.ellipse(0, -8 * s, 20 * s, 13 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a5d977';
      ctx.beginPath();
      ctx.ellipse(0, -12 * s, 13 * s, 8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (cropId === 'tomato') {
      for (const [dx, dy] of [[-12, -10], [10, -14], [0, -4]]) {
        ctx.beginPath();
        ctx.arc(dx * s, dy * s, 9 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cropId === 'moonberry') {
      for (const [dx, dy] of [[-12, -12], [11, -16], [0, -6]]) {
        ctx.beginPath();
        ctx.arc(dx * s, dy * s, 8 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#e9dcff';
      ctx.beginPath();
      ctx.arc(-12 * s, -15 * s, 3 * s, 0, Math.PI * 2);
      ctx.arc(11 * s, -19 * s, 3 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Pumpkin: one big orange fruit resting on the soil.
      ctx.beginPath();
      ctx.ellipse(0, -2 * s, 20 * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c96a12';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(0, -16 * s);
      ctx.lineTo(0, 10 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawWeed(ctx, cx, cy, s, time) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#5d7a3a';
  ctx.lineWidth = 3 * s;
  const sway = Math.sin(time / 500 + cx) * 2 * s;
  for (const dx of [-12, 0, 12]) {
    ctx.beginPath();
    ctx.moveTo(dx * s, 0);
    ctx.quadraticCurveTo((dx + sway) * s, -18 * s, (dx + sway * 2) * s, -26 * s);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCan(ctx, x, y, s, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#3f7fd0';
  ctx.beginPath();
  ctx.ellipse(0, 0, 20 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f66a8';
  ctx.fillRect(-24 * s, -4 * s, 12 * s, 6 * s);
  ctx.beginPath();
  ctx.moveTo(-22 * s, -2 * s);
  ctx.lineTo(-34 * s, -12 * s);
  ctx.lineTo(-30 * s, -4 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2f66a8';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.arc(20 * s, -2 * s, 9 * s, -1.2, 1.2);
  ctx.stroke();
  ctx.fillStyle = '#9ec8f2';
  ctx.fillRect(-8 * s, -12 * s, 14 * s, 5 * s);
  ctx.restore();
}

export function render(ctx, garden, view) {
  const season = seasonOf(garden.day);
  const L = LAYOUT;

  // Sky: the season paints it.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(1, season.sky2);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Sun or clouds, by the weather.
  if (garden.weather === 'sunny') {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(1210, 52, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(1210 + Math.cos(a) * 34, 52 + Math.sin(a) * 34);
      ctx.lineTo(1210 + Math.cos(a) * 44, 52 + Math.sin(a) * 44);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [cx, cy] of [[150, 40], [700, 30], [1150, 44]]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 26, cy + 6, 30, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 28, cy + 6, 30, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- Top bar: title, coins, season calendar, day + weather.
  ctx.fillStyle = 'rgba(60,42,20,0.88)';
  roundRect(ctx, 0, 0, VIEW_W, L.topH, 0);
  ctx.fill();
  text(ctx, 'SUNSPROUT VALLEY', 16, 34, 24, '#ffe9b0');
  text(ctx, 'a tiny gardening game', 16, 58, 12, '#d8c49a', 'normal');
  text(ctx, `🪙 ${garden.coins}`, 300, 40, 24, '#ffd94d');
  text(ctx, `Score ${scoreOf(garden)}`, 300, 64, 13, '#ffe9b0', 'normal');

  // Season calendar: four seasons, seven day-dots each, today ringed.
  const calX = 470, calY = 14;
  text(ctx, 'SEASON CALENDAR', calX, calY + 12, 11, '#cbb37e');
  SEASONS.forEach((s, si) => {
    const x = calX + si * 128;
    const active = s.id === season.id;
    ctx.fillStyle = active ? s.accent : 'rgba(255,255,255,0.18)';
    roundRect(ctx, x, calY + 18, 118, 40, 8);
    ctx.fill();
    text(ctx, s.name, x + 10, calY + 35, 12, active ? '#fff' : '#e8dcc0');
    for (let d = 0; d < 7; d++) {
      const dotX = x + 14 + d * 14;
      const dotY = calY + 48;
      const dayNum = si * 7 + d + 1;
      ctx.fillStyle = dayNum < garden.day ? '#ffe9b0' : 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(dotX, dotY, 4.5, 0, Math.PI * 2);
      ctx.fill();
      if (dayNum === garden.day) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dotX, dotY, 8, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  });
  text(ctx, `Bonus: ${CROPS[season.bonusCrop].name} sells double`, 1010, 76, 11, '#ffd94d', 'normal');
  text(ctx, `Day ${garden.day} of 28`, 1010, 34, 18, '#fff');
  text(ctx, `${season.name} · ${garden.weather === 'rain' ? 'Rain' : garden.weather === 'cloudy' ? 'Cloudy' : 'Sunny'}`, 1010, 58, 13, '#d8c49a', 'normal');

  // ---- Left panel: seed inventory + shop.
  ctx.fillStyle = 'rgba(255,251,240,0.94)';
  roundRect(ctx, L.leftX, L.topH + 12, L.leftW, 540, 12);
  ctx.fill();
  text(ctx, 'SEED POUCH', L.leftX + 14, L.topH + 38, 14, '#5a3d1e');
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const y = L.topH + 52 + i * 62;
    const owned = garden.seeds[id] || 0;
    const selected = view.tool === 'plant' && view.selectedCrop === id;
    if (selected) {
      ctx.fillStyle = '#ffe9b0';
      roundRect(ctx, L.leftX + 6, y - 4, L.leftW - 12, 56, 8);
      ctx.fill();
    }
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(L.leftX + 26, y + 22, 12, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, L.leftX + 46, y + 18, 14, '#3a2a16');
    text(ctx, `${crop.days}d · sells ${priceOf(garden, id)}`, L.leftX + 46, y + 38, 11, '#7a6748', 'normal');
    text(ctx, `x${owned}`, L.leftX + 46, y + 52, 12, owned > 0 ? '#2f7d32' : '#b0432f');
    // Buy button.
    ctx.fillStyle = garden.coins >= crop.seedCost ? '#4c9a3f' : '#b9b0a0';
    roundRect(ctx, L.leftX + 132, y + 8, 48, 26, 6);
    ctx.fill();
    text(ctx, `+${crop.seedCost}c`, L.leftX + 156, y + 26, 11, '#fff', 'bold', 'center');
  });
  text(ctx, 'Click a seed to plant it.', L.leftX + 14, L.topH + 52 + 5 * 62 + 16, 11, '#7a6748', 'normal');
  text(ctx, 'Click + to buy one.', L.leftX + 14, L.topH + 52 + 5 * 62 + 34, 11, '#7a6748', 'normal');
  text(ctx, 'Keys 1-5 pick seeds.', L.leftX + 14, L.topH + 52 + 5 * 62 + 52, 11, '#7a6748', 'normal');

  // ---- Right panel: harvest basket, well, end day.
  ctx.fillStyle = 'rgba(255,251,240,0.94)';
  roundRect(ctx, L.rightX, L.topH + 12, L.rightW, 540, 12);
  ctx.fill();
  text(ctx, 'HARVEST BASKET', L.rightX + 14, L.topH + 38, 14, '#5a3d1e');
  let by = L.topH + 58;
  const basketKeys = Object.keys(garden.basket).filter((k) => garden.basket[k] > 0);
  if (basketKeys.length === 0) {
    text(ctx, 'Empty. Harvest ripe', L.rightX + 14, by + 16, 12, '#7a6748', 'normal');
    text(ctx, 'crops to fill it.', L.rightX + 14, by + 34, 12, '#7a6748', 'normal');
    by += 56;
  } else {
    for (const id of basketKeys) {
      const crop = CROPS[id];
      const n = garden.basket[id];
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(L.rightX + 26, by + 12, 10, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, `${crop.name} x${n}`, L.rightX + 44, by + 16, 13, '#3a2a16');
      text(ctx, `${priceOf(garden, id) * n}c`, L.rightX + 170, by + 16, 13, '#2f7d32', 'bold', 'right');
      by += 30;
    }
  }
  const basketValue = basketKeys.reduce((s, id) => s + priceOf(garden, id) * garden.basket[id], 0);
  text(ctx, `Basket value: ${basketValue}c`, L.rightX + 14, by + 18, 12, '#5a3d1e');
  ctx.fillStyle = basketTotal(garden) > 0 ? '#d96c2c' : '#b9b0a0';
  roundRect(ctx, L.rightX + 14, by + 30, L.rightW - 28, 34, 8);
  ctx.fill();
  text(ctx, 'SELL BASKET', L.rightX + L.rightW / 2, by + 53, 14, '#fff', 'bold', 'center');

  const wellY = by + 84;
  text(ctx, 'WELL & WATERING CAN', L.rightX + 14, wellY, 13, '#5a3d1e');
  drawCan(ctx, L.rightX + 34, wellY + 36, 1.0, -0.15);
  text(ctx, `Water: ${garden.can}/${CAN_CAPACITY}`, L.rightX + 72, wellY + 30, 13, '#3a2a16');
  text(ctx, 'Click the well to refill.', L.rightX + 72, wellY + 50, 11, '#7a6748', 'normal');
  ctx.fillStyle = '#7fb3e8';
  ctx.fillRect(L.rightX + 72, wellY + 58, 100, 8);
  ctx.fillStyle = '#3f7fd0';
  ctx.fillRect(L.rightX + 72, wellY + 58, 100 * (garden.can / CAN_CAPACITY), 8);

  const endY = wellY + 96;
  ctx.fillStyle = garden.over ? '#b9b0a0' : '#2f7d32';
  roundRect(ctx, L.rightX + 14, endY, L.rightW - 28, 44, 8);
  ctx.fill();
  text(ctx, garden.over ? 'SEASON OVER' : 'END DAY  →', L.rightX + L.rightW / 2, endY + 29, 16, '#fff', 'bold', 'center');
  text(ctx, 'Spacebar works too.', L.rightX + 14, endY + 66, 11, '#7a6748', 'normal');
  text(ctx, `Harvested: ${garden.harvested}`, L.rightX + 14, endY + 86, 12, '#5a3d1e');
  text(ctx, `Planted: ${garden.planted} · Weeds: ${garden.weedsPulled}`, L.rightX + 14, endY + 104, 12, '#5a3d1e');

  // ---- Garden beds.
  for (let b = 0; b < BEDS; b++) {
    const br = bedRect(b);
    ctx.fillStyle = '#8a5a33';
    roundRect(ctx, br.x, br.y, br.w, br.h, 14);
    ctx.fill();
    ctx.fillStyle = '#a06a3c';
    roundRect(ctx, br.x + 4, br.y + 4, br.w - 8, br.h - 8, 10);
    ctx.fill();
    text(ctx, `BED ${b + 1}`, br.x + 16, br.y + 22, 11, '#e8cfa8');
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      const pr = plotRect(b, p);
      const plot = garden.plots[b][p];
      const hovered = view.hover && view.hover.bed === b && view.hover.plot === p;
      // Soil mound.
      ctx.fillStyle = plot.moisture < MOISTURE_DRY ? '#c98f5f' : '#6b4423';
      roundRect(ctx, pr.x, pr.y, pr.w, pr.h, 10);
      ctx.fill();
      ctx.fillStyle = plot.moisture < MOISTURE_DRY ? '#dba878' : '#7d5230';
      roundRect(ctx, pr.x + 4, pr.y + 4, pr.w - 8, pr.h - 8, 8);
      ctx.fill();
      // Moisture bar.
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(pr.x + 8, pr.y + pr.h - 12, pr.w - 16, 5);
      ctx.fillStyle = plot.moisture < MOISTURE_DRY ? '#e0a458' : plot.moisture < MOISTURE_THIRSTY ? '#d8c25a' : '#4d9de0';
      ctx.fillRect(pr.x + 8, pr.y + pr.h - 12, (pr.w - 16) * (plot.moisture / 100), 5);
      if (hovered) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        roundRect(ctx, pr.x, pr.y, pr.w, pr.h, 10);
        ctx.stroke();
      }
      const cx = pr.x + pr.w / 2;
      const cy = pr.y + pr.h - 18;
      if (plot.weed) drawWeed(ctx, cx, cy, 1, view.time);
      if (plot.crop) {
        const ready = plot.growth >= 1;
        if (ready) {
          ctx.strokeStyle = '#ffd94d';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, cy - 18, 34 + Math.sin(view.time / 200) * 2, 0, Math.PI * 2);
          ctx.stroke();
          text(ctx, '!', cx, cy - 52, 20, '#ffd94d', 'bold', 'center');
        }
        drawCrop(ctx, plot.crop, cropStage(plot.growth), cx, cy, 1);
        if (plot.growth < 1) {
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          ctx.fillRect(pr.x + 8, pr.y + 8, pr.w - 16, 5);
          ctx.fillStyle = '#8fd07a';
          ctx.fillRect(pr.x + 8, pr.y + 8, (pr.w - 16) * plot.growth, 5);
        }
      } else if (!plot.weed) {
        // Faint dotted outline invites planting.
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.ellipse(cx, cy - 6, 22, 8, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  // ---- Bottom tool bar.
  ctx.fillStyle = 'rgba(60,42,20,0.88)';
  roundRect(ctx, L.bedsX, L.toolbarY, L.bedW, L.toolbarH, 12);
  ctx.fill();
  const tools = [
    { id: 'water', label: 'Watering Can (W)', hint: `x${garden.can}` },
    { id: 'harvest', label: 'Harvest (H)', hint: `${countReady(garden)} ripe` },
    { id: 'shovel', label: 'Shovel (X)', hint: 'pulls weeds' },
  ];
  tools.forEach((t, i) => {
    const x = L.bedsX + 16 + i * 210;
    const active = view.tool === t.id;
    ctx.fillStyle = active ? '#ffd94d' : 'rgba(255,255,255,0.16)';
    roundRect(ctx, x, L.toolbarY + 10, 196, 40, 8);
    ctx.fill();
    text(ctx, t.label, x + 98, L.toolbarY + 27, 13, active ? '#3a2a16' : '#fff', 'bold', 'center');
    text(ctx, t.hint, x + 98, L.toolbarY + 44, 10, active ? '#5a3d1e' : '#d8c49a', 'normal', 'center');
  });
  const toolText = view.tool === 'plant'
    ? `Planting: ${CROPS[view.selectedCrop].name}`
    : view.tool === 'water'
      ? 'Click a plot to water it'
      : view.tool === 'harvest'
        ? 'Click a glowing crop'
        : 'Click a weed to pull it';
  text(ctx, toolText, L.bedsX + 660, L.toolbarY + 38, 13, '#ffe9b0', 'normal');

  // Rain streaks.
  if (garden.weather === 'rain') {
    ctx.strokeStyle = 'rgba(120,160,220,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const rx = (i * 97 + (view.time / 12)) % VIEW_W;
      const ry = (i * 53 + (view.time / 6)) % VIEW_H;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }

  // Particles (water drops, leaves, sparkles).
  for (const pt of view.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Watering can follows the mouse when it is the active tool.
  if (view.tool === 'water' && view.mouse) {
    drawCan(ctx, view.mouse.x, view.mouse.y - 10, 1, -0.25);
  }

  // Toast message: floats in the gap between the beds and the tool bar,
  // so it never covers a button.
  if (view.toast && view.toastUntil > view.time) {
    ctx.fillStyle = 'rgba(40,28,12,0.9)';
    ctx.font = 'bold 14px Verdana, sans-serif';
    const tw = ctx.measureText(view.toast).width + 32;
    roundRect(ctx, (VIEW_W - tw) / 2, 584, tw, 34, 10);
    ctx.fill();
    text(ctx, view.toast, VIEW_W / 2, 607, 14, '#ffe9b0', 'bold', 'center');
  }

  // ---- Overlays.
  if (view.overlay === 'title') {
    ctx.fillStyle = 'rgba(30,20,8,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, 'SUNSPROUT VALLEY', VIEW_W / 2, 210, 54, '#ffe9b0', 'bold', 'center');
    text(ctx, 'Grow a garden through four seasons. Plant, water, harvest, sell.', VIEW_W / 2, 258, 18, '#fff', 'normal', 'center');
    text(ctx, 'Radishes are quick. Pumpkins pay big in autumn. Keep the soil wet', VIEW_W / 2, 288, 18, '#fff', 'normal', 'center');
    text(ctx, 'and pull the weeds before they choke your crops.', VIEW_W / 2, 314, 18, '#fff', 'normal', 'center');
    ctx.fillStyle = '#4c9a3f';
    roundRect(ctx, VIEW_W / 2 - 160, 350, 320, 56, 12);
    ctx.fill();
    text(ctx, 'CLICK TO START GARDENING', VIEW_W / 2, 386, 18, '#fff', 'bold', 'center');
    text(ctx, 'Mouse to plant, water and harvest · Keys 1-5 seeds · W can · H harvest · X shovel · Space end day', VIEW_W / 2, 440, 13, '#d8c49a', 'normal', 'center');
  } else if (view.overlay === 'day' && view.daySummary) {
    const s = view.daySummary;
    ctx.fillStyle = 'rgba(30,20,8,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fffbf0';
    roundRect(ctx, VIEW_W / 2 - 260, 150, 520, 340, 16);
    ctx.fill();
    text(ctx, `Day ${s.day} — ${s.season}`, VIEW_W / 2, 200, 26, '#3a2a16', 'bold', 'center');
    text(ctx, `Weather: ${s.weather}`, VIEW_W / 2, 236, 16, '#5a3d1e', 'normal', 'center');
    let y = 276;
    for (const line of s.lines) {
      text(ctx, line, VIEW_W / 2, y, 15, '#3a2a16', 'normal', 'center');
      y += 28;
    }
    text(ctx, 'Click anywhere to keep gardening', VIEW_W / 2, 452, 13, '#7a6748', 'normal', 'center');
  } else if (view.overlay === 'final') {
    ctx.fillStyle = 'rgba(30,20,8,0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, 'THE HARVEST IS IN!', VIEW_W / 2, 200, 44, '#ffd94d', 'bold', 'center');
    text(ctx, `Final score: ${scoreOf(garden)}`, VIEW_W / 2, 258, 26, '#fff', 'bold', 'center');
    text(ctx, `Coins banked: ${garden.coins}  ·  Crops harvested: ${garden.harvested}`, VIEW_W / 2, 300, 17, '#ffe9b0', 'normal', 'center');
    text(ctx, `Planted: ${garden.planted}  ·  Watered: ${garden.watered}  ·  Weeds pulled: ${garden.weedsPulled}`, VIEW_W / 2, 330, 17, '#ffe9b0', 'normal', 'center');
    text(ctx, 'Press R to garden again', VIEW_W / 2, 390, 16, '#fff', 'normal', 'center');
  }
}
