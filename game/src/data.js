// The Ember Atlas: all card, enemy, relic, potion and event definitions.
// Original names and numbers. A card is a place the mapmaker has charted:
// playing it redraws that place onto the fight in front of her.

export const CARD_TYPES = { attack: "Attack", skill: "Skill", power: "Power" };

// fx fields, all optional: dmg, hits, block, draw, energy, weak, vuln, poison,
// strength, heal, gold, exhaustSelf, aoe, retainBlock, thorns, regen, maxHp,
// vulnerableSelf. `up` overrides fields when the card is upgraded.
export const CARDS = {
  // Starter deck
  chartStrike: { name: "Charted Strike", type: "attack", cost: 1, rarity: "starter", art: "compass",
    text: "Deal 6 damage.", fx: { dmg: 6 }, up: { dmg: 9 }, upText: "Deal 9 damage." },
  brace: { name: "Brace the Mast", type: "skill", cost: 1, rarity: "starter", art: "shield",
    text: "Gain 5 Block.", fx: { block: 5 }, up: { block: 8 }, upText: "Gain 8 Block." },
  inkSplash: { name: "Ink Splash", type: "attack", cost: 1, rarity: "starter", art: "ink",
    text: "Deal 4 damage. Apply 1 Weak.", fx: { dmg: 4, weak: 1 },
    up: { dmg: 6, weak: 2 }, upText: "Deal 6 damage. Apply 2 Weak." },
  // Common attacks
  lanternJab: { name: "Lantern Jab", type: "attack", cost: 0, rarity: "common", art: "lantern",
    text: "Deal 3 damage. Draw 1 card.", fx: { dmg: 3, draw: 1 },
    up: { dmg: 5 }, upText: "Deal 5 damage. Draw 1 card." },
  ropeLash: { name: "Rope Lash", type: "attack", cost: 1, rarity: "common", art: "rope",
    text: "Deal 4 damage twice.", fx: { dmg: 4, hits: 2 },
    up: { dmg: 5 }, upText: "Deal 5 damage twice." },
  reefSpear: { name: "Reef Spear", type: "attack", cost: 2, rarity: "common", art: "spear",
    text: "Deal 13 damage.", fx: { dmg: 13 }, up: { dmg: 17 }, upText: "Deal 17 damage." },
  saltCut: { name: "Salt Cut", type: "attack", cost: 1, rarity: "common", art: "wave",
    text: "Deal 5 damage. Apply 2 Poison.", fx: { dmg: 5, poison: 2 },
    up: { dmg: 7, poison: 3 }, upText: "Deal 7 damage. Apply 3 Poison." },
  broadside: { name: "Broadside", type: "attack", cost: 2, rarity: "common", art: "cannon",
    text: "Deal 7 damage to ALL enemies.", fx: { dmg: 7, aoe: true },
    up: { dmg: 10 }, upText: "Deal 10 damage to ALL enemies." },
  markedShot: { name: "Marked Shot", type: "attack", cost: 1, rarity: "common", art: "target",
    text: "Deal 7 damage. Apply 1 Vulnerable.", fx: { dmg: 7, vuln: 1 },
    up: { dmg: 9, vuln: 2 }, upText: "Deal 9 damage. Apply 2 Vulnerable." },
  // Common skills
  canvasWall: { name: "Canvas Wall", type: "skill", cost: 1, rarity: "common", art: "sail",
    text: "Gain 8 Block.", fx: { block: 8 }, up: { block: 11 }, upText: "Gain 11 Block." },
  fairWind: { name: "Fair Wind", type: "skill", cost: 0, rarity: "common", art: "wind",
    text: "Draw 2 cards. Exhaust.", fx: { draw: 2, exhaustSelf: true },
    up: { draw: 3 }, upText: "Draw 3 cards. Exhaust." },
  deepBreath: { name: "Deep Breath", type: "skill", cost: 1, rarity: "common", art: "breath",
    text: "Gain 1 Energy. Draw 1 card.", fx: { energy: 1, draw: 1 },
    up: { energy: 2 }, upText: "Gain 2 Energy. Draw 1 card." },
  tarPitch: { name: "Tar and Pitch", type: "skill", cost: 1, rarity: "common", art: "tar",
    text: "Apply 2 Weak and 2 Vulnerable.", fx: { weak: 2, vuln: 2 },
    up: { weak: 3, vuln: 3 }, upText: "Apply 3 Weak and 3 Vulnerable." },
  tidepool: { name: "Tidepool", type: "skill", cost: 1, rarity: "common", art: "pool",
    text: "Apply 4 Poison.", fx: { poison: 4 }, up: { poison: 6 }, upText: "Apply 6 Poison." },
  steadyHand: { name: "Steady Hand", type: "skill", cost: 1, rarity: "common", art: "hand",
    text: "Gain 4 Block. Draw 2 cards.", fx: { block: 4, draw: 2 },
    up: { block: 6 }, upText: "Gain 6 Block. Draw 2 cards." },
  // Uncommon
  stormNeedle: { name: "Storm Needle", type: "attack", cost: 1, rarity: "uncommon", art: "needle",
    text: "Deal 3 damage 3 times.", fx: { dmg: 3, hits: 3 },
    up: { dmg: 4 }, upText: "Deal 4 damage 3 times." },
  undertow: { name: "Undertow", type: "attack", cost: 2, rarity: "uncommon", art: "wave",
    text: "Deal 9 damage to ALL enemies. Apply 1 Weak to ALL.", fx: { dmg: 9, aoe: true, weak: 1 },
    up: { dmg: 12 }, upText: "Deal 12 damage to ALL enemies. Apply 1 Weak to ALL." },
  glassHarpoon: { name: "Glass Harpoon", type: "attack", cost: 2, rarity: "uncommon", art: "harpoon",
    text: "Deal 16 damage. Gain 6 Block.", fx: { dmg: 16, block: 6 },
    up: { dmg: 20, block: 8 }, upText: "Deal 20 damage. Gain 8 Block." },
  riptide: { name: "Riptide", type: "skill", cost: 1, rarity: "uncommon", art: "wave",
    text: "Gain 6 Block. Apply 3 Poison to ALL enemies.", fx: { block: 6, poison: 3, aoe: true },
    up: { block: 9, poison: 4 }, upText: "Gain 9 Block. Apply 4 Poison to ALL enemies." },
  secondSketch: { name: "Second Sketch", type: "skill", cost: 1, rarity: "uncommon", art: "sketch",
    text: "Draw 3 cards. Exhaust.", fx: { draw: 3, exhaustSelf: true },
    up: { cost: 0 }, upText: "Draw 3 cards. Exhaust." },
  barnacleArmor: { name: "Barnacle Armor", type: "power", cost: 1, rarity: "uncommon", art: "shell",
    text: "Gain 3 Thorns.", fx: { thorns: 3 }, up: { thorns: 5 }, upText: "Gain 5 Thorns." },
  cartographersEye: { name: "Cartographer's Eye", type: "power", cost: 1, rarity: "uncommon", art: "eye",
    text: "At the start of your turn, draw 1 extra card.", fx: { extraDraw: 1 },
    up: { cost: 0 }, upText: "At the start of your turn, draw 1 extra card." },
  emberBlood: { name: "Ember Blood", type: "power", cost: 1, rarity: "uncommon", art: "ember",
    text: "Gain 2 Strength.", fx: { strength: 2 }, up: { strength: 3 }, upText: "Gain 3 Strength." },
  anchorDrop: { name: "Anchor Drop", type: "attack", cost: 2, rarity: "uncommon", art: "anchor",
    text: "Deal 12 damage. Apply 2 Weak.", fx: { dmg: 12, weak: 2 },
    up: { dmg: 15, weak: 3 }, upText: "Deal 15 damage. Apply 3 Weak." },
  mendingTide: { name: "Mending Tide", type: "skill", cost: 2, rarity: "uncommon", art: "pool",
    text: "Heal 7 HP. Gain 7 Block. Exhaust.", fx: { heal: 7, block: 7, exhaustSelf: true },
    up: { heal: 10, block: 10 }, upText: "Heal 10 HP. Gain 10 Block. Exhaust." },
  // Rare
  leviathanPage: { name: "Leviathan Page", type: "attack", cost: 3, rarity: "rare", art: "whale",
    text: "Deal 24 damage to ALL enemies.", fx: { dmg: 24, aoe: true },
    up: { dmg: 30 }, upText: "Deal 30 damage to ALL enemies." },
  finalMeridian: { name: "Final Meridian", type: "attack", cost: 2, rarity: "rare", art: "meridian",
    text: "Deal 10 damage. Double its Poison.", fx: { dmg: 10, doublePoison: true },
    up: { dmg: 14 }, upText: "Deal 14 damage. Double its Poison." },
  stormLedger: { name: "Storm Ledger", type: "power", cost: 2, rarity: "rare", art: "ledger",
    text: "Gain 1 Energy at the start of each turn.", fx: { extraEnergy: 1 },
    up: { cost: 1 }, upText: "Gain 1 Energy at the start of each turn." },
  uncharted: { name: "Uncharted", type: "skill", cost: 0, rarity: "rare", art: "map",
    text: "Gain 2 Energy. Draw 2 cards. Exhaust.", fx: { energy: 2, draw: 2, exhaustSelf: true },
    up: { energy: 3 }, upText: "Gain 3 Energy. Draw 2 cards. Exhaust." },
  lighthouseHeart: { name: "Lighthouse Heart", type: "power", cost: 2, rarity: "rare", art: "lighthouse",
    text: "Gain 2 Regen and 4 Block each turn.", fx: { regen: 2, blockEachTurn: 4 },
    up: { regen: 3, blockEachTurn: 6 }, upText: "Gain 3 Regen and 6 Block each turn." },
  kingsRansom: { name: "King's Ransom", type: "attack", cost: 2, rarity: "rare", art: "crown",
    text: "Deal 18 damage. Gain 25 gold.", fx: { dmg: 18, gold: 25 },
    up: { dmg: 22, gold: 40 }, upText: "Deal 22 damage. Gain 40 gold." },
  // Curse (from events, unplayable)
  waterlogged: { name: "Waterlogged", type: "skill", cost: 99, rarity: "curse", art: "drop",
    text: "Unplayable. Soggy pages clog your hand.", fx: {}, up: {}, upText: "Unplayable." },
};

export const STARTER_DECK = [
  "chartStrike", "chartStrike", "chartStrike", "chartStrike",
  "brace", "brace", "brace", "brace",
  "inkSplash", "lanternJab",
];

export const REWARD_POOL = Object.keys(CARDS).filter(
  (id) => ["common", "uncommon", "rare"].includes(CARDS[id].rarity));

// Enemy move kinds: attack (dmg x hits), defend, buff (strength), debuff
// (weak/vuln on player), poisonPlayer, heal, summon handled by patterns.
export const ENEMIES = {
  gull: { name: "Knife Gull", hp: [24, 30], art: "gull", scale: 0.85, moves: [
    { kind: "attack", dmg: 6, label: "Peck" }, { kind: "attack", dmg: 4, hits: 2, label: "Flurry" },
    { kind: "debuff", weak: 1, label: "Screech" }] },
  crab: { name: "Ledger Crab", hp: [34, 42], art: "crab", scale: 1, moves: [
    { kind: "attack", dmg: 8, label: "Clamp" }, { kind: "defend", block: 9, label: "Shell Up" },
    { kind: "attack", dmg: 11, label: "Crush" }] },
  wraith: { name: "Fog Wraith", hp: [28, 36], art: "wraith", scale: 1, moves: [
    { kind: "attack", dmg: 7, label: "Chill Touch" }, { kind: "debuff", vuln: 1, label: "Expose" },
    { kind: "attack", dmg: 5, hits: 2, label: "Twin Gust" }] },
  eel: { name: "Copper Eel", hp: [30, 38], art: "eel", scale: 0.95, moves: [
    { kind: "attack", dmg: 6, label: "Spark Bite" }, { kind: "buff", strength: 2, label: "Charge" },
    { kind: "attack", dmg: 9, label: "Discharge" }] },
  cultist: { name: "Tide Acolyte", hp: [32, 40], art: "acolyte", scale: 1, moves: [
    { kind: "buff", strength: 3, label: "Chant" }, { kind: "attack", dmg: 8, label: "Wave Staff" },
    { kind: "poisonPlayer", poison: 2, label: "Brine Curse" }] },
  golem: { name: "Ballast Golem", hp: [46, 56], art: "golem", scale: 1.25, moves: [
    { kind: "attack", dmg: 10, label: "Slam" }, { kind: "defend", block: 14, label: "Settle" },
    { kind: "attack", dmg: 7, hits: 2, label: "Twin Fists" }] },
  siren: { name: "Glass Siren", hp: [40, 48], art: "siren", scale: 1.1, moves: [
    { kind: "debuff", weak: 2, label: "Lullaby" }, { kind: "attack", dmg: 10, label: "Shatter Note" },
    { kind: "heal", heal: 8, label: "Mend Glass" }, { kind: "attack", dmg: 6, hits: 3, label: "Shard Song" }] },
  // Elites
  krakenPup: { name: "Kraken Pup", hp: [78, 88], art: "kraken", scale: 1.28, elite: true, moves: [
    { kind: "attack", dmg: 9, hits: 2, label: "Twin Tentacles" }, { kind: "debuff", weak: 1, vuln: 1, label: "Ink Cloud" },
    { kind: "attack", dmg: 16, label: "Constrict" }, { kind: "buff", strength: 2, label: "Grow" }] },
  drownedKing: { name: "The Drowned King", hp: [88, 100], art: "king", scale: 1.3, elite: true, moves: [
    { kind: "attack", dmg: 14, label: "Sceptre of Tides" }, { kind: "defend", block: 16, label: "Coral Court" },
    { kind: "poisonPlayer", poison: 3, label: "Royal Brine" }, { kind: "attack", dmg: 8, hits: 2, label: "Edict Twice" }] },
  // Boss
  atlasEater: { name: "The Atlas Eater", hp: [132, 132], art: "eater", scale: 1.38, boss: true, moves: [
    { kind: "attack", dmg: 13, label: "Tear the Coast" }, { kind: "debuff", weak: 2, label: "Erase Bearings" },
    { kind: "attack", dmg: 8, hits: 3, label: "Threefold Maw" }, { kind: "buff", strength: 2, label: "Swallow a Sea" },
    { kind: "defend", block: 16, label: "Fold the World" }, { kind: "attack", dmg: 18, label: "Final Erasure" }] },
};

export const ENCOUNTERS = {
  early: [["gull"], ["crab"], ["gull", "gull"], ["wraith"], ["eel"]],
  mid: [["crab", "gull"], ["wraith", "eel"], ["cultist"], ["golem"], ["siren"], ["eel", "eel"]],
  late: [["golem", "wraith"], ["siren", "cultist"], ["golem", "crab"], ["siren", "eel"]],
  elite: [["krakenPup"], ["drownedKing"]],
  boss: [["atlasEater"]],
};

export const RELICS = {
  brassCompass: { name: "Brass Compass", art: "compass", text: "Draw 1 extra card on turn 1 of each fight." },
  emberLantern: { name: "Ember Lantern", art: "lantern", text: "Gain 1 extra Energy on turn 1 of each fight." },
  tideCharm: { name: "Tide Charm", art: "wave", text: "Heal 3 HP after each fight." },
  ironBookmark: { name: "Iron Bookmark", art: "ledger", text: "Start each fight with 6 Block." },
  gildedQuill: { name: "Gilded Quill", art: "quill", text: "Gain 25% more gold from fights." },
  stormBottle: { name: "Storm Bottle", art: "bottle", text: "Your first Attack each fight deals 6 extra damage." },
  coralHeart: { name: "Coral Heart", art: "heart", text: "Raise max HP by 12." },
  saltBoots: { name: "Salt Boots", art: "boot", text: "Weak and Vulnerable on you last 1 turn less." },
  inkwell: { name: "Bottomless Inkwell", art: "ink", text: "Every 3rd card you play each turn, draw 1 card." },
  anchorCharm: { name: "Anchor Charm", art: "anchor", text: "Block is not removed at the start of your turn." },
  pearlEye: { name: "Pearl Eye", art: "eye", text: "Enemies start each fight with 1 Vulnerable." },
  furnaceCoal: { name: "Furnace Coal", art: "ember", text: "Start each fight with 1 Strength." },
};

export const POTIONS = {
  emberDraught: { name: "Ember Draught", art: "ember", text: "Deal 12 damage to an enemy.", target: true },
  tideTonic: { name: "Tide Tonic", art: "pool", text: "Heal 12 HP." },
  swiftInk: { name: "Swift Ink", art: "ink", text: "Draw 3 cards." },
  stoneSkin: { name: "Stoneskin Salve", art: "shield", text: "Gain 14 Block." },
  surgeOil: { name: "Surge Oil", art: "bottle", text: "Gain 2 Energy." },
};

export const EVENTS = [
  { id: "shrine", title: "Shrine of the Ninth Wave", art: "wave",
    body: "A shrine of stacked shells hums with the tide. Offerings of gold and pages alike litter its base.",
    choices: [
      { label: "Pray", detail: "Heal 18 HP.", fx: { heal: 18 } },
      { label: "Offer 40 gold", detail: "Gain a random relic.", fx: { gold: -40, relic: true }, needGold: 40 },
      { label: "Leave", detail: "Nothing happens.", fx: {} }] },
  { id: "wreck", title: "The Charted Wreck", art: "anchor",
    body: "A wreck lies exactly where your oldest map says it should. Its hold is dry, and something glitters below.",
    choices: [
      { label: "Dive the hold", detail: "Lose 8 HP. Gain 90 gold.", fx: { hp: -8, gold: 90 } },
      { label: "Salvage the charts", detail: "Add a random rare card to your deck.", fx: { rareCard: true } },
      { label: "Sail on", detail: "Nothing happens.", fx: {} }] },
  { id: "hermit", title: "The Ink Hermit", art: "ink",
    body: "An old woman sells ink ground from storm clouds. She will trade, but she only deals in pages.",
    choices: [
      { label: "Trade a page", detail: "Remove a random card from your deck. Gain 60 gold.", fx: { removeRandom: true, gold: 60 } },
      { label: "Buy storm ink", detail: "Pay 50 gold. Upgrade a random card.", fx: { gold: -50, upgradeRandom: true }, needGold: 50 },
      { label: "Leave", detail: "Nothing happens.", fx: {} }] },
  { id: "pool", title: "Mirror Pool", art: "pool",
    body: "The pool shows your deck reflected, sharper and brighter than the real thing. The reflection waits.",
    choices: [
      { label: "Reach in", detail: "Upgrade 2 random cards. Add Waterlogged to your deck.", fx: { upgradeRandom: 2, curse: true } },
      { label: "Drink deep", detail: "Raise max HP by 6 and heal 6.", fx: { maxHp: 6, heal: 6 } },
      { label: "Leave", detail: "Nothing happens.", fx: {} }] },
  { id: "gambler", title: "Gull Gambler", art: "gull",
    body: "A knife gull in a waistcoat shuffles three shells on a barrel. One hides a pearl. It winks.",
    choices: [
      { label: "Bet 30 gold", detail: "50%: gain 90 gold. 50%: lose the bet.", fx: { gamble: 30 }, needGold: 30 },
      { label: "Feed it instead", detail: "Heal 10 HP.", fx: { heal: 10 } },
      { label: "Leave", detail: "Nothing happens.", fx: {} }] },
  { id: "forge", title: "Ember Forge", art: "ember",
    body: "A forge burns on an empty beach, bellows breathing on their own. Your cards feel heavier near it.",
    choices: [
      { label: "Forge a card", detail: "Upgrade a random card.", fx: { upgradeRandom: true } },
      { label: "Forge your heart", detail: "Gain 2 Strength in every fight (Furnace Coal relic).", fx: { relicId: "furnaceCoal" } },
      { label: "Leave", detail: "Nothing happens.", fx: {} }] },
];

export const DIFFICULTIES = [
  { id: "voyage", name: "Voyage", desc: "A fair crossing. Enemy damage as charted.", dmgMul: 1, hpMul: 1, scoreMul: 1 },
  { id: "storm", name: "Storm", desc: "Enemies hit 20% harder, 10% tougher.", dmgMul: 1.2, hpMul: 1.1, scoreMul: 1.5 },
  { id: "tempest", name: "Tempest", desc: "Enemies hit 45% harder, 25% tougher.", dmgMul: 1.45, hpMul: 1.25, scoreMul: 2.2 },
];
