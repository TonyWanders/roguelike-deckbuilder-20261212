// The Ember Atlas: pure game logic. No DOM here, so the same code that runs
// the browser game is unit tested headless in Node.

import { CARDS, ENEMIES, ENCOUNTERS, RELICS, POTIONS, EVENTS, STARTER_DECK, REWARD_POOL, DIFFICULTIES } from "./data.js";

export function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle(arr) {
      const a2 = arr.slice();
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a2[i], a2[j]] = [a2[j], a2[i]];
      }
      return a2;
    },
  };
}

export function cardDef(inst) {
  const base = CARDS[inst.id];
  if (!inst.up) return base;
  return { ...base, ...base.up, fx: { ...base.fx, ...base.up }, text: base.upText || base.text,
    name: base.name + "+", cost: base.up.cost !== undefined ? base.up.cost : base.cost };
}

let uidCounter = 1;
export const makeCard = (id, up = false) => ({ uid: uidCounter++, id, up });

// ---- Map: 9 floors. Floors 1-8 branch, floor 9 is the boss. ----
export const FLOORS = 9;
const NODE_TYPES = ["battle", "battle", "battle", "elite", "shop", "rest", "event", "treasure"];

export function genMap(rng) {
  const rows = [];
  for (let f = 0; f < FLOORS; f++) {
    if (f === FLOORS - 1) { rows.push([{ floor: f, col: 1.5, type: "boss", next: [], done: false }]); continue; }
    const count = f === 0 ? 3 : rng.int(2, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      let type;
      if (f === 0) type = "battle";
      else if (f === FLOORS - 2) type = rng.pick(["rest", "shop", "elite", "battle"]);
      else if (f === 3) type = rng.pick(["treasure", "event", "battle", "shop"]);
      else type = rng.pick(NODE_TYPES);
      row.push({ floor: f, col: count === 1 ? 1.5 : (i * 3) / (count - 1), type, next: [], done: false });
    }
    rows.push(row);
  }
  // Guarantee at least one shop, rest and elite somewhere in floors 2-7.
  const flat = rows.slice(1, 8).flat();
  for (const needed of ["shop", "rest", "elite"]) {
    if (!flat.some((n) => n.type === needed)) {
      const candidates = flat.filter((n) => n.type === "battle" && n.floor > 1);
      if (candidates.length) rng.pick(candidates).type = needed;
    }
  }
  for (let f = 0; f < FLOORS - 1; f++) {
    const cur = rows[f], nxt = rows[f + 1];
    for (const node of cur) {
      const sorted = nxt.slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.next.push(nxt.indexOf(sorted[0]));
      if (sorted[1] && rng.next() < 0.55) node.next.push(nxt.indexOf(sorted[1]));
      node.next = [...new Set(node.next)].sort((a, b) => a - b);
    }
    // Every node on the next floor must be reachable from somewhere.
    nxt.forEach((node, i) => {
      if (!cur.some((c) => c.next.includes(i))) {
        const nearest = cur.slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col))[0];
        nearest.next.push(i); nearest.next.sort((a, b) => a - b);
      }
    });
  }
  return rows;
}

export function newRun(seed, difficultyIndex = 0) {
  const rng = makeRng(seed);
  return {
    seed, rng, difficulty: DIFFICULTIES[difficultyIndex],
    hp: 80, maxHp: 80, gold: 99,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: ["brassCompass"], potions: ["emberDraught"],
    map: genMap(rng), floor: -1, nodeIndex: -1,
    fightsWon: 0, elitesWon: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0,
    over: false, won: false,
  };
}

export function reachableNodes(run) {
  if (run.floor < 0) return run.map[0].map((_, i) => i);
  const cur = run.map[run.floor][run.nodeIndex];
  return cur ? cur.next.slice() : [];
}

export function encounterFor(run, nodeType) {
  const f = run.floor + 1;
  if (nodeType === "boss") return ENCOUNTERS.boss[0];
  if (nodeType === "elite") return run.rng.pick(ENCOUNTERS.elite);
  const tier = f <= 2 ? "early" : f <= 5 ? "mid" : "late";
  return run.rng.pick(ENCOUNTERS[tier]);
}

// ---- Combat ----
export function startCombat(run, nodeType) {
  const ids = encounterFor(run, nodeType);
  const enemies = ids.map((id) => {
    const def = ENEMIES[id];
    const hp = Math.round(run.rng.int(def.hp[0], def.hp[1]) * run.difficulty.hpMul);
    return { id, def, hp, maxHp: hp, block: 0, weak: 0, vuln: 0, poison: 0,
      strength: 0, moveIndex: run.rng.int(0, def.moves.length - 1), intent: null, dead: false, flash: 0 };
  });
  const c = {
    run, nodeType, enemies, turn: 0, energy: 0, maxEnergy: 3,
    drawPile: run.rng.shuffle(run.deck), hand: [], discard: [], exhaust: [],
    block: 0, strength: 0, weak: 0, vuln: 0, poison: 0, thorns: 0, regen: 0,
    extraDraw: 0, extraEnergy: 0, blockEachTurn: 0, cardsThisTurn: 0,
    firstAttackDone: false, log: [], over: false, victory: false,
  };
  if (run.relics.includes("ironBookmark")) c.block += 6;
  if (run.relics.includes("furnaceCoal")) c.strength += 1;
  if (run.relics.includes("pearlEye")) enemies.forEach((e) => { e.vuln += 1; });
  for (const e of enemies) rollIntent(run, e);
  beginPlayerTurn(c, true);
  return c;
}

export function rollIntent(run, e) {
  e.intent = e.def.moves[e.moveIndex % e.def.moves.length];
  e.moveIndex += 1;
  return e.intent;
}

export function intentText(run, e) {
  const m = e.intent;
  if (!m) return "";
  if (m.kind === "attack") {
    const per = Math.max(0, Math.floor((m.dmg + e.strength) * (e.weak > 0 ? 0.75 : 1) * run.difficulty.dmgMul));
    return m.hits > 1 ? `Attack ${per} x ${m.hits}` : `Attack ${per}`;
  }
  if (m.kind === "defend") return `Defend ${m.block}`;
  if (m.kind === "buff") return `Buff +${m.strength} Str`;
  if (m.kind === "debuff") return "Debuff";
  if (m.kind === "poisonPlayer") return `Poison ${m.poison}`;
  if (m.kind === "heal") return `Heal ${m.heal}`;
  return m.label;
}

function drawCards(c, n) {
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) return;
      c.drawPile = c.run.rng.shuffle(c.discard); c.discard = [];
    }
    c.hand.push(c.drawPile.pop());
  }
}

export function beginPlayerTurn(c, first = false) {
  c.turn += 1;
  if (!c.run.relics.includes("anchorCharm") || first) { if (!first) c.block = 0; }
  if (c.regen > 0) c.run.hp = Math.min(c.run.maxHp, c.run.hp + c.regen);
  if (c.blockEachTurn > 0) c.block += c.blockEachTurn;
  c.energy = c.maxEnergy + c.extraEnergy + (first && c.run.relics.includes("emberLantern") ? 1 : 0);
  c.cardsThisTurn = 0;
  drawCards(c, 5 + c.extraDraw + (first && c.run.relics.includes("brassCompass") ? 1 : 0));
  c.log.push(`Turn ${c.turn}: your move.`);
}

function damageEnemy(c, e, raw) {
  let dmg = raw;
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked; dmg -= blocked;
  e.hp -= dmg; e.flash = 1;
  c.run.damageDealt += dmg;
  if (e.hp <= 0 && !e.dead) { e.dead = true; e.hp = 0; c.log.push(`${e.def.name} is defeated.`); }
  return dmg;
}

function damagePlayer(c, raw) {
  let dmg = raw;
  if (c.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked; dmg -= blocked;
  c.run.hp -= dmg;
  if (c.run.hp <= 0) { c.run.hp = 0; c.over = true; c.victory = false; }
  return dmg;
}

export function livingEnemies(c) { return c.enemies.filter((e) => !e.dead); }

export function canPlay(c, inst) {
  const def = cardDef(inst);
  return !c.over && def.cost <= c.energy && def.rarity !== "curse";
}

export function needsTarget(inst) {
  const def = cardDef(inst);
  const fx = def.fx;
  return !fx.aoe && (fx.dmg !== undefined || fx.weak !== undefined || fx.vuln !== undefined ||
    fx.poison !== undefined || fx.doublePoison !== undefined);
}

// Returns true if played. targetIndex indexes livingEnemies order in c.enemies.
export function playCard(c, handIndex, target) {
  const inst = c.hand[handIndex];
  if (!inst || !canPlay(c, inst)) return false;
  const def = cardDef(inst), fx = def.fx;
  const targets = fx.aoe ? livingEnemies(c) : (needsTarget(inst) ? [target].filter(Boolean) : []);
  if (needsTarget(inst) && !fx.aoe && targets.length === 0) return false;
  c.energy -= def.cost;
  c.hand.splice(handIndex, 1);
  c.run.cardsPlayed += 1; c.cardsThisTurn += 1;
  if (fx.dmg !== undefined) {
    let bonus = c.strength;
    if (def.type === "attack" && !c.firstAttackDone && c.run.relics.includes("stormBottle")) bonus += 6;
    for (const e of targets) {
      for (let h = 0; h < (fx.hits || 1); h++) if (!e.dead) damageEnemy(c, e, fx.dmg + bonus);
    }
    if (def.type === "attack") c.firstAttackDone = true;
  }
  for (const e of targets) {
    if (fx.weak) e.weak += fx.weak;
    if (fx.vuln) e.vuln += fx.vuln;
    if (fx.poison) e.poison += fx.poison;
    if (fx.doublePoison) e.poison *= 2;
  }
  if (fx.block) c.block += fx.block;
  if (fx.strength) c.strength += fx.strength;
  if (fx.thorns) c.thorns += fx.thorns;
  if (fx.regen) c.regen += fx.regen;
  if (fx.extraDraw) c.extraDraw += fx.extraDraw;
  if (fx.extraEnergy) c.extraEnergy += fx.extraEnergy;
  if (fx.blockEachTurn) c.blockEachTurn += fx.blockEachTurn;
  if (fx.heal) c.run.hp = Math.min(c.run.maxHp, c.run.hp + fx.heal);
  if (fx.gold) { c.run.gold += fx.gold; c.run.goldEarned += fx.gold; }
  if (fx.energy) c.energy += fx.energy;
  if (fx.draw) drawCards(c, fx.draw);
  if (c.run.relics.includes("inkwell") && c.cardsThisTurn % 3 === 0) drawCards(c, 1);
  if (def.type === "power" || fx.exhaustSelf) c.exhaust.push(inst); else c.discard.push(inst);
  c.log.push(`Played ${def.name}.`);
  checkVictory(c);
  return true;
}

export function usePotion(c, potionIndex, target) {
  const id = c.run.potions[potionIndex];
  if (!id || c.over) return false;
  const def = POTIONS[id];
  if (def.target && !target) return false;
  c.run.potions.splice(potionIndex, 1);
  if (id === "emberDraught") damageEnemy(c, target, 12);
  if (id === "tideTonic") c.run.hp = Math.min(c.run.maxHp, c.run.hp + 12);
  if (id === "swiftInk") drawCards(c, 3);
  if (id === "stoneSkin") c.block += 14;
  if (id === "surgeOil") c.energy += 2;
  c.log.push(`Used ${def.name}.`);
  checkVictory(c);
  return true;
}

function checkVictory(c) {
  if (!c.over && livingEnemies(c).length === 0) { c.over = true; c.victory = true; }
}

// Enemy phase, then statuses tick, then a fresh player turn (unless over).
export function endTurn(c) {
  if (c.over) return;
  c.discard.push(...c.hand); c.hand = [];
  // Player poison ticks at end of player turn.
  if (c.poison > 0) { damagePlayer(c, c.poison); c.poison = Math.max(0, c.poison - 1); }
  for (const e of livingEnemies(c)) {
    if (c.over) break;
    const m = e.intent;
    e.block = 0;
    if (m.kind === "attack") {
      const per = Math.max(0, Math.floor((m.dmg + e.strength) * (e.weak > 0 ? 0.75 : 1) * c.run.difficulty.dmgMul));
      for (let h = 0; h < (m.hits || 1); h++) {
        damagePlayer(c, per);
        if (c.thorns > 0 && per > 0) damageEnemy(c, e, c.thorns);
        if (c.over || e.dead) break;
      }
    } else if (m.kind === "defend") e.block += m.block;
    else if (m.kind === "buff") e.strength += m.strength;
    else if (m.kind === "debuff") { if (m.weak) c.weak += m.weak; if (m.vuln) c.vuln += m.vuln; }
    else if (m.kind === "poisonPlayer") c.poison += m.poison;
    else if (m.kind === "heal") e.hp = Math.min(e.maxHp, e.hp + m.heal);
    c.log.push(`${e.def.name}: ${m.label}.`);
  }
  checkVictory(c);
  if (c.over) return;
  // Enemy poison ticks at start of their next turn, applied here.
  for (const e of livingEnemies(c)) {
    if (e.poison > 0) { e.hp -= e.poison; e.flash = 1; e.poison -= 1;
      if (e.hp <= 0) { e.dead = true; e.hp = 0; c.log.push(`${e.def.name} succumbs to poison.`); } }
    e.weak = Math.max(0, e.weak - 1);
    e.vuln = Math.max(0, e.vuln - 1);
    rollIntent(c.run, e);
  }
  const decay = c.run.relics.includes("saltBoots") ? 2 : 1;
  c.weak = Math.max(0, c.weak - decay);
  c.vuln = Math.max(0, c.vuln - decay);
  checkVictory(c);
  if (!c.over) beginPlayerTurn(c);
}

// ---- Rewards, shop, events ----
export function rollCardRewards(run, count = 3) {
  const out = [];
  const pool = REWARD_POOL.slice();
  for (let i = 0; i < count && pool.length; i++) {
    const roll = run.rng.next();
    const rarity = roll < 0.55 ? "common" : roll < 0.88 ? "uncommon" : "rare";
    let candidates = pool.filter((id) => CARDS[id].rarity === rarity);
    if (!candidates.length) candidates = pool;
    const id = run.rng.pick(candidates);
    pool.splice(pool.indexOf(id), 1);
    out.push(makeCard(id));
  }
  return out;
}

export function fightRewards(run, nodeType) {
  const base = nodeType === "boss" ? 0 : nodeType === "elite" ? run.rng.int(55, 75) : run.rng.int(22, 38);
  const gold = Math.round(base * (run.relics.includes("gildedQuill") ? 1.25 : 1));
  return {
    gold,
    cards: nodeType === "boss" ? [] : rollCardRewards(run),
    relic: nodeType === "elite" ? randomRelic(run) : null,
    potion: run.rng.next() < 0.4 && run.potions.length < 3 ? run.rng.pick(Object.keys(POTIONS)) : null,
  };
}

export function randomRelic(run) {
  const left = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  return left.length ? run.rng.pick(left) : null;
}

export function gainRelic(run, id) {
  if (!id || run.relics.includes(id)) return false;
  run.relics.push(id);
  if (id === "coralHeart") { run.maxHp += 12; run.hp += 12; }
  return true;
}

export function shopStock(run) {
  const cards = rollCardRewards(run, 4).map((inst) => ({
    kind: "card", inst, price: { common: 55, uncommon: 85, rare: 150 }[CARDS[inst.id].rarity] + run.rng.int(-8, 12),
  }));
  const relic = randomRelic(run);
  const potion = run.rng.pick(Object.keys(POTIONS));
  return { cards, relic: relic ? { kind: "relic", id: relic, price: 160 } : null,
    potion: { kind: "potion", id: potion, price: 45 }, removePrice: 75 };
}

export function applyEventChoice(run, choice) {
  const fx = choice.fx, notes = [];
  if (choice.needGold && run.gold < choice.needGold) return null;
  if (fx.gold) { run.gold += fx.gold; if (fx.gold > 0) run.goldEarned += fx.gold; notes.push(`${fx.gold > 0 ? "+" : ""}${fx.gold} gold`); }
  if (fx.hp) { run.hp = Math.max(1, run.hp + fx.hp); notes.push(`${fx.hp} HP`); }
  if (fx.heal) { run.hp = Math.min(run.maxHp, run.hp + fx.heal); notes.push(`Healed ${fx.heal}`); }
  if (fx.maxHp) { run.maxHp += fx.maxHp; notes.push(`Max HP +${fx.maxHp}`); }
  if (fx.relic) { const id = randomRelic(run); if (id && gainRelic(run, id)) notes.push(`Relic: ${RELICS[id].name}`); }
  if (fx.relicId && gainRelic(run, fx.relicId)) notes.push(`Relic: ${RELICS[fx.relicId].name}`);
  if (fx.rareCard) {
    const rares = REWARD_POOL.filter((id) => CARDS[id].rarity === "rare");
    const inst = makeCard(run.rng.pick(rares)); run.deck.push(inst);
    notes.push(`Added ${CARDS[inst.id].name}`);
  }
  if (fx.curse) { run.deck.push(makeCard("waterlogged")); notes.push("Waterlogged added"); }
  if (fx.removeRandom && run.deck.length > 5) {
    const i = run.rng.int(0, run.deck.length - 1);
    notes.push(`Removed ${CARDS[run.deck[i].id].name}`); run.deck.splice(i, 1);
  }
  const upgrades = fx.upgradeRandom === true ? 1 : (fx.upgradeRandom || 0);
  for (let i = 0; i < upgrades; i++) {
    const plain = run.deck.filter((c) => !c.up && CARDS[c.id].rarity !== "curse");
    if (!plain.length) break;
    const c = run.rng.pick(plain); c.up = true;
    notes.push(`Upgraded ${CARDS[c.id].name}`);
  }
  if (fx.gamble) {
    if (run.rng.next() < 0.5) { run.gold += fx.gamble * 3; run.goldEarned += fx.gamble * 3; notes.push(`Won ${fx.gamble * 3} gold`); }
    else { run.gold -= fx.gamble; notes.push(`Lost ${fx.gamble} gold`); }
  }
  return notes;
}

export function runScore(run) {
  const base = run.fightsWon * 100 + run.elitesWon * 250 + (run.won ? 1000 : 0) +
    run.goldEarned + run.deck.length * 10 + run.relics.length * 75 + Math.max(0, run.hp) * 2;
  return Math.round(base * run.difficulty.scoreMul);
}

export { CARDS, ENEMIES, RELICS, POTIONS, EVENTS, DIFFICULTIES };
