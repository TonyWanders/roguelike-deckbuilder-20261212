# The Ember Atlas

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/TonyWanders/roguelike-deckbuilder-20261212/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/TonyWanders/roguelike-deckbuilder-20261212/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A complete original roguelike deckbuilder that plays offline in a desktop
browser. You are Sella the mapmaker, climbing a drowned spire whose rooms
rearrange every run. Your deck is your atlas: every card is a place you have
charted, and playing it redraws that place onto the fight. Entered in the
make.fun bounty "Make the best roguelike deckbuilder game":
https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

## How to play

Serve the game folder and open it in Chrome:

    node serve.ts

Then open http://localhost:8080. Pick a difficulty (Voyage, Storm or
Tempest) and begin the climb.

- Click a gold-ringed room on the map to enter it
- Click a card to play it; attack cards then ask for a target, click an enemy
- Keys 1 to 9 select a card, arrow keys strike the leftmost or rightmost foe
- E or Space ends your turn; D opens your deck; M mutes; Esc closes panels
- Click a potion in the top bar to drink it

## The run

Nine floors of branching rooms: battles, elites that drop relics, the
Lantern Market shop (buy cards, relics and potions, or scrub a card from
your deck), quiet ledges to rest and heal or upgrade a card forever,
strange events, treasure caches, and on floor 9 the Atlas Eater, a vast
head of torn chart pages that eats coastlines.

Combat is built on readable intent: every enemy shows exactly what it will
do next, so each turn is a puzzle of energy, block and timing. A 32-card
pool (attacks, skills and powers, every one upgradeable), 12 relics, 5
potions, statuses (Weak, Vulnerable, Poison, Strength, Thorns, Regen),
three difficulties and a seeded map make every run different. The seed is
shown on the menu and map, so a run can be replayed or shared.

All art is drawn with canvas paths at runtime and all sound is synthesized
with WebAudio. No image files, no fonts to fetch, no network requests: the
game folder is fully self-contained.

## Source layout

- `game/src/data.js` - cards, enemies, relics, potions, events, difficulties
- `game/src/logic.js` - pure game logic (map generation, combat, rewards),
  unit tested headless in Node, including greedy-bot full-run simulations
- `game/src/art.js` - every drawn figure, backdrop and glyph
- `game/src/audio.js` - synthesized sound effects and ambient pad
- `game/src/main.js` - screens, input and the game loop
- `game/src/shots.js` - deterministic screenshot scenes (?shot=cover and kin)
- `main.ts` - hands the game in, per the make.fun kit
