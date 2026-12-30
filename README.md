<p align="center">
  <img src="screenshots/banner.svg" alt="Citadel Tide — 3D Island Tower Defense PWA" width="100%" />
</p>

<p align="center">
  <a href="https://nityant-singhal.github.io/citadel-tide/"><img src="https://img.shields.io/badge/▶_Play_Live-F59E0B?style=for-the-badge&logoColor=0F172A" alt="Play Live" /></a>
  <img src="https://img.shields.io/badge/3_Islands_•_Endless-082F49?style=for-the-badge" alt="3 Islands" />
  <img src="https://img.shields.io/badge/6_Branching_Towers-082F49?style=for-the-badge" alt="6 Branching Towers" />
  <img src="https://img.shields.io/badge/Three.js_•_GLSL_Ocean-082F49?style=for-the-badge" alt="Three.js GLSL" />
</p>

<p align="center">
  A sunlit, zero-paywall <strong>3D Island Tower Defense PWA</strong> built with <strong>Three.js, custom GLSL ocean &amp; sky shaders, TypeScript, and Web Audio API</strong> — zero external textures, models, or audio assets.
</p>

---

## Gallery

<p align="center">
  <img src="screenshots/citadel-home.png" alt="Citadel Tide — 3D Island Selector Title Screen" width="96%" />
  <br/><sub><strong>Island Selector</strong> · Harbor Arch, Twin Bridges &amp; Caldera Spiral over GLSL ocean water</sub>
</p>

<table>
  <tr>
    <td width="50%" align="center">
      <img src="screenshots/citadel-harbor.png" alt="Citadel Tide — Harbor Arch Active Gameplay" width="100%" />
      <br/><sub><strong>Harbor Arch</strong> · Frost Obelisk inspector, Sun Prism &amp; spell bar</sub>
    </td>
    <td width="50%" align="center">
      <img src="screenshots/citadel-caldera.png" alt="Citadel Tide — Caldera Spiral Golden Sunset Island" width="100%" />
      <br/><sub><strong>Caldera Spiral</strong> · Golden-sunset volcanic ring citadel &amp; GLSL ocean</sub>
    </td>
  </tr>
</table>

---

## Highlights

- **Custom GLSL Ocean &amp; Sky** — Multi-wave vertex displacement, sparkling specular sun glints, animated shoreline foam, and dynamic midday → golden hour → twilight storm skies on boss waves.
- **3 Handcrafted Islands** *(3-star mastery + Endless)* — **Harbor Arch** (15 waves), **Twin Bridges** (18 waves, dual-front), and **Caldera Spiral** (20 waves, volcanic sunset).
- **6 Branching Tier-3 Towers** — *Ballista Spire* (`Z`), *Mortar Keep* (`X`), *Frost Obelisk* (`C`), *Arc Tesla* (`V`), *Sun Prism* (`B`), and *War Beacon* (`N`) with `First / Last / Strong / Close` targeting and 75% refund.
- **9 Enemies, 3 Bosses &amp; 2 Hero Spells** — *Dreadnought Ram*, *Storm Leviathan*, and *Titan Galleon*, plus **Meteor Volley** (`1`) and **Aegis Freeze** (`2`).
- **Offline-Ready PWA &amp; Web Audio** — Synthesized SFX, ocean-breeze ambience, service worker auto-updates, and local star/score persistence.

---

## Controls

- **Left-click**: Select build pad / inspect tower / target Meteor Volley
- **Drag / `WASD` / Arrows**: Pan camera · **Right-drag / `Q` `E`**: Rotate · **Scroll / `R`**: Zoom / Reset
- **Hotkeys**: `Z X C V B N` build · `1` `2` spells · `T` target · `U` upgrade · `Delete` sell · `Space` early wave · `Tab` speed (`1x/2x/3x`) · `P` pause · `M` mute

```bash
npm install
npm test
npm run build
npm run verify
```

<p align="center"><sub>Built by <strong>Nityant Singhal</strong> — © 2026 All Rights Reserved.</sub></p>
