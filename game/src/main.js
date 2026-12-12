// The Ember Atlas: a roguelike deckbuilder. You are the mapmaker Sella,
// climbing a drowned spire whose rooms rearrange every run. Your deck is
// your atlas: every card is a place you have charted, and playing it redraws
// that place onto the fight. Beat the Atlas Eater on floor 9 to finish the map.

import { CARDS, RELICS, POTIONS, EVENTS, DIFFICULTIES } from "./data.js";
import {
  newRun, startCombat, playCard, endTurn, usePotion, canPlay, needsTarget,
  livingEnemies, intentText, cardDef, makeCard, reachableNodes, fightRewards,
  gainRelic, shopStock, applyEventChoice, randomRelic, runScore, FLOORS,
} from "./logic.js";
import { W, H, PAL, rr, text, wrap, backdrop, panel, button, icon, drawHero, drawEnemy } from "./art.js";
import { sfx, setMuted, isMuted, startAmbient, stopAmbient } from "./audio.js";
import { applyShotScene } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");

const G = {
  screen: "menu", run: null, combat: null, t: 0, shotMode: null,
  difficultyIndex: 0, seed: (Date.now() % 900000) + 100000,
  selected: -1, hoverCard: -1, mouse: { x: -99, y: -99 }, buttons: [],
  floaters: [], msg: "", msgUntil: 0, reward: null, shop: null, event: null,
  eventNotes: null, treasureRelic: null, deckPick: null, showDeck: false,
  showHelp: false, heroFlash: 0, shake: 0, pendingPotion: -1,
  best: Number(localStorage.getItem("ember-atlas-best") || 0),
  nodeType: null,
};

function say(msg) { G.msg = msg; G.msgUntil = G.t + 3.2; statusEl.textContent = msg; }

function snapshotHp() {
  if (!G.combat) return null;
  return { hp: G.run.hp, enemies: G.combat.enemies.map((e) => e.hp) };
}
function spawnFloaters(before) {
  if (!before || !G.combat) return;
  G.combat.enemies.forEach((e, i) => {
    const diff = before.enemies[i] - e.hp;
    if (diff > 0 && e._x) G.floaters.push({ x: e._x, y: e._y - 190 * e.def.scale, txt: "-" + diff, color: "#ffd166", born: G.t });
  });
  const hurt = before.hp - G.run.hp;
  if (hurt > 0) { G.floaters.push({ x: 250, y: 250, txt: "-" + hurt, color: "#ff8a75", born: G.t }); G.heroFlash = 1; G.shake = 7; sfx.hurt(); }
  if (hurt < 0) G.floaters.push({ x: 250, y: 250, txt: "+" + (-hurt), color: "#9fe8b0", born: G.t });
}

// ---------- Run flow ----------
function startRun(seed = G.seed) {
  G.run = newRun(seed, G.difficultyIndex);
  G.screen = "map"; G.combat = null; G.selected = -1;
  say("Floor 1: choose your first room.");
  startAmbient();
}

function enterNode(index) {
  const run = G.run;
  const floor = run.floor + 1;
  const node = run.map[floor][index];
  run.floor = floor; run.nodeIndex = index; node.done = true;
  G.nodeType = node.type; G.selected = -1; G.pendingPotion = -1;
  if (node.type === "battle" || node.type === "elite" || node.type === "boss") {
    G.combat = startCombat(run, node.type);
    G.screen = "combat";
    say(node.type === "boss" ? "The Atlas Eater rises. Finish the map." :
      node.type === "elite" ? "An elite guards this room. A relic awaits." : "Enemies block the way.");
  } else if (node.type === "shop") {
    G.shop = shopStock(run); G.screen = "shop"; say("The Lantern Market. Spend wisely.");
  } else if (node.type === "rest") {
    G.screen = "rest"; say("A quiet ledge above the tide.");
  } else if (node.type === "event") {
    G.event = run.rng.pick(EVENTS); G.eventNotes = null; G.screen = "event";
  } else if (node.type === "treasure") {
    G.treasureRelic = randomRelic(run); G.screen = "treasure";
  }
  sfx.select();
}

function afterCombat() {
  const run = G.run, c = G.combat;
  if (!c.victory) { finishRun(false); return; }
  run.fightsWon += 1;
  if (G.nodeType === "elite") run.elitesWon += 1;
  if (run.relics.includes("tideCharm")) run.hp = Math.min(run.maxHp, run.hp + 3);
  if (G.nodeType === "boss") { finishRun(true); return; }
  G.reward = fightRewards(run, G.nodeType);
  run.gold += G.reward.gold; run.goldEarned += G.reward.gold;
  if (G.reward.relic) gainRelic(run, G.reward.relic);
  if (G.reward.potion) run.potions.push(G.reward.potion);
  G.screen = "reward"; sfx.victory(); if (G.reward.gold) setTimeout(() => sfx.coin(), 250);
}

function finishRun(won) {
  G.run.won = won; G.run.over = true; G.screen = won ? "victory" : "defeat";
  const score = runScore(G.run);
  if (score > G.best) { G.best = score; localStorage.setItem("ember-atlas-best", String(score)); }
  stopAmbient(); if (won) sfx.victory(); else sfx.defeat();
}

function toMap() { G.screen = "map"; G.combat = null; G.selected = -1; say(`Floor ${G.run.floor + 2}: choose the next room.`); }

// ---------- Combat actions ----------
function tryPlayCard(handIndex, target) {
  const c = G.combat, inst = c.hand[handIndex];
  if (!inst) return;
  if (!canPlay(c, inst)) { sfx.error(); say(cardDef(inst).rarity === "curse" ? "Waterlogged pages cannot be played." : "Not enough energy."); return; }
  if (needsTarget(inst) && !target) { G.selected = handIndex; sfx.select(); say("Choose a target."); return; }
  const before = snapshotHp();
  const def = cardDef(inst);
  if (playCard(c, handIndex, target)) {
    G.selected = -1; sfx.card();
    if (def.fx.dmg !== undefined) setTimeout(() => sfx.hit(), 90);
    if (def.fx.block) setTimeout(() => sfx.block(), 90);
    spawnFloaters(before);
    if (c.over) setTimeout(afterCombat, 650);
  }
}

function tryEndTurn() {
  const c = G.combat;
  if (!c || c.over) return;
  const before = snapshotHp();
  endTurn(c); G.selected = -1; G.pendingPotion = -1; sfx.turn();
  spawnFloaters(before);
  if (c.over) setTimeout(afterCombat, 650);
  else say(`Turn ${c.turn}. The enemies show their intent.`);
}

function tryPotion(i, target) {
  const c = G.combat, id = G.run.potions[i];
  if (!id || !c) return;
  if (POTIONS[id].target && !target) { G.pendingPotion = i; G.selected = -1; say("Choose a target for " + POTIONS[id].name + "."); return; }
  const before = snapshotHp();
  if (usePotion(c, i, target)) {
    G.pendingPotion = -1; sfx.potion(); spawnFloaters(before);
    if (c.over) setTimeout(afterCombat, 650);
  }
}

// ---------- Shared drawing ----------
function addButton(x, y, w, h, fn) { G.buttons.push({ x, y, w, h, fn }); }
function hovered(x, y, w, h) { return G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h; }

function drawTopBar() {
  const run = G.run;
  ctx.fillStyle = "rgba(10,22,36,0.88)"; ctx.fillRect(0, 0, W, 54);
  ctx.strokeStyle = "rgba(232,161,58,0.5)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(W, 54); ctx.stroke();
  icon(ctx, "heart", 34, 27, 26, "#ff8a75");
  text(ctx, `${run.hp} / ${run.maxHp}`, 56, 28, 21, "#fff7e8", "left", 700);
  icon(ctx, "coin", 168, 27, 24, PAL.gold);
  text(ctx, String(run.gold), 188, 28, 21, PAL.gold, "left", 700);
  icon(ctx, "map", 262, 27, 24, PAL.foam);
  text(ctx, `Floor ${Math.max(1, run.floor + 1)} / ${FLOORS}`, 284, 28, 19, PAL.foam, "left", 600);
  text(ctx, run.difficulty.name, 420, 28, 17, PAL.parchmentDim, "left", 600);
  // Relics
  run.relics.forEach((id, i) => {
    const x = 540 + i * 40;
    ctx.fillStyle = "rgba(242,227,194,0.12)";
    ctx.beginPath(); ctx.arc(x, 27, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(244,201,93,0.7)"; ctx.lineWidth = 1.6; ctx.stroke();
    icon(ctx, RELICS[id].art, x, 27, 24, PAL.gold);
    if (hovered(x - 18, 9, 36, 36)) tooltip(x, 62, RELICS[id].name, RELICS[id].text);
  });
  // Potions (clickable in combat)
  for (let i = 0; i < 3; i++) {
    const x = 1028 + i * 44, id = run.potions[i];
    ctx.fillStyle = G.pendingPotion === i ? "rgba(231,111,81,0.5)" : "rgba(242,227,194,0.1)";
    ctx.beginPath(); ctx.arc(x, 27, 18, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(191,227,216,0.6)"; ctx.lineWidth = 1.6; ctx.stroke();
    if (id) {
      icon(ctx, POTIONS[id].art, x, 27, 24, "#9fe8b0");
      if (hovered(x - 18, 9, 36, 36)) tooltip(x, 62, POTIONS[id].name, POTIONS[id].text + (G.screen === "combat" ? " Click to use." : ""));
      if (G.screen === "combat") addButton(x - 18, 9, 36, 36, () => tryPotion(i, null));
    }
  }
  // Deck + mute buttons
  const deckLabel = `Deck ${run.deck.length}`;
  rr(ctx, 1168, 10, 100, 34, 9); ctx.fillStyle = "rgba(31,122,114,0.85)"; ctx.fill();
  ctx.strokeStyle = "rgba(242,227,194,0.6)"; ctx.stroke();
  text(ctx, deckLabel, 1218, 28, 16, "#fff7e8", "center", 700);
  addButton(1168, 10, 100, 34, () => { G.showDeck = !G.showDeck; G.deckPick = null; sfx.select(); });
}

function tooltip(cx, y, title, body) {
  const w = 300, x = Math.max(8, Math.min(W - w - 8, cx - w / 2));
  panel(ctx, x, y, w, 86, "rgba(10,22,36,0.95)");
  text(ctx, title, x + w / 2, y + 22, 18, PAL.gold, "center", 700);
  wrap(ctx, body, x + w / 2, y + 48, w - 28, 15, PAL.parchment, 19);
}

const RARITY_COLOR = { starter: "#9db4c0", common: "#d9c49a", uncommon: "#7fe0c3", rare: PAL.gold, curse: "#8a8a96" };

function drawCard(inst, x, y, w, h, opts = {}) {
  const def = cardDef(inst);
  const { hover = false, selected = false, disabled = false, price = null, angle = 0 } = opts;
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(angle);
  if (selected) { ctx.shadowColor = PAL.gold; ctx.shadowBlur = 26; }
  else if (hover) { ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6; }
  const bodyColor = def.rarity === "curse" ? PAL.curse :
    def.type === "attack" ? PAL.cardAttack : def.type === "skill" ? PAL.cardSkill : PAL.cardPower;
  rr(ctx, -w / 2, -h / 2, w, h, 14);
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, bodyColor); grad.addColorStop(1, "#12283d");
  ctx.fillStyle = grad; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = selected ? PAL.gold : RARITY_COLOR[def.rarity];
  ctx.lineWidth = selected ? 4 : 2.6; ctx.stroke();
  rr(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 10);
  ctx.strokeStyle = "rgba(242,227,194,0.28)"; ctx.lineWidth = 1.2; ctx.stroke();
  // Cost orb
  ctx.fillStyle = disabled ? "#5a646e" : PAL.amber;
  ctx.beginPath(); ctx.arc(-w / 2 + 22, -h / 2 + 22, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#fff3d6"; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, def.cost > 9 ? "X" : String(def.cost), -w / 2 + 22, -h / 2 + 23, 21, "#3a2410", "center", 800, "Arial, sans-serif");
  // Name
  let nameSize = w > 170 ? 19 : 16;
  ctx.font = `700 ${nameSize}px Georgia, 'Times New Roman', serif`;
  while (ctx.measureText(def.name).width > w - 58 && nameSize > 11) {
    nameSize -= 1; ctx.font = `700 ${nameSize}px Georgia, 'Times New Roman', serif`;
  }
  text(ctx, def.name, 14, -h / 2 + 23, nameSize, "#fff7e8", "center", 700);
  // Art window
  const aw = w - 28, ah = h * 0.34, ax = -aw / 2, ay = -h / 2 + 46;
  const artGrad = ctx.createLinearGradient(0, ay, 0, ay + ah);
  artGrad.addColorStop(0, "#1d4a63"); artGrad.addColorStop(1, "#0f3247");
  rr(ctx, ax, ay, aw, ah, 9); ctx.fillStyle = artGrad; ctx.fill();
  ctx.strokeStyle = "rgba(242,227,194,0.4)"; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.save(); rr(ctx, ax, ay, aw, ah, 9); ctx.clip();
  ctx.strokeStyle = "rgba(191,227,216,0.22)"; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    for (let px = ax; px <= ax + aw; px += 10) {
      const py = ay + ah - 12 - i * 13 + Math.sin(px * 0.05 + i * 2) * 4;
      if (px === ax) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(242,227,194,0.9)";
  ctx.beginPath(); ctx.arc(ax + aw - 24, ay + 20, 11, 0, Math.PI * 2); ctx.fill();
  icon(ctx, def.art, 0, ay + ah / 2 - 4, Math.min(64, ah * 0.82), PAL.gold);
  ctx.restore();
  // Type line
  text(ctx, `${def.type === "attack" ? "Attack" : def.type === "skill" ? "Skill" : "Power"} - ${def.rarity}`,
    0, ay + ah + 17, 14, RARITY_COLOR[def.rarity], "center", 600);
  // Rules text on parchment
  const ty = ay + ah + 30, th = h / 2 - ty - 10;
  rr(ctx, -w / 2 + 12, ty, w - 24, th, 8);
  ctx.fillStyle = "rgba(242,227,194,0.94)"; ctx.fill();
  wrap(ctx, def.text, 0, ty + th / 2 - 9, w - 40, w > 170 ? 16.5 : 14.5, "#2b2118", 20);
  if (disabled) { rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.fillStyle = "rgba(10,16,24,0.45)"; ctx.fill(); }
  if (price !== null) {
    ctx.fillStyle = "rgba(10,22,36,0.92)";
    rr(ctx, -44, h / 2 - 4, 88, 34, 10); ctx.fill();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 2; ctx.stroke();
    icon(ctx, "coin", -24, h / 2 + 13, 20, PAL.gold);
    text(ctx, String(price), 10, h / 2 + 14, 19, PAL.gold, "center", 800, "Arial, sans-serif");
  }
  ctx.restore();
}

function statusPips(x, y, list) {
  let cx = x;
  for (const [label, val, color] of list) {
    if (!val) continue;
    const wdt = 30 + String(val).length * 11 + label.length * 8.5;
    rr(ctx, cx, y, wdt, 26, 8);
    ctx.fillStyle = "rgba(10,22,36,0.85)"; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, `${label} ${val}`, cx + wdt / 2, y + 14, 15, color, "center", 700, "Arial, sans-serif");
    cx += wdt + 7;
  }
  return cx;
}

function hpBar(x, y, w, hp, maxHp, block) {
  rr(ctx, x, y, w, 22, 8); ctx.fillStyle = "rgba(10,22,36,0.85)"; ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    rr(ctx, x + 2, y + 2, (w - 4) * frac, 18, 6);
    ctx.fillStyle = frac > 0.45 ? "#4caf7d" : frac > 0.22 ? PAL.amber : PAL.blood; ctx.fill();
  }
  ctx.strokeStyle = "rgba(242,227,194,0.65)"; ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, 22, 8); ctx.stroke();
  text(ctx, `${hp} / ${maxHp}`, x + w / 2, y + 12, 15, "#fff7e8", "center", 800, "Arial, sans-serif");
  if (block > 0) {
    ctx.fillStyle = "#3a7ca5"; ctx.beginPath(); ctx.arc(x - 4, y + 11, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#bfe3d8"; ctx.lineWidth = 2; ctx.stroke();
    icon(ctx, "shield", x - 4, y + 11, 19, "#eaf4f2");
    text(ctx, String(block), x + 16, y + 12, 16, "#bfe3d8", "left", 800, "Arial, sans-serif");
  }
}

// ---------- Screens ----------
function drawMenu() {
  backdrop(ctx, G.t);
  drawEnemy(ctx, "eater", 1052, 560, 1.05, G.t, 0);
  drawHero(ctx, 208, 566, 1.12, G.t, 0);
  text(ctx, "THE EMBER ATLAS", W / 2, 104, 76, PAL.parchment, "center", 800);
  text(ctx, "A roguelike deckbuilder of the drowned spire", W / 2, 152, 24, PAL.foam, "center", 500);
  panel(ctx, 372, 186, 536, 128);
  wrap(ctx, "You are Sella the mapmaker. Nine floors of shifting rooms stand between you and the Atlas Eater. Your deck is your atlas: draft cards, gather relics, read every enemy intent, and finish the map.",
    W / 2, 216, 492, 18, PAL.parchment, 24);
  DIFFICULTIES.forEach((d, i) => {
    const x = 322 + i * 222, y = 348, w = 202, h = 104;
    const sel = G.difficultyIndex === i;
    panel(ctx, x, y, w, h, sel ? "rgba(95,52,30,0.92)" : "rgba(13,27,42,0.82)",
      sel ? PAL.gold : "rgba(232,161,58,0.45)");
    text(ctx, d.name, x + w / 2, y + 28, 26, sel ? PAL.gold : PAL.parchment, "center", 800);
    wrap(ctx, d.desc, x + w / 2, y + 58, w - 24, 14.5, PAL.foam, 18);
    addButton(x, y, w, h, () => { G.difficultyIndex = i; sfx.select(); });
  });
  const bx = W / 2 - 150, by = 486;
  button(ctx, bx, by, 300, 64, "Begin the climb", { hover: hovered(bx, by, 300, 64), size: 25 });
  addButton(bx, by, 300, 64, () => startRun());
  text(ctx, "Click cards, then click a target. Keys 1-9 select, E ends turn, M mutes.", W / 2, 592, 17, PAL.parchmentDim, "center", 500);
  text(ctx, `Seed ${G.seed}${G.best ? `   -   Best score ${G.best}` : ""}`, W / 2, 624, 16, PAL.parchmentDim, "center", 500);
  const hx = W / 2 - 90, hy = 652;
  button(ctx, hx, hy, 180, 44, "How to play", { fill: PAL.sea, hover: hovered(hx, hy, 180, 44), size: 18 });
  addButton(hx, hy, 180, 44, () => { G.showHelp = true; sfx.select(); });
}

const NODE_META = {
  battle: { icon: "sword", label: "Battle", color: "#e76f51" },
  elite: { icon: "skull", label: "Elite", color: "#ff8a75" },
  shop: { icon: "shop", label: "Shop", color: PAL.gold },
  rest: { icon: "bed", label: "Rest", color: "#9fe8b0" },
  event: { icon: "question", label: "Event", color: "#c9a7eb" },
  treasure: { icon: "gem", label: "Treasure", color: "#7fe0c3" },
  boss: { icon: "skull", label: "THE ATLAS EATER", color: "#ff6b6b" },
};
function nodePos(node) {
  return { x: 330 + node.col * 205, y: 702 - node.floor * 60 };
}

function drawMap() {
  const run = G.run;
  backdrop(ctx, G.t);
  drawTopBar();
  text(ctx, "The drowned spire", 640, 88, 34, PAL.parchment, "center", 800);
  text(ctx, run.floor < 0 ? "Choose a first room. The boss waits on floor 9." :
    "Choose the next room. Gold rings are reachable.", 640, 120, 18, PAL.foam, "center", 500);
  const reachable = reachableNodes(run);
  const nextFloor = run.floor + 1;
  // Edges
  for (let f = 0; f < FLOORS - 1; f++) {
    run.map[f].forEach((node) => {
      const a = nodePos(node);
      node.next.forEach((ni) => {
        const b = nodePos(run.map[f + 1][ni]);
        const live = f === run.floor && reachable.includes(ni);
        ctx.strokeStyle = live ? "rgba(244,201,93,0.95)" : "rgba(191,227,216,0.3)";
        ctx.lineWidth = live ? 3.4 : 2;
        ctx.setLineDash(live ? [] : [6, 7]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 12, b.x, b.y);
        ctx.stroke(); ctx.setLineDash([]);
      });
    });
  }
  for (let f = 0; f < FLOORS; f++) {
    run.map[f].forEach((node, i) => {
      const p = nodePos(node), meta = NODE_META[node.type];
      const isReachable = f === nextFloor && reachable.includes(i);
      const isCurrent = f === run.floor && i === run.nodeIndex;
      const r = node.type === "boss" ? 32 : 21;
      if (isReachable) {
        ctx.strokeStyle = `rgba(244,201,93,${0.65 + 0.35 * Math.sin(G.t * 5)})`;
        ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, r + 9 + Math.sin(G.t * 5) * 2.5, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = node.done && !isCurrent ? "rgba(40,58,72,0.9)" : "rgba(13,27,42,0.94)";
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isCurrent ? "#9fe8b0" : meta.color; ctx.lineWidth = isCurrent ? 4 : 2.6; ctx.stroke();
      icon(ctx, meta.icon, p.x, p.y, node.type === "boss" ? 42 : 27, node.done && !isCurrent ? "#7d8b96" : meta.color);
      text(ctx, meta.label, p.x, node.type === "boss" ? p.y - r - 15 : p.y + r + 11, node.type === "boss" ? 17 : 13,
        isReachable ? PAL.gold : PAL.parchmentDim, "center", 700);
      if (isReachable) addButton(p.x - r - 6, p.y - r - 6, (r + 6) * 2, (r + 6) * 2, () => enterNode(i));
    });
    text(ctx, `F${f + 1}`, 252, 702 - f * 60, 15, PAL.parchmentDim, "center", 600, "Arial, sans-serif");
  }
  // Legend / run summary panel
  panel(ctx, 24, 150, 196, 330);
  text(ctx, "Your atlas", 122, 178, 20, PAL.gold, "center", 800);
  const lines = [
    `Deck: ${run.deck.length} cards`,
    `Relics: ${run.relics.length}`,
    `Potions: ${run.potions.length} / 3`,
    `Fights won: ${run.fightsWon}`,
    `Elites won: ${run.elitesWon}`,
    `Seed: ${run.seed}`,
  ];
  lines.forEach((l, i) => text(ctx, l, 44, 214 + i * 30, 16.5, PAL.parchment, "left", 500));
  text(ctx, "Elites drop relics.", 44, 408, 15, PAL.foam, "left", 500);
  text(ctx, "Rest heals or upgrades.", 44, 432, 15, PAL.foam, "left", 500);
  text(ctx, "Shops sell and remove.", 44, 456, 15, PAL.foam, "left", 500);
  drawHero(ctx, 112, 742, 0.62, G.t, 0);
}

function drawCombat() {
  const run = G.run, c = G.combat;
  backdrop(ctx, G.t, G.nodeType === "boss" ? "boss" : "sea");
  ctx.save();
  if (G.shake > 0.2) ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  drawTopBar();
  if (G.msg && G.t < G.msgUntil) {
    panel(ctx, 300, 64, 480, 40, "rgba(10,22,36,0.78)");
    text(ctx, G.msg, 540, 85, 17.5, PAL.parchment, "center", 600);
  }
  // Hero
  drawHero(ctx, 248, 478, 1.08, G.t, G.heroFlash);
  text(ctx, "Sella, mapmaker", 248, 502, 18, PAL.parchment, "center", 700);
  hpBar(158, 518, 180, run.hp, run.maxHp, c.block);
  statusPips(128, 550, [
    ["Str", c.strength, PAL.gold], ["Weak", c.weak, "#c9a7eb"], ["Vuln", c.vuln, "#ff8a75"],
    ["Poison", c.poison, "#9fe8b0"], ["Thorns", c.thorns, "#7fe0c3"], ["Regen", c.regen, "#9fe8b0"],
  ]);
  // Enemies
  const alive = livingEnemies(c);
  const spread = alive.length === 1 ? [880] : alive.length === 2 ? [740, 1010] : [660, 880, 1100];
  let slot = 0;
  c.enemies.forEach((e) => {
    if (e.dead) return;
    const x = spread[slot++], y = 478;
    e._x = x; e._y = y;
    const targetable = (G.selected >= 0 && needsTarget(c.hand[G.selected])) || G.pendingPotion >= 0;
    if (targetable) {
      ctx.strokeStyle = `rgba(255,107,107,${0.7 + 0.3 * Math.sin(G.t * 6)})`; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.ellipse(x, y - 84 * e.def.scale, 86 * e.def.scale, 104 * e.def.scale, 0, 0, Math.PI * 2); ctx.stroke();
    }
    drawEnemy(ctx, e.def.art, x, y, e.def.scale, G.t, e.flash);
    e.flash = Math.max(0, e.flash - 0.045);
    // Intent bubble
    const intent = intentText(run, e);
    const iw = Math.max(118, intent.length * 9.4 + 52);
    const iy = Math.max(62, y - 252 * e.def.scale - 40);
    panel(ctx, x - iw / 2, iy, iw, 46, "rgba(43,18,32,0.92)", "rgba(255,138,117,0.8)");
    const m = e.intent;
    icon(ctx, m.kind === "attack" ? "sword" : m.kind === "defend" ? "shield" : m.kind === "buff" ? "ember" :
      m.kind === "heal" ? "heart" : "skull", x - iw / 2 + 24, iy + 23, 26, "#ff8a75");
    text(ctx, intent, x + 14, iy + 20, 17.5, "#ffe3d6", "center", 800, "Arial, sans-serif");
    text(ctx, m.label, x + 14, iy + 37, 12.5, "#e8b08a", "center", 500);
    text(ctx, e.def.name + (e.def.elite ? "  (Elite)" : e.def.boss ? "  (Boss)" : ""), x, 502, 18, "#ffe3d6", "center", 700);
    hpBar(x - 90, 518, 180, e.hp, e.maxHp, e.block);
    statusPips(x - 90, 550, [
      ["Str", e.strength, PAL.gold], ["Weak", e.weak, "#c9a7eb"], ["Vuln", e.vuln, "#ff8a75"],
      ["Poison", e.poison, "#9fe8b0"],
    ]);
    addButton(x - 92, iy - 6, 184, 478 - iy + 62, () => {
      if (G.pendingPotion >= 0) tryPotion(G.pendingPotion, e);
      else if (G.selected >= 0) tryPlayCard(G.selected, e);
    });
  });
  // Energy orb
  const ex = 104, ey = 688;
  const glow = ctx.createRadialGradient(ex, ey, 8, ex, ey, 72);
  glow.addColorStop(0, "rgba(244,201,93,0.65)"); glow.addColorStop(1, "rgba(244,201,93,0)");
  ctx.fillStyle = glow; ctx.fillRect(ex - 72, ey - 72, 144, 144);
  ctx.fillStyle = "#8c5a1e"; ctx.beginPath(); ctx.arc(ex, ey, 47, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PAL.amber; ctx.beginPath(); ctx.arc(ex, ey, 41, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#fff3d6"; ctx.lineWidth = 3; ctx.stroke();
  icon(ctx, "ember", ex, ey - 15, 30, "#5a3410");
  text(ctx, `${c.energy}/${c.maxEnergy + c.extraEnergy}`, ex, ey + 19, 25, "#3a2410", "center", 800, "Arial, sans-serif");
  text(ctx, "ENERGY", ex, ey + 58, 14, PAL.gold, "center", 800, "Arial, sans-serif");
  // Piles
  pileIcon(196, 712, c.drawPile.length, "Draw");
  pileIcon(1136, 712, c.discard.length, "Discard");
  if (c.exhaust.length) text(ctx, `Exhausted ${c.exhaust.length}`, 1136, 652, 14.5, PAL.parchmentDim, "center", 500);
  // End turn
  const bx = 1052, by = 596;
  button(ctx, bx, by, 168, 54, "End turn  (E)", { hover: hovered(bx, by, 168, 54), size: 19 });
  addButton(bx, by, 168, 54, tryEndTurn);
  // Hand fan
  const n = c.hand.length, cw = 158, ch = 214;
  const spacing = n <= 5 ? 140 : Math.max(92, 760 / n);
  const startX = 640 - ((n - 1) * spacing) / 2;
  G.hoverCard = -1;
  c.hand.forEach((inst, i) => {
    const cx = startX + i * spacing;
    const lift = i === G.selected ? 64 : 0;
    const angle = (i - (n - 1) / 2) * 0.045;
    const isHover = hovered(cx - cw / 2, 800 - ch + 8 - lift, cw, ch);
    if (isHover) G.hoverCard = i;
    drawCard(inst, cx - cw / 2, 800 - ch + 8 - (isHover && i !== G.selected ? 30 : lift), cw, ch,
      { hover: isHover, selected: i === G.selected, disabled: !canPlay(c, inst), angle: isHover || i === G.selected ? 0 : angle });
    text(ctx, String(i + 1), cx, 786, 14, "rgba(242,227,194,0.75)", "center", 700, "Arial, sans-serif");
    addButton(cx - spacing / 2, 800 - ch, spacing, ch, () => {
      if (G.selected === i) { G.selected = -1; return; }
      const def = cardDef(inst);
      if (needsTarget(inst) && livingEnemies(c).length > 1) {
        if (!canPlay(c, inst)) { tryPlayCard(i, null); return; }
        G.selected = i; G.pendingPotion = -1; sfx.select(); say(`Choose a target for ${def.name}.`);
      } else {
        tryPlayCard(i, livingEnemies(c)[0] || null);
      }
    });
  });
  ctx.restore();
}

function pileIcon(x, y, count, label) {
  rr(ctx, x - 30, y - 40, 60, 80, 9);
  ctx.fillStyle = "rgba(23,82,99,0.92)"; ctx.fill();
  ctx.strokeStyle = "rgba(191,227,216,0.7)"; ctx.lineWidth = 2; ctx.stroke();
  icon(ctx, "map", x, y - 8, 34, PAL.foam);
  text(ctx, String(count), x, y + 22, 19, "#fff7e8", "center", 800, "Arial, sans-serif");
  text(ctx, label, x, y + 54, 14, PAL.parchmentDim, "center", 600);
}

function drawReward() {
  const run = G.run, r = G.reward;
  backdrop(ctx, G.t); drawTopBar();
  panel(ctx, 240, 96, 800, 620);
  text(ctx, "Victory", 640, 146, 44, PAL.gold, "center", 800);
  const bits = [`+${r.gold} gold`];
  if (r.relic) bits.push(`Relic: ${RELICS[r.relic].name}`);
  if (r.potion) bits.push(`Potion: ${POTIONS[r.potion].name}`);
  text(ctx, bits.join("    -    "), 640, 190, 20, PAL.parchment, "center", 600);
  if (r.relic) { icon(ctx, RELICS[r.relic].art, 640, 232, 44, PAL.gold); wrap(ctx, RELICS[r.relic].text, 640, 268, 560, 16, PAL.foam, 20); }
  text(ctx, "Choose a card for your atlas, or skip:", 640, 318, 20, PAL.foam, "center", 600);
  r.cards.forEach((inst, i) => {
    const x = 330 + i * 216, y = 348, w = 196, h = 272;
    drawCard(inst, x, y, w, h, { hover: hovered(x, y, w, h) });
    addButton(x, y, w, h, () => { run.deck.push(inst); sfx.card(); say(`Added ${cardDef(inst).name} to your deck.`); toMap(); });
  });
  const bx = 560, by = 644;
  button(ctx, bx, by, 160, 48, "Skip card", { fill: PAL.sea, hover: hovered(bx, by, 160, 48), size: 18 });
  addButton(bx, by, 160, 48, () => { sfx.select(); toMap(); });
}

function drawShop() {
  const run = G.run, s = G.shop;
  backdrop(ctx, G.t); drawTopBar();
  text(ctx, "The Lantern Market", 640, 96, 38, PAL.gold, "center", 800);
  text(ctx, `You carry ${run.gold} gold. Click to buy.`, 640, 130, 18, PAL.foam, "center", 500);
  s.cards.forEach((item, i) => {
    if (!item) return;
    const x = 96 + i * 216, y = 168, w = 196, h = 272;
    drawCard(item.inst, x, y, w, h, { hover: hovered(x, y, w, h), disabled: run.gold < item.price, price: item.price });
    addButton(x, y, w, h + 30, () => {
      if (run.gold < item.price) { sfx.error(); say("Not enough gold."); return; }
      run.gold -= item.price; run.deck.push(item.inst); s.cards[i] = null; sfx.coin();
      say(`Bought ${cardDef(item.inst).name}.`);
    });
  });
  // Relic, potion, removal row
  const rowY = 516;
  if (s.relic) {
    panel(ctx, 96, rowY, 380, 128);
    icon(ctx, RELICS[s.relic.id].art, 150, rowY + 52, 56, PAL.gold);
    text(ctx, RELICS[s.relic.id].name, 196, rowY + 34, 21, PAL.parchment, "left", 800);
    wrap(ctx, RELICS[s.relic.id].text, 338, rowY + 66, 252, 15.5, PAL.foam, 19);
    text(ctx, `${s.relic.price} gold`, 196, rowY + 104, 17, PAL.gold, "left", 800, "Arial, sans-serif");
    addButton(96, rowY, 380, 128, () => {
      if (run.gold < s.relic.price) { sfx.error(); say("Not enough gold."); return; }
      run.gold -= s.relic.price; gainRelic(run, s.relic.id); s.relic = null; sfx.relic();
    });
  }
  if (s.potion) {
    panel(ctx, 508, rowY, 330, 128);
    icon(ctx, POTIONS[s.potion.id].art, 560, rowY + 52, 52, "#9fe8b0");
    text(ctx, POTIONS[s.potion.id].name, 600, rowY + 34, 20, PAL.parchment, "left", 800);
    wrap(ctx, POTIONS[s.potion.id].text, 720, rowY + 66, 212, 15.5, PAL.foam, 19);
    text(ctx, `${s.potion.price} gold`, 600, rowY + 104, 17, PAL.gold, "left", 800, "Arial, sans-serif");
    addButton(508, rowY, 330, 128, () => {
      if (run.potions.length >= 3) { sfx.error(); say("Potion belt is full (3)."); return; }
      if (run.gold < s.potion.price) { sfx.error(); say("Not enough gold."); return; }
      run.gold -= s.potion.price; run.potions.push(s.potion.id); s.potion = null; sfx.potion();
    });
  }
  panel(ctx, 870, rowY, 314, 128);
  icon(ctx, "ink", 922, rowY + 52, 52, "#ff8a75");
  text(ctx, "Scrub a page", 962, rowY + 34, 20, PAL.parchment, "left", 800);
  wrap(ctx, "Remove one card from your deck for good.", 1066, rowY + 66, 204, 15.5, PAL.foam, 19);
  text(ctx, `${s.removePrice} gold`, 962, rowY + 104, 17, PAL.gold, "left", 800, "Arial, sans-serif");
  addButton(870, rowY, 314, 128, () => {
    if (run.gold < s.removePrice) { sfx.error(); say("Not enough gold."); return; }
    G.deckPick = { mode: "remove", price: s.removePrice }; G.showDeck = true; sfx.select();
  });
  const bx = 560, by = 688;
  button(ctx, bx, by, 160, 52, "Leave shop", { hover: hovered(bx, by, 160, 52), size: 19 });
  addButton(bx, by, 160, 52, () => { sfx.select(); toMap(); });
}

function drawRest() {
  const run = G.run;
  backdrop(ctx, G.t); drawTopBar();
  drawHero(ctx, 640, 470, 1.0, G.t, 0);
  text(ctx, "A quiet ledge", 640, 110, 40, PAL.parchment, "center", 800);
  const heal = Math.floor(run.maxHp * 0.3);
  const opts = [
    { x: 300, icon: "bed", title: "Rest", body: `Heal ${heal} HP (30% of max). Now ${run.hp} / ${run.maxHp}.`,
      fn: () => { run.hp = Math.min(run.maxHp, run.hp + heal); sfx.potion(); say(`Rested. Healed ${heal} HP.`); toMap(); } },
    { x: 700, icon: "ember", title: "Sharpen a page", body: "Upgrade one card in your deck, permanently.",
      fn: () => { G.deckPick = { mode: "upgrade", after: toMap }; G.showDeck = true; sfx.select(); } },
  ];
  for (const o of opts) {
    panel(ctx, o.x, 520, 280, 170, hovered(o.x, 520, 280, 170) ? "rgba(95,52,30,0.92)" : "rgba(13,27,42,0.86)");
    icon(ctx, o.icon, o.x + 140, 566, 52, PAL.gold);
    text(ctx, o.title, o.x + 140, 612, 24, PAL.parchment, "center", 800);
    wrap(ctx, o.body, o.x + 140, 646, 240, 16, PAL.foam, 20);
    addButton(o.x, 520, 280, 170, o.fn);
  }
}

function drawEvent() {
  const run = G.run, ev = G.event;
  backdrop(ctx, G.t); drawTopBar();
  panel(ctx, 300, 110, 680, 580);
  icon(ctx, ev.art, 640, 196, 84, PAL.gold);
  text(ctx, ev.title, 640, 262, 34, PAL.parchment, "center", 800);
  wrap(ctx, ev.body, 640, 304, 580, 19, PAL.foam, 25);
  if (G.eventNotes) {
    text(ctx, G.eventNotes.length ? G.eventNotes.join("  -  ") : "You move on, unchanged.", 640, 420, 21, PAL.gold, "center", 700);
    const bx = 550, by = 500;
    button(ctx, bx, by, 180, 54, "Continue", { hover: hovered(bx, by, 180, 54), size: 20 });
    addButton(bx, by, 180, 54, () => { sfx.select(); toMap(); });
    return;
  }
  ev.choices.forEach((choice, i) => {
    const y = 392 + i * 88, x = 380, w = 520, h = 72;
    const afford = !choice.needGold || run.gold >= choice.needGold;
    panel(ctx, x, y, w, h, hovered(x, y, w, h) && afford ? "rgba(95,52,30,0.92)" : "rgba(18,40,61,0.9)",
      afford ? "rgba(232,161,58,0.6)" : "rgba(120,130,140,0.5)");
    text(ctx, choice.label, x + 28, y + 24, 21, afford ? PAL.parchment : "#8a96a0", "left", 800);
    text(ctx, choice.detail, x + 28, y + 50, 16, afford ? PAL.foam : "#8a96a0", "left", 500);
    addButton(x, y, w, h, () => {
      const notes = applyEventChoice(run, choice);
      if (notes === null) { sfx.error(); say("Not enough gold."); return; }
      G.eventNotes = notes; sfx.relic();
    });
  });
}

function drawTreasure() {
  const run = G.run;
  backdrop(ctx, G.t); drawTopBar();
  text(ctx, "A charted cache", 640, 140, 40, PAL.parchment, "center", 800);
  // Chest
  ctx.fillStyle = "#5a3a22"; rr(ctx, 520, 330, 240, 130, 14); ctx.fill();
  ctx.fillStyle = "#6e4a2c"; rr(ctx, 510, 282, 260, 66, 16); ctx.fill();
  ctx.strokeStyle = PAL.gold; ctx.lineWidth = 4;
  rr(ctx, 510, 282, 260, 178, 16); ctx.stroke();
  ctx.fillStyle = PAL.gold; rr(ctx, 622, 330, 36, 48, 8); ctx.fill();
  ctx.fillStyle = "#3a2410"; ctx.beginPath(); ctx.arc(640, 348, 7, 0, Math.PI * 2); ctx.fill();
  const glow = ctx.createRadialGradient(640, 300, 10, 640, 300, 190);
  glow.addColorStop(0, "rgba(244,201,93,0.5)"); glow.addColorStop(1, "rgba(244,201,93,0)");
  ctx.fillStyle = glow; ctx.fillRect(450, 110, 380, 380);
  if (G.treasureRelic) {
    icon(ctx, RELICS[G.treasureRelic].art, 640, 238, 66, PAL.gold);
    text(ctx, RELICS[G.treasureRelic].name, 640, 512, 28, PAL.gold, "center", 800);
    wrap(ctx, RELICS[G.treasureRelic].text, 640, 548, 560, 18, PAL.foam, 23);
  } else {
    text(ctx, "Only gold dust remains: +60 gold.", 640, 512, 24, PAL.gold, "center", 700);
  }
  const bx = 540, by = 616;
  button(ctx, bx, by, 200, 56, "Take it", { hover: hovered(bx, by, 200, 56), size: 21 });
  addButton(bx, by, 200, 56, () => {
    if (G.treasureRelic) { gainRelic(run, G.treasureRelic); sfx.relic(); }
    else { run.gold += 60; run.goldEarned += 60; sfx.coin(); }
    toMap();
  });
}

function drawEnd(won) {
  const run = G.run;
  backdrop(ctx, G.t, won ? "sea" : "boss");
  if (won) drawHero(ctx, 640, 470, 1.15, G.t, 0);
  else drawEnemy(ctx, "eater", 640, 486, 1.0, G.t, 0);
  text(ctx, won ? "THE MAP IS FINISHED" : "THE TIDE TAKES THE ATLAS", 640, 120, 52,
    won ? PAL.gold : "#ff8a75", "center", 800);
  text(ctx, won ? "The Atlas Eater is charted, named, and therefore beaten." :
    `Sella fell on floor ${run.floor + 1}. The spire rearranges itself.`,
    640, 166, 20, PAL.foam, "center", 500);
  panel(ctx, 440, 500, 400, 168);
  const rows = [
    ["Score", runScore(run)], ["Best score", G.best],
    ["Fights won", run.fightsWon], ["Elites won", run.elitesWon],
    ["Cards in deck", run.deck.length], ["Relics", run.relics.length],
    ["Damage dealt", run.damageDealt], ["Seed", run.seed],
  ];
  rows.forEach(([k, v], i) => {
    const x = 478 + (i % 2) * 196, y = 532 + Math.floor(i / 2) * 34;
    text(ctx, k, x, y, 16, PAL.parchmentDim, "left", 500);
    text(ctx, String(v), x + 168, y, 17, PAL.parchment, "right", 800, "Arial, sans-serif");
  });
  const bx = 490, by = 696;
  button(ctx, bx, by, 300, 58, "New run (new seed)", { hover: hovered(bx, by, 300, 58), size: 21 });
  addButton(bx, by, 300, 58, () => { G.seed = (Date.now() % 900000) + 100000; startRun(); });
}

function drawDeckOverlay() {
  const run = G.run;
  ctx.fillStyle = "rgba(6,14,24,0.9)"; ctx.fillRect(0, 0, W, H);
  const pick = G.deckPick;
  text(ctx, pick ? (pick.mode === "remove" ? `Choose a card to remove (${pick.price} gold)` : "Choose a card to upgrade")
    : `Your atlas: ${run.deck.length} cards`, 640, 52, 30, PAL.parchment, "center", 800);
  const sorted = run.deck.slice().sort((a, b) =>
    (CARDS[a.id].type + CARDS[a.id].name).localeCompare(CARDS[b.id].type + CARDS[b.id].name));
  const cols = 7, cw = 158, ch = 220, gapX = 14, gapY = 14;
  const totalW = cols * cw + (cols - 1) * gapX;
  const scale = sorted.length > 21 ? 0.78 : 1;
  sorted.forEach((inst, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = (W - totalW * scale) / 2 + col * (cw + gapX) * scale;
    const y = 88 + row * (ch + gapY) * scale;
    const eligible = !pick || pick.mode === "remove" || (!inst.up && CARDS[inst.id].rarity !== "curse");
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    drawCard(inst, 0, 0, cw, ch, { hover: hovered(x, y, cw * scale, ch * scale) && eligible, disabled: !eligible });
    ctx.restore();
    if (pick && eligible) addButton(x, y, cw * scale, ch * scale, () => {
      if (pick.mode === "remove") {
        run.gold -= pick.price;
        run.deck.splice(run.deck.indexOf(inst), 1);
        G.shop.removePrice += 25; sfx.coin(); say(`Removed ${CARDS[inst.id].name}.`);
        G.deckPick = null; G.showDeck = false;
      } else {
        inst.up = true; sfx.relic(); say(`Upgraded ${CARDS[inst.id].name}.`);
        const after = pick.after; G.deckPick = null; G.showDeck = false;
        if (after) after();
      }
    });
  });
  const bx = 1096, by = 24;
  button(ctx, bx, by, 140, 46, "Close", { fill: PAL.sea, hover: hovered(bx, by, 140, 46), size: 18 });
  addButton(bx, by, 140, 46, () => { G.showDeck = false; G.deckPick = null; sfx.select(); });
}

function drawHelp() {
  ctx.fillStyle = "rgba(6,14,24,0.92)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 70, 700, 660);
  text(ctx, "How to play", 640, 118, 36, PAL.gold, "center", 800);
  const lines = [
    "Climb 9 floors of branching rooms. Floor 9 holds the Atlas Eater.",
    "In a fight you draw 5 cards and gain 3 energy each turn.",
    "Click a card to play it. Attack cards need a target: click an enemy.",
    "Enemies show their intent above their heads. Plan around it.",
    "Block absorbs damage, then fades at the start of your turn.",
    "Weak: attacks deal 25% less. Vulnerable: takes 50% more damage.",
    "Poison ticks down each turn, ignoring Block. Strength adds damage.",
    "After fights, draft 1 of 3 cards. Elites drop relics. Boss ends the run.",
    "Shops sell cards, relics and potions, and can remove a card.",
    "Rest to heal 30%, or upgrade a card forever. Events are a gamble.",
    "Keys: 1-9 select a card, E end turn, D deck, M mute, Esc close.",
    "Every run is seeded. The seed is shown on the map and menu.",
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 172 + i * 38, 19, PAL.parchment, "center", 500));
  const bx = 550, by = 648;
  button(ctx, bx, by, 180, 52, "Back", { hover: hovered(bx, by, 180, 52), size: 20 });
  addButton(bx, by, 180, 52, () => { G.showHelp = false; sfx.select(); });
}

function drawFloaters() {
  G.floaters = G.floaters.filter((f) => G.t - f.born < 1.15);
  for (const f of G.floaters) {
    const age = G.t - f.born;
    ctx.globalAlpha = Math.max(0, 1 - age / 1.15);
    text(ctx, f.txt, f.x, f.y - age * 56, 34, f.color, "center", 800, "Arial, sans-serif");
  }
  ctx.globalAlpha = 1;
}

// ---------- Input ----------
function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  return { x: (evt.clientX - rect.left) * (W / rect.width), y: (evt.clientY - rect.top) * (H / rect.height) };
}
canvas.addEventListener("mousemove", (e) => { G.mouse = canvasPos(e); });
canvas.addEventListener("click", (e) => {
  const p = canvasPos(e); G.mouse = p;
  startAmbient();
  for (let i = G.buttons.length - 1; i >= 0; i--) {
    const b = G.buttons[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.fn(); return; }
  }
  if (G.screen === "combat") { G.selected = -1; G.pendingPotion = -1; }
});
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "m") { setMuted(!isMuted()); say(isMuted() ? "Sound off." : "Sound on."); return; }
  if (k === "escape") { G.showDeck = false; G.deckPick = null; G.showHelp = false; G.selected = -1; return; }
  if (k === "d" && G.run && G.screen !== "menu") { G.showDeck = !G.showDeck; return; }
  if (G.screen === "menu" && (k === "enter" || k === " ")) { startRun(); return; }
  if (G.screen === "combat" && !G.showDeck) {
    if (k === "e" || k === " ") { e.preventDefault(); tryEndTurn(); return; }
    const n = Number(k);
    if (n >= 1 && n <= G.combat.hand.length) {
      const inst = G.combat.hand[n - 1];
      if (needsTarget(inst) && livingEnemies(G.combat).length > 1 && canPlay(G.combat, inst)) {
        G.selected = n - 1; sfx.select(); say("Choose a target.");
      } else tryPlayCard(n - 1, livingEnemies(G.combat)[0] || null);
    }
    if ((k === "arrowleft" || k === "arrowright") && G.selected >= 0) {
      const alive = livingEnemies(G.combat);
      tryPlayCard(G.selected, k === "arrowleft" ? alive[0] : alive[alive.length - 1]);
    }
  }
});

// ---------- Boot ----------
const params = new URLSearchParams(location.search);
if (params.get("shot")) applyShotScene(G, params.get("shot"), { startRun, enterNode, say, makeCard, gainRelic });
window.__emberAtlas = G; // headless play-test hook

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!G.shotMode) G.t += dt;
  G.heroFlash = Math.max(0, G.heroFlash - dt * 1.6);
  G.shake = Math.max(0, G.shake - dt * 26);
  G.buttons = [];
  if (G.screen === "menu") drawMenu();
  else if (G.screen === "map") drawMap();
  else if (G.screen === "combat") drawCombat();
  else if (G.screen === "reward") drawReward();
  else if (G.screen === "shop") drawShop();
  else if (G.screen === "rest") drawRest();
  else if (G.screen === "event") drawEvent();
  else if (G.screen === "treasure") drawTreasure();
  else if (G.screen === "victory") drawEnd(true);
  else if (G.screen === "defeat") drawEnd(false);
  drawFloaters();
  if (G.showDeck && G.run) drawDeckOverlay();
  if (G.showHelp) drawHelp();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
