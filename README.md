# Blood Gambit

Online chess where every capture is a first-person fight. Win the fight and you take the piece. Lose it and your piece is gone.

![A fight on the volcano](docs/volcano.jpg)

## Play
Download from [Releases](https://github.com/knm2412/blood-gambit/releases/latest):
- **Mac (macOS 13.3 or newer):** `Blood-Gambit-Mac.zip`. Unzip and open it. The app is not notarized, so the first time allow it under System Settings > Privacy & Security > Open Anyway.
- **Any computer with Chrome:** `Blood-Gambit.html`. Open it in Chrome.

The two versions can play each other.

**Online:** one player presses *Create online game* and reads out the code, the other presses *Join with a code*. Both need the same release.

**Alone:** press *Play against a bot*. Chess and fighting each have their own difficulty, so you can pick an easy chess player who fights hard, or the reverse.

## Maps
Every fight teleports you to a different map, and the chess carries on there until the next fight. There are seven so far: Sunset Temple, Frozen Lake, Old Forest, Throne Hall, Volcano, Desert of Kings and The Moon. The Moon has low gravity and the Frozen Lake is slippery.

| | |
|---|---|
| ![Chess board in the forest](docs/board.jpg) | ![Frozen Lake](docs/lake.jpg) |
| ![Desert of Kings](docs/desert.jpg) | ![Throne Hall](docs/hall.jpg) |

## Rules
Normal chess, including castling, en passant, promotion, checkmate and draws. The differences come from fights:
- The attacker gets 5% more health.
- If you fail to take a piece that is giving check, your king is still in check, and the other player may attack it. A king who wins that fight lives.
- After 40 seconds fire closes in, so fights end. If both fall at once, the defender keeps the square.

## The pieces
| Piece | Health | Weapon | Q | E |
|---|---|---|---|---|
| Pawn | 100 | Fists | Tackle | |
| Knight | 125 | War spear | Leap | Gallop |
| Bishop | 106 | Rifle, 5 shots | Mend | Smite |
| Rook | 205 | Siege hammer | Cannon | Fortress |
| Queen | 190 | Blade and pistol | Blink | Pistol |
| King | 190 | Greatsword | Decree | Last Stand |

Anyone with an empty gun, or whose weapon was knocked away, punches. Blocking just before a hit is a parry and disarms the attacker.

## Keys
WASD move, click attack, hold click or R heavy attack, F or two-finger click block, Space jump, Shift dodge, Q and E special moves, T view from above, M sound.

## For changing it
Source is in `web/`. `python3 build.py` packs it into the one file; `./build-app.sh` also makes the app (`app/main.swift`). Tests, all without a visible window: `tools/rules.test.js`, `tools/twin.test.js`, `tools/balance.sh`, `tools/click.py`, `tools/online.py`, `tools/speed.py`.

Players are introduced through free public message servers (contents are encrypted), then connect directly. Some networks block that, and the game then runs through the message server with a little more delay.

Outside material: three.js (MIT), sky and stone photographs from Poly Haven (CC0), human body from MakeHuman (CC0). Everything else is made by the code here.
