# Pen Fight

**Flick. Spin. Knock 'em off the desk.**

Pen Fight is a zero-build browser desk-flicking battle game inspired by classic tabletop pen fighting — rebuilt with custom 2D rigid-body physics, procedural Web Audio SFX & cozy looping music, a ranked trophy Arena, a big-board Training Ground, and 10 themed special events. It runs directly in any modern browser over `https://`, offline via `file://`, or inside Electron.

- **Play Online:** [https://maxmin100011-cmd.github.io/pen-fight/](https://maxmin100011-cmd.github.io/pen-fight/)
- **Source Repo:** [https://github.com/maxmin100011-cmd/pen-fight](https://github.com/maxmin100011-cmd/pen-fight)

---

## Table of Contents

- [Quick Start](#quick-start)
- [Controls & Shortcuts](#controls--shortcuts)
- [Core Rules & Scoring](#core-rules--scoring)
- [Game Modes](#game-modes)
  - [Classic Practice & Custom FFA](#classic-practice--custom-ffa)
  - [Training Ground](#training-ground)
  - [Ranked Arena](#ranked-arena)
- [All 10 Special Events](#all-10-special-events)
- [Power Orbs Reference](#power-orbs-reference)
- [Mobile & Touch Support](#mobile--touch-support)
- [Architecture & Project Structure](#architecture--project-structure)
- [Local Storage & Privacy](#local-storage--privacy)
- [Developer Guide](#developer-guide)
- [Troubleshooting & FAQ](#troubleshooting--faq)

---

## Quick Start

No bundler, no `npm install`, and no external runtime dependencies are required.

1. **Play on the web:** Open [https://maxmin100011-cmd.github.io/pen-fight/](https://maxmin100011-cmd.github.io/pen-fight/) (deployed automatically from `main` via GitHub Pages).
2. **Play offline locally (`file://`):** Clone or download this repository and double-click `index.html`. All stylesheets and scripts use plain relative paths and zero-build IIFEs, so ES module CORS restrictions never apply.
3. **Run in Electron:** Load `index.html` directly in a `BrowserWindow`. The logical stage is a fixed `1280×720` canvas that auto-scales to fit any viewport with device-pixel-ratio (`DPR`) crispness sync.

---

## Controls & Shortcuts

### Aiming & Flicking

| Input | Action | Details |
| :--- | :--- | :--- |
| **Mouse / Touch Drag** | Aim & Power | Click/touch near your active pen (hit radius `165px` mouse, `225px` touch/pen) and **drag back**. Release to flick (`16px` deadzone, `175px` max pull, `≥ 0.06` min power). |
| **Right-Click** / **Cancel** | Cancel Shot | Aborts the current drag without consuming a turn. On touch devices, a floating **✕ Cancel** button appears while dragging. |
| **Arrow Keys** / **`A`** **`D`** | Aim | Rotates your shot angle using the keyboard. |
| **Hold `Space`** | Charge & Release | Charges power while held; releasing launches the flick. Press `Esc` while charging to cancel. |
| **`Q`** / **`E`** / **Scroll** | Curve / Spin | Adjusts spin level from **`-5` to `+5`** to curve shots around hazards, posts, and rivals. Disabled while your pen is frozen. |
| **Mobile `−` / `+`** | Touch Spin | On-screen spin buttons in the bottom-left aim bar (shown on touch devices). |

### Mode-Specific Power Hotkeys

| Mode | Key | Power | Effect |
| :--- | :---: | :--- | :--- |
| **Hell Mode (1v5)** | `1` | **HEAVY** | Toggle `2.6×` mass pen for your flick. |
| **Hell Mode (1v5)** | `2` | **BOOST** | Toggle boost blast on impact. |
| **Titan Boss Fight** | `1` | **HEAVY** | `3.0×` mass crush. |
| **Titan Boss Fight** | `2` | **LONG** | `1.75×` long sweep (`1.35×` width, `1.6×` mass). |
| **Titan Boss Fight** | `3` | **BOOST** | Hyper boost blast hit. |
| **Titan Boss Fight** | `4` | **BREAKER** | Armor Piercer — shatters 1 Titan boss armor plate on hit. |
| **Titan Boss Fight** | `5` | **SHIELD** | Stasis ring-out shield protecting your pen. |

*(Titan Boss powers share a limited squad pool: **6** uses on Easy/Normal, **4** on Medium/Hard, **2** on Hard/Nightmare.)*

### Global Shortcuts

| Key | Action |
| :---: | :--- |
| **`R`** | Quick restart match (during play, pause, or game over) |
| **`M`** | Toggle Sound Effects (SFX) |
| **`N`** | Toggle Cozy Background Music (BGM) |
| **`G`** | Toggle Spin & Spiral Guides *(Training Ground only)* |
| **`F11`** | Toggle Fullscreen |
| **`Esc`** | Close active modal → cancel keyboard charge → toggle Pause |

---

## Core Rules & Scoring

- **Standard Win (`+1.0 pt`):** Knock your opponent off the desk (or out the open top in *Paint Tank* / overboard on *Corsair's Galleon*) while staying in bounds.
- **Half-Point Double-KO (`+0.5 pt`):** If both pens ring out during the same turn, the player whose opponent fell **first** scores **+0.5 pt** (displayed as a half-filled score pip). Exact same-frame ties trigger a replay (`0 pts`).
- **Safe Opening Shield:** Protects players during opening turns from fluke instant KOs (golden dashed border on desks; locked top lid during Flicks 1–2 in *Paint Tank*). Can be toggled ON/OFF in Classic mode.
- **Turn Timer:** Enforced at **`8s`** in ranked **Arena**. In Classic and Events, choose **`8s`**, **`12s`**, or **`Off`** from the menu top bar. When time expires, your drag/charge is cancelled and your turn passes (`TIME'S UP!`). Disabled in Training Ground and while the Teacher is `WATCHING` in *Last Bench Heist*.

---

## Game Modes

The main menu has two top-level tabs: **`MULTI`** (side-by-side **Classic** & **Ranked Arena**) and **`EVENTS`** (10 special modes).

### Classic Practice & Custom FFA

Configure a custom tabletop match on the left side of `MULTI`:
- **Human Players:** `1` to `5` (hot-seat local multiplayer or solo target practice)
- **CPU Bots:** `0` to `4` (difficulty: `Easy`, `Medium`, `Hard`)
- **Practice Theme:** `Oak` (wooden desk), `Slate`, or `Grid` (graph paper)
- **Match Length:** First to `1`, `3`, `5`, or **`Endless`** (`0`)
- **Safe Opening:** `ON` or `OFF`

### Training Ground

Launch via **Training Ground** inside the Classic panel to practice on a big-board lab with no turn timer:
- **4 Drills:**
  - **🌀 Spin:** Curve shots around a central blocking post using `Q`/`E` or Scroll.
  - **⚡ Power:** Land inside the highlighted `30%`, `60%`, or `95%` target zones.
  - **🎯 Edge KO:** Knock dummy pen(s) off the edge while staying safely on the desk.
  - **🧪 Free:** Open sandbox with customizable props and optional CPU sparring.
- **4 Sparring CPU Levels:** `Beginner`, `Intermediate`, `Hard`, `Nightmare` (or Solo / Dummy mode).
- **Toggleable Visual Aids (Hotkey `G`):** Spin & Spiral Guides, Ghost Trail (last shot), Distance Ruler & Zones.
- **Board Props:** Blocking Post, Crystal Bumpers, and `0–2` Dummies.

### Ranked Arena

First to **3 wins** with an enforced **`8s` turn timer**. Trophies, win streaks, and badges persist in `localStorage`.

#### 6 Ranked Arena Tiers

| Tier | Name | Trophy Range | Opponent (CPU) | Arena Theme | Win / Loss Stakes |
| :---: | :--- | :---: | :--- | :--- | :---: |
| 1 | 🪵 **Rookie Desk** | `0 – 99` | Rookie CPU (`easy`) | Classic Oak | `+30 / -10` |
| 2 | 📘 **Varsity Study** | `100 – 249` | Challenger CPU (`challenger`) | Graph Grid | `+30 / -15` |
| 3 | ❄️ **Cryo Outpost** | `250 – 449` | Skilled CPU (`medium`) | Interstellar Ice | `+32 / -20` |
| 4 | 🌋 **Molten Forge** | `450 – 699` | Tactician CPU (`tactician`) | Hell Mode | `+35 / -25` |
| 5 | 🕳️ **Void Coliseum** | `700 – 999` | Master CPU (`hard`) | Black Hole | `+38 / -28` |
| 6 | 👑 **Grand Champion Hall** | `1000+` | Grandmaster CPU (`pro`) | Titan Hall | `+40 / -30` |

#### 11 Unlockable Badges

Earned badges appear as icons in the menu top bar (double-tap/hover to inspect their requirement):

| Icon | Badge | Requirement |
| :---: | :--- | :--- |
| 🎯 | **First Blood** | Win 1 Arena match |
| 🥉 | **Bronze Flicker** | Reach `100` trophies |
| 🥈 | **Frost Striker** | Reach `250` trophies |
| 🔥 | **Magma Contender** | Reach `450` trophies |
| 🕳️ | **Void Master** | Reach `700` trophies |
| 👑 | **Grand Pen Champion** | Reach `1000` trophies |
| ⚡ | **Hot Streak** | 3-win streak |
| 🔥 | **Unstoppable** | 5-win streak |
| 🧹 | **Clean Sweep** | Win `3–0` |
| 💥 | **Heavy Hitter** | Land a `90%+` smash |
| 🌀 | **Spin Artist** | Win a round using `±4` or `±5` spin |

---

## All 10 Special Events

Select any event in the **`EVENTS`** tab to preview its spotlight, rules, and setup options:

| Event | ID | Format / Players | Signature Mechanics |
| :--- | :--- | :--- | :--- |
| ❄️ **Interstellar Ice** | `frozen` | 1v1 vs CPU or 2P | Low-friction cosmic ice glide, crystal bumpers, solar wind, fracturing ice cracks, and power orbs (`cryo`, `meteor`, `nova`, `shield`). |
| 🔥 **Hell Mode Gauntlet** | `hell` | 1 vs 5 CPUs | Large volcanic arena against a 5-CPU swarm. Toggle `1` **Heavy** & `2` **Boost**; collect soul embers & orbs (`skip`, `magTip`, `magTail`, `giant`, `cryo`, `shield`). Grand fireworks on victory! |
| 🕳️ **Black Hole Singularity** | `blackhole` | 1v1 vs CPU or 2P | Growing central singularity with orbital pull, wormhole portals (`A ↔ B`), twin micro-hole, horizon slingshots, and orbs (`whitehole`, `orbitlock`, `nova`, `shield`). |
| 🌋 **Shrinking Lava Desk** | `lava` | 1v1 vs CPU or 2P | Outer borders telegraph and melt into magma every cycle; dodge magma geysers, bank off basalt pillars, and grab `cooldown`, `anchor`, `surge`, and `shield` orbs. |
| 🛡️ **Titan Boss Fight** | `titan` | 1P, 2P, or 3P Co-Op | Battle a giant 3-armor-plate Colossus using 5 squad powers (`1–5`) and shared charges (`6` / `4` / `2`). Expose and hit the Weak-Point Core; orbs: `breaker`, `meteor`, `shield`, `cryo`. |
| ⚽ **Pen Football** | `football` | `1v1`, `2v1`, `2v2` | Flick the ball to score goals! Assign each Blue/Red team slot to **Friend** or **CPU**. Orbs: `meteor`, `giant`, `cryo`, `magTip`. |
| 🕵️ **Last Bench Heist** | `heist` | Solo vs CPU | Stealth desk fight (`src/modes/heist.js`): the Teacher cycles `WRITING` (3–6s, faster as noise climbs) → `WARNING` (0.8s) → `WATCHING` (1.5–2.5s). Keep Noise (`0–100`) low; **3 strikes** loses! |
| 🎅 **Santa's Rooftop Mayhem** | `rooftop` | 3-Act Adventure | Christmas adventure (`src/modes/rooftop.js`) with wind (`CALM` / `GUST` / `HOWL` / `SQUALL`), sleigh gift drops & TNT coal, and dual chimney warps: **Act I** *Frosty Gables* (Snowman Brawler) → **Act II** *Clocktower Blizzard* (Reindeer Dasher) → **Act III** *Midnight Belltower* (Krampus Hijacker). |
| 🎨 **Paint Tank** | `painttank` | 3-Act Side-View | Liquid-tank adventure (`src/modes/painttank.js`): Round brush (player) vs Flat brush (CPU). Top lid locks for Flicks 1–2; rising tide begins Flick 3+; paint mixes charge updrafts & Chroma Geysers. **Act I** *Pastel Basin* (Mint Roller) → **Act II** *Acrylic Vortex* (Violet Scraper) → **Act III** *Masterpiece Spill* (Obsidian Palette). |
| 🏴‍☠️ **Corsair's Galleon** | `pirates` | Sea Arena | Mirrored-hyperbola ship deck (`src/modes/pirates.js`) pitching on ocean waves with escalating weather (`Caribbean Breeze` → `Rolling Swell` → `Maelstrom Storm`), anchor grapple, broadside cannons, cursed gold doubloons, and Kraken tentacle swipes. |

---

## Power Orbs Reference

Implemented in `src/app/effects.js` and assigned per event via `App.cfg.EVENT_ORB_POOLS` in `src/app/state.js`:

| Orb Type | Callout | Effect | Appears In |
| :--- | :--- | :--- | :--- |
| `cryo` | `CRYO FREEZE!` | Freezes opponent(s) for 1 turn (radius `340px` in Hell Mode; skips teammates in Football). | Frozen, Hell, Titan, Football |
| `meteor` | `METEOR BOOST!` | Boosts inertia (`1.65×`) and velocity (`1.32×`). | Frozen, Titan, Football |
| `surge` | `MAGMA SURGE!` | Same high-inertia burst effect as `meteor` with volcanic styling. | Lava |
| `nova` | `GRAVITY NOVA!` | Triggers a radial knockback blast (`320px` radius, `460` max impulse). | Frozen, Black Hole |
| `shield` | `STASIS SHIELD!` | Grants ring-out stasis shield protection. | Frozen, Hell, Black Hole, Lava, Titan |
| `skip` | `TIME SKIP!` | Skips the next CPU wave in Hell Mode (extra turn for Player 1); speed boost otherwise. | Hell |
| `magTip` | `MAGNETIC TIP!` | Magnetizes your pen tip for 2 turns. | Hell, Football |
| `magTail` | `MAGNETIC TAIL!` | Magnetizes your pen tail for 2 turns. | Hell |
| `giant` | `TITAN GIANT!` | Enlarges pen (`1.6×` length, `1.35×` width, `1.5×` mass or `2.6×` if Heavy) for 2 turns. | Hell, Football |
| `whitehole` | `WHITE HOLE FLIP!` | Reverses the Black Hole into a repelling White Hole for 2 turns + radial blast (`360px`). | Black Hole |
| `orbitlock` | `ORBIT LOCK!` | Stabilizes your pen against orbital pull for 2 turns. | Black Hole |
| `cooldown` | `LAVA COOLED!` | Delays the next lava shrink cycle by `+2` turns. | Lava |
| `anchor` | `ANCHOR GRIP!` | Grants high surface grip for 2 turns. | Lava |
| `breaker` | `ARMOR BREAKER!` | Arms your pen to shatter 1 Titan boss armor plate on hit. | Titan |

---

## Mobile & Touch Support

- **Automatic detection:** `src/app/state.js` checks `(pointer: coarse)` / touch capability and adds `body.is-touch` to activate touch-tuned styles in `styles/05-mobile.css`.
- **Larger drag target:** Touch/stylus pen grab radius increases from `165px` to `225px`.
- **Touch controls:** Dedicated **− / +** spin buttons and floating **✕ Cancel** button while aiming.
- **Portrait rotate prompt:** Phones held vertically see a *Rotate for Best Play* overlay with a **Play Anyway** dismiss button.
- **Haptics:** Subtle vibration feedback on flicks and spin ticks when supported by the browser.

---

## Architecture & Project Structure

Pen Fight uses a **zero-build layered IIFE architecture** attached to `window.PenFight`, keeping everything working identically over `https://`, `file://`, and Electron.

### Dependency & Load Order

```mermaid
flowchart LR
  HTML["index.html"] --> CSS["styles/ (01-base → 05-mobile)"]
  HTML --> CORE["src/core/ (physics, audio, particles)"]
  CORE --> ENG["src/engine/ (cpu)"]
  ENG --> REN["src/render/ (palettes → floors → desks → entities → renderer)"]
  REN --> MODES["src/modes/ (heist, rooftop, painttank, pirates, training)"]
  MODES --> APP["src/app/ (state → helpers → hud → effects → match → input → loop → menu → main)"]
```

### Directory Tree (29 Files)

```text
pen-fight/
├── index.html                  # Shell markup, HUD, modals, and strict <link>/<script defer> order
├── styles/
│   ├── 01-base.css             # Tokens, reset, #stage/#game-canvas layout, shared buttons
│   ├── 02-hud.css              # Top HUD, score pips, heist/rooftop/event meters, aim & power bars
│   ├── 03-menus.css            # Overlays, modals, uniform menu shell, Multi split, Events browser
│   ├── 04-arena.css            # Arena hub panel, badges, toasts, deduplicated Training Ground modal
│   └── 05-mobile.css           # Cancel aim, spin -/+, portrait rotate prompt, touch media queries
└── src/
    ├── core/
    │   ├── physics.js          # Desk geometry, collisions, friction, inertia & flick physics
    │   ├── audio.js            # Procedural Web Audio SFX & cozy looping background music
    │   └── particles.js        # Cosmic bursts, sparks, callouts & FX emitter
    ├── engine/
    │   └── cpu.js              # AI shot planning for standard, Football & Paint Tank modes
    ├── render/
    │   ├── palettes.js         # Palettes, starfield/snow/village constants & helpers (PenFight._Render)
    │   ├── floors.js           # Floor, space, ocean & background renderers
    │   ├── desks.js            # Desk, arena, ship deck & paint-tank glass renderers
    │   ├── entities.js         # Pens, brushes, balls, orbs, hazards, overlays, aim & turn timer
    │   └── renderer.js         # renderFrame() orchestrator & PenFight.Renderer public API
    ├── modes/
    │   ├── heist.js            # Last Bench Heist logic (teacher cycle, noise, strikes)
    │   ├── rooftop.js          # Santa's Rooftop Mayhem (3 acts, wind, sleigh gifts, chimneys)
    │   ├── painttank.js        # Paint Tank (3 acts, rising tide, paint mixing, lid lock)
    │   ├── pirates.js          # Corsair's Galleon (weather, tilt, cannons, coins, Kraken)
    │   └── training.js         # Big-Board Training Ground (4 drills, 4 CPU levels, guides)
    └── app/
        ├── state.js            # PenFight.App context, DOM cache, cfg tables, save/load, mutable state
        ├── helpers.js          # Mode/event predicates, fighter queries, DPR scaling, fullscreen
        ├── hud.js              # HUD, audio toggles, score pips & mode meter synchronization
        ├── effects.js          # Orbs, wormholes, radial blasts & Titan boss armor damage
        ├── match.js            # Arena setup, pen spawning, round/match lifecycle, pause & finish
        ├── input.js            # Aim drag, power/titan toggles, flicks & input listeners
        ├── loop.js             # Camera, slow-mo, game loop & all per-mode resolution handlers
        ├── menu.js             # Menu tabs, Arena hub, badges, Training modal & button wiring
        └── main.js             # Thin boot entry point (binds events, initial fit, starts RAF loop)
```

### Public `window.PenFight` Modules

| Namespace | Source File(s) | Exports |
| :--- | :--- | :---: |
| `PenFight.Physics` | `src/core/physics.js` | 25 |
| `PenFight.Audio` | `src/core/audio.js` | 40 |
| `PenFight.Particles` | `src/core/particles.js` | 1 |
| `PenFight.CPU` | `src/engine/cpu.js` | 3 |
| `PenFight.Renderer` | `src/render/renderer.js` (+ `_Render` internals: 58) | 7 |
| `PenFight.Heist` | `src/modes/heist.js` | 19 |
| `PenFight.Rooftop` | `src/modes/rooftop.js` | 22 |
| `PenFight.PaintTank` | `src/modes/painttank.js` | 19 |
| `PenFight.Pirates` | `src/modes/pirates.js` | 11 |
| `PenFight.Training` | `src/modes/training.js` | 17 |
| `PenFight.App` | `src/app/*.js` (internal shared app context) | 130 |

### Strict Load Order (`index.html`)

**Stylesheets (cascade-sensitive):**
`01-base.css` → `02-hud.css` → `03-menus.css` → `04-arena.css` → `05-mobile.css`

**Scripts (`defer`):**
1. Core: `physics.js` → `audio.js` → `particles.js`
2. Engine: `cpu.js`
3. Render: `palettes.js` → `floors.js` → `desks.js` → `entities.js` → `renderer.js`
4. Modes: `heist.js` → `rooftop.js` → `painttank.js` → `pirates.js` → `training.js`
5. App: `state.js` → `helpers.js` → `hud.js` → `effects.js` → `match.js` → `input.js` → `loop.js` → `menu.js` → `main.js`

---

## Local Storage & Privacy

Pen Fight runs 100% client-side with zero backend or analytics. Three `localStorage` keys store your preferences and progress:

| Key | Source | Purpose |
| :--- | :--- | :--- |
| `penfight_arena_v1` | `src/app/state.js` | JSON object with `trophies`, `bestTrophies`, `wins`, `losses`, `streak`, and `badges`. |
| `penfight_sfx_muted` | `src/core/audio.js` | Saved boolean mute state for Sound Effects (`M`). |
| `penfight_bgm_muted` | `src/core/audio.js` | Saved boolean mute state for background music (`N`). |

To reset Ranked Arena trophies and badges, click the reset icon in the Arena panel header (or clear `penfight_arena_v1` in your browser DevTools).

---

## Developer Guide

### Working Rules for `src/app/` and `src/render/`

- Keep every script wrapped in the zero-build IIFE pattern:
  ```js
  (function (global) {
    "use strict";
    const PenFight = (global.PenFight = global.PenFight || {});
    const App = (PenFight.App = PenFight.App || {});
    // Read/write shared state via App.state, App.els, App.cfg
    // Export functions onto App and invoke cross-file calls via App.<fn>(...)
  })(window);
  ```
- **Never** destructure mutable primitives from `App` at module load time — always access `App.state.*`, `App.activePointerId`, `App.arenaProfile`, etc. directly so modules stay synchronized.
- For render helpers in `src/render/`, attach and call shared helpers through `PenFight._Render` (`R.<fn>`).
- Keep the CSS `<link>` order intact (`01-base.css` → `05-mobile.css`), since `03-menus.css` and `04-arena.css` intentionally preserve final cascade overrides.

### Quick Syntax Check (PowerShell)

If Node.js is installed, check every JS module before committing:

```powershell
Get-ChildItem -Path src -Recurse -Filter *.js | ForEach-Object {
  node --check $_.FullName
  if ($LASTEXITCODE -ne 0) { throw "Syntax error in $($_.FullName)" }
}
```

### Adding a New Event / Mode (Checklist)

1. Create a self-contained IIFE module at `src/modes/<name>.js` exporting `PenFight.<Name>`.
2. Add its `<script defer src="src/modes/<name>.js"></script>` tag in `index.html` **before** `src/app/state.js`.
3. Register its orb pool (if any) and spotlight metadata inside `App.cfg.EVENT_ORB_POOLS` and `App.cfg.EVENT_SPOTLIGHTS` in `src/app/state.js`.
4. Add the event row button in `index.html` under `#event-selector`.
5. Wire its predicate in `src/app/helpers.js`, setup/spawn in `src/app/match.js`, render hooks in `src/render/`, and turn resolution in `src/app/loop.js`.
6. Update `styles/02-hud.css` or `styles/03-menus.css` if the mode introduces custom HUD pills or spotlight accents.

### Deployment

GitHub Pages is configured to build and deploy directly from the **`main`** branch root (`/`). Any push or merge to `main` automatically triggers the `pages build and deployment` GitHub Action and updates [https://maxmin100011-cmd.github.io/pen-fight/](https://maxmin100011-cmd.github.io/pen-fight/).

---

## Troubleshooting & FAQ

- **Why is there no sound at launch?**
  Modern browsers block Web Audio until the first user gesture. Click anywhere, drag a pen, or press any key to trigger `Audio.unlock()`.
- **Why did my Ranked Arena trophies disappear when opening a different URL?**
  `localStorage` is scoped per origin. Progress saved on `https://maxmin100011-cmd.github.io/pen-fight/` is separate from local `file://` opens or different browsers.
- **How do I play comfortably on a phone?**
  Rotate your phone to landscape for the full `1280×720` desk view, or tap **Play Anyway** on the rotate overlay. Use the on-screen **− / +** buttons for spin and **✕ Cancel** if you change your mind mid-drag.
- **Do I need Node.js to play or edit the game?**
  No — you only need a browser to play and a text editor to edit. Node.js is only useful for optional `node --check` syntax validation.
