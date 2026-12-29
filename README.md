# Citadel Tide

> A sunlit, zero-paywall 3D Island Tower Defense PWA built with **Three.js**, **Custom GLSL Shaders**, **TypeScript**, and **Web Audio API** — zero external textures, models, or audio assets.

**Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.**

## Features

- **Custom GLSL Ocean & Sky Shaders**: Multi-wave vertex displacement, sparkling specular sun glints, depth-based turquoise→cerulean water gradient, analytic animated shoreline foam hugging every island lobe, and a dynamic sky dome that shifts from crisp midday → golden hour → twilight storm on boss waves.
- **3 Handcrafted Island Maps** (with 3-star mastery & Endless mode):
  1. **Harbor Arch** — Sunlit S-curve limestone bay (10 build pads, 15 waves + Endless)
  2. **Twin Bridges** — Dual-front converging sea fortress (12 build pads, 18 waves + Endless)
  3. **Caldera Spiral** — Golden sunset volcanic ring citadel (12 build pads, 20 waves + Endless)
- **6 Distinct Upgradeable 3D Towers** (Tier 1 → Tier 2 → **branching Tier 3-A or Tier 3-B**, 75% sell refund, `First / Last / Strong / Close` targeting):
  - **Ballista Spire** (`Z`): Rapid bolts → *Sniper Rail* / *Volley Nest*
  - **Mortar Keep** (`X`): Lobbed splash shells → *Cluster Bomb* / *Siege Igniter*
  - **Frost Obelisk** (`C`): Slowing cryo pulses → *Permafrost* / *Shatter Lance*
  - **Arc Tesla** (`V`): Chain lightning arcs → *Tempest Coil* / *Overload Spire*
  - **Sun Prism** (`B`): Ramping solar beam → *Twin Helios* / *Solar Flare*
  - **War Beacon** (`N`): Buff aura & wave gold → *Command Citadel* / *Royal Mint*
- **9 Enemy Types + 3 Armored Bosses**: Scout Raider, Swift Corsair, Iron Shielder, Wave Runner, Frost Brute (frost immune), Healer Banner, Swarm Sapper (splits on death), Sky Skiff (flying), Siege Golem, plus **Dreadnought Ram**, **Storm Leviathan**, and **Titan Galleon**.
- **2 Active Hero Spells**:
  - **Meteor Volley** (`1`): Calls 5 blazing meteors on the target zone with shockwaves & embers.
  - **Aegis Freeze** (`2`): Global blizzard freezing every enemy for 3.5s + light chill damage.
- **Synthesized Web Audio API**: Crisp ballista twangs, mortar booms, cryo chimes, lightning crackles, war horns, coin clinks, victory fanfare, and gentle ocean-breeze ambience.
- **Offline-ready PWA**: Service worker auto-updates, zero external assets, local star/score persistence.

## Controls

- **Left-click**: Select build pad / inspect tower / target Meteor Volley
- **Left-drag / `WASD` / Arrows**: Pan camera
- **Right-drag / Middle-drag / `Q` `E`**: Rotate & tilt camera
- **Scroll / Pinch**: Zoom camera (`R` resets view)
- **Hotkeys**: `Z X C V B N` build towers · `1` `2` cast spells · `T` cycle targeting · `U` upgrade T1→T2 · `Delete` sell · `Space` early wave call / resume · `Tab` speed (`1x/2x/3x`) · `P` pause · `M` mute

## Architecture

- `src/sim/` — 100% pure, DOM-free fixed-timestep (`1/60` Hz) simulation engine, seeded Mulberry32 PRNG, catalog & wave generator
- `src/render/` — Custom GLSL water/sky/beam shaders, procedural canvas PBR textures, stylized low-poly 3D mesh builders, Three.js scene controller & pooled VFX
- `src/audio/` — Synthesized Web Audio SFX & ocean breeze ambience
- `src/ui/` — Frosted-glass Mediterranean HUD, custom inline SVG icons, safe `localStorage` persistence
- `tests/` — Deterministic Vitest simulation suite & production bundle verifier

## Development & Verification

```bash
npm install
npm test
npm run build
npm run verify
```
