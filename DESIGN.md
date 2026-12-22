# Design System — Assistive AI Platform

**Visual World:** Daylight Wayfinding Signal
Inspired by Swiss/London/Tokyo public transit signage, tactile paving cues, and Braille Institute low-vision typography. Built to project sharply in brightly lit viva rooms, read effortlessly outdoors in daylight, and flip to true WCAG AAA dark high-contrast (`H`) on demand.

---

## Color Strategy — Committed

Structural transit-cobalt owns headers, active navigation, and primary action bands; warm daylight enamel holds content surfaces; signal yellow serves strictly for active route markers, tactile focus rings, and hardware keycaps.

| Token | Default (Daylight) | High Contrast (`.high-contrast`) | Role |
|---|---|---|---|
| `--bg-primary` | `#F3F4F0` | `#000000` | Main canvas (matte daylight enamel) |
| `--bg-secondary` | `#E7E9E3` | `#0A0A0A` | Secondary band / recessed area |
| `--bg-tertiary` | `#F9FAF8` | `#000000` | Inset readout / list row surface |
| `--bg-card` | `#FFFFFF` | `#000000` | Signage plate surface |
| `--border-subtle` | `#D4D8D1` | `#FFFFFF` | Hairline plate dividers |
| `--border-default` | `#B8BEC7` | `#FFFFFF` | Standard control borders |
| `--border-strong` | `#111316` | `#FFE500` | Architectural frame / major section rules |
| `--text-primary` | `#111316` | `#FFFFFF` | Primary ink (17:1 on white) |
| `--text-secondary` | `#37404C` | `#FFFFFF` | Body copy (8.9:1 on white) |
| `--text-muted` | `#56606E` | `#E6E6E6` | Meta labels (5.7:1 on white) |
| `--color-cobalt` | `#0E3A8A` | `#FFE500` | Structural band, primary buttons, active tabs |
| `--color-cobalt-ink` | `#FFFFFF` | `#000000` | Ink on cobalt surfaces (10.6:1 default) |
| `--color-signal` | `#FFD000` | `#FFE500` | Active markers, focus halo, tactile keycaps |
| `--color-signal-ink` | `#111316` | `#000000` | Ink on signal yellow (14.3:1) |
| `--status-success` | `#0B6B3A` | `#6EFFA8` | Clear path (3m+) / Live status |
| `--status-warning` | `#8F4700` | `#FFE500` | Nearby (1.5–3m) / Degraded fallback |
| `--status-danger` | `#B42318` | `#FF7B72` | Proximity alert (<1.5m) / Error |

---

## Typography (Self-Hosted via `@fontsource`, Offline-First)

- **Display (`--font-display`):** **Archivo** (`600`, `700`, `800`) — tight neo-grotesque signage lettering (`-0.03em` on hero H1).
- **Body & UI (`--font-sans`):** **Atkinson Hyperlegible** (`400`, `700`) — created by the Braille Institute for distinct character recognition (`I`, `l`, `1`, `O`, `0`).
- **Measurements & Code (`--font-mono`):** **JetBrains Mono** (`500`, `600`) — strictly for live numbers (`FPS`, `ms`, `2.1 m`, `94%`), coordinates, keycaps, and API JSON schemas.

---

## Structural Rules & Anti-Patterns Refused

- **No eyebrows / kickers** above headings.
- **No gradient text**, **no glowing halos**, **no blurred background blobs**.
- **No fake decorative hero cards** — `/` opens with a real interactive Wayfinding Guidance Board powered by browser `speechSynthesis`.
- **Single `<main>` landmark** per page; double-ring keyboard focus indicator (`cobalt` + `signal` yellow); touch targets `≥ 40–52px`.
- **Always-visible actions** — `Speak` and `Copy` controls never hide behind hover-only opacity.

---

## Core Signature Patterns

1. **Cobalt Structural Header + 4px Signal Strip:** Every page opens with `.cobalt-band` + `.signal-strip` for instant orientation.
2. **3-Zone Spatial Guidance Strip:** Left / Ahead / Right color-coded proximity bands (`Clear`, `Near`, `Alert`) paired with directional arrows.
3. **Interactive Scenario Guidance Board (`/`):** Clickable Crosswalk / Corridor / Door Sign tabs demonstrating real bounding boxes, OCR tags, and spoken Web Speech TTS.
4. **Transit-Line Route Map (`/`):** Continuous horizontal cobalt rail joining Capture → Parallel Inference → Spatial & Safety → Priority Audio.
5. **Architectural Specification Ledger (`/`):** Clean hairline-divided rows for capabilities instead of equal-height icon card grids.
6. **Tactile Keycaps:** `kbd-cap` chips matching real `/app` shortcuts (`D`, `O`, `R`, `Space`, `M`, `H`, `?`, `Esc`).
