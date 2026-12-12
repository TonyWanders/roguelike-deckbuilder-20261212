// Deterministic screenshot scenes (?shot=cover|map|shop|boss). Each scene is
// the real game in a real mid-run state, built through the same code paths
// a player uses: a seeded run, real nodes entered, real combat state.

import { startCombat, shopStock, gainRelic } from "./logic.js";

// Move named cards from the piles into the hand, as a good draw would.
function setHand(c, ids) {
  const all = [...c.hand, ...c.drawPile, ...c.discard];
  const hand = [];
  for (const id of ids) {
    const i = all.findIndex((inst) => inst.id === id);
    if (i >= 0) hand.push(all.splice(i, 1)[0]);
  }
  c.hand = hand; c.drawPile = all; c.discard = [];
}

function seasonedRun(G, helpers, seed) {
  G.difficultyIndex = 1; // Storm
  helpers.startRun(seed);
  const run = G.run;
  // A deck that has drafted well by mid-run.
  for (const id of ["stormNeedle", "canvasWall", "emberBlood", "broadside", "steadyHand", "markedShot"]) {
    run.deck.push(helpers.makeCard(id));
  }
  run.deck[0].up = true; run.deck[4].up = true;
  gainRelic(run, "ironBookmark");
  gainRelic(run, "stormBottle");
  run.potions = ["emberDraught", "tideTonic", "surgeOil"];
  run.gold = 214;
  return run;
}

export function applyShotScene(G, name, helpers) {
  G.shotMode = name;
  G.t = 1.35;
  if (name === "cover") {
    const run = seasonedRun(G, helpers, 20261212);
    run.floor = 3; run.nodeIndex = 0;
    run.map[3][0].done = true;
    run.hp = 54;
    G.nodeType = "battle";
    // Force a two-enemy mid-game fight with visible intents and statuses.
    let c = null;
    for (let s = 0; s < 80 && !c; s++) {
      const trial = startCombat(run, "battle");
      if (trial.enemies.length === 2 && trial.enemies[0].id !== trial.enemies[1].id) c = trial;
    }
    c = c || startCombat(run, "battle");
    setHand(c, ["stormNeedle", "broadside", "markedShot", "canvasWall", "emberBlood", "lanternJab"]);
    G.combat = c; G.screen = "combat";
    c.block = 11; c.strength = 2; c.turn = 3; c.energy = 2;
    c.enemies[0].vuln = 2; c.enemies[0].poison = 3;
    c.enemies[0].hp = Math.floor(c.enemies[0].maxHp * 0.62);
    if (c.enemies[1]) { c.enemies[1].weak = 1; c.enemies[1].block = 8; }
    helpers.say("Turn 3. Read the intents, spend energy well.");
  } else if (name === "map") {
    const run = seasonedRun(G, helpers, 20261212);
    run.hp = 58; run.fightsWon = 3; run.elitesWon = 1;
    // Walk a plausible path to floor 4 so the map shows a route taken.
    let idx = 1;
    for (let f = 0; f < 4; f++) {
      run.map[f][idx].done = true;
      run.floor = f; run.nodeIndex = idx;
      const next = run.map[f][idx].next;
      idx = next[Math.min(1, next.length - 1)];
    }
    G.screen = "map";
  } else if (name === "shop") {
    const run = seasonedRun(G, helpers, 424242);
    run.floor = 4; run.nodeIndex = 0; run.hp = 61; run.gold = 286;
    G.shop = shopStock(run);
    G.screen = "shop";
  } else if (name === "boss") {
    const run = seasonedRun(G, helpers, 777001);
    run.floor = 8; run.nodeIndex = 0; run.hp = 47; run.maxHp = 84;
    gainRelic(run, "coralHeart"); gainRelic(run, "pearlEye");
    for (const id of ["leviathanPage", "stormLedger", "glassHarpoon"]) run.deck.push(helpers.makeCard(id, true));
    G.nodeType = "boss";
    const c = startCombat(run, "boss");
    setHand(c, ["leviathanPage", "stormLedger", "glassHarpoon", "canvasWall", "markedShot", "brace"]);
    G.combat = c; G.screen = "combat";
    c.block = 14; c.strength = 3; c.thorns = 3; c.turn = 4; c.energy = 3;
    c.enemies[0].hp = 121; c.enemies[0].poison = 5; c.enemies[0].vuln = 1;
    helpers.say("The Atlas Eater. Finish the map.");
  }
  G.msgUntil = 9999;
}
