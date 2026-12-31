# Blood Gambit

Online chess where every capture is a first-person fight. Win the fight and you take the piece. Lose it and your piece is gone.

![A fight on the volcano](docs/volcano.jpg)

## Play

**Play in your browser: https://knm2412.github.io/blood-gambit/** (computer, phone or tablet)

Or download it from [Releases](https://github.com/knm2412/blood-gambit/releases/latest):
- **Mac (macOS 13.3 or newer):** `Blood-Gambit-Mac.zip`. Unzip and open it. The app is not notarized, so the first time allow it under System Settings > Privacy & Security > Open Anyway.
- **Any computer with Chrome:** `Blood-Gambit.html`. Open it in Chrome.

The two versions can play each other.

**Online:** one player presses *Create online game* and reads out the code, the other presses *Join with a code*. Both need the same version: refresh the page, or get the newest release.

**Alone:** press *Play against a bot*. Chess and fighting each have their own difficulty (Rookie, Easy, Medium, Hard, Pro), so you can pick an easy chess player who fights hard, or the reverse.

## Maps
Every fight teleports you to a different map, and the chess carries on there until the next fight. There are 500, all different places, and the game remembers which ones you have seen, so it goes through the rest before any come back.

- **Nature:** mountains, seas, deserts, caves, forests, animals and dinosaurs
- **Cities and history:** temples, castles, harbours, old towns, factories and forts
- **Indoors and giant things:** kitchens, toy boxes, sports halls, shops, trains and ships
- **Stories and space:** haunted houses, fairy tales, moons, stations and dreams

Some change how you move: the Moon, Mars, the reef and the Black Hole have low gravity, and the ice is slippery.

| | |
|---|---|
| ![Chess board in the forest](docs/board.jpg) | ![Frozen Lake](docs/lake.jpg) |
| ![Pirate Cove](docs/pirates.jpg) | ![Neon City](docs/neon.jpg) |
| ![Black Hole](docs/blackhole.jpg) | ![Pumpkin Patch](docs/pumpkins.jpg) |

## Rules
Drag a piece to move it, or click it and then click a square. *Board color* switches between six boards.

Normal chess, including castling, en passant, promotion, checkmate and draws. The differences come from fights:
- The attacker gets 5% more health.
- Stay unhurt for 4 seconds and you slowly heal.
- If you fail to take a piece that is giving check, your king is still in check, and the other player may attack it. A king who wins that fight lives.
- After a minute fire closes in, so fights end. If both fall at once, the defender keeps the square.

## The pieces
| Piece | Health | Weapon | Q | E |
|---|---|---|---|---|
| Pawn | 100 | Baby knife | Tackle | |
| Knight | 125 | War spear | Leap | Gallop |
| Bishop | 106 | Rifle, 5 shots | Mend | Smite |
| Rook | 205 | Siege hammer | Cannon | Fortress |
| Queen | 190 | Blade and pistol | Blink, cuts whoever is in the way | Pistol |
| King | 190 | Greatsword | Decree | Last Stand |

Anyone with an empty gun, or whose weapon was knocked away, punches. Blocking just before a hit is a parry and disarms the attacker.

You can leave the board during a fight: go anywhere in the room, use the surroundings as cover, and jump back up.

## Keys
WASD move, click attack, hold click or R heavy attack, F or two-finger click block, Space jump (again in the air for a second jump), Shift dodge, Q and E special moves, T view from above, M sound, P or Esc pause.

*Controls* in the menu changes any of these keys and the look speed. They are remembered on your computer. Against a bot, pausing stops everything; online, your opponent keeps playing.

## For changing it
Source is in `web/`. Maps are listed in `web/js/maps.js`; the newer 400 are in `setA.js` to `setD.js`, built from the parts in `kit.js` with the skies in `skies.js`. `tools/sheet.py` pictures them, `tools/trapped.py` finds spots one cannot get out of, `tools/view.py` finds anything hiding the board, `tools/allmaps.py` measures drawing cost. `python3 build.py` packs it into the one file; `./build-app.sh` also makes the app (`app/main.swift`). Tests, all without a visible window: `tools/rules.test.js`, `tools/twin.test.js`, `tools/heal.test.js`, `tools/blink.test.js`, `tools/climb.test.js`, `tools/balance.sh`, `tools/click.py`, `tools/drag.py`, `tools/controls.py`, `tools/online.py`, `tools/speed.py`, `tools/touch.py` (fingers on a pretend phone) and `tools/phone_online.py`. Touch controls are in `web/js/touch.js`.

Players are introduced through three free public message servers at once (contents are encrypted), then connect directly. One working server is enough. Some networks block that, and the game then runs through the message server with a little more delay.

Outside material: three.js (MIT), sky and stone photographs from Poly Haven (CC0), human body from MakeHuman (CC0). Everything else is made by the code here.
