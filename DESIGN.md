# AI Study Tutor — Design System (DESIGN.md)

Grounded in `/impeccable`, `/unslop`, `/taste-skill`, and `/ui-ux-pro-max`.

## 1. Visual Philosophy
- **Calm, distraction-free academic workspace** for 5–30 friends.
- **Zero AI-slop:** No purple/blue gradients, no neon borders, no glowing badges, no emoji clutter, no fake demo KPIs.
- **Eye-friendly surfaces:** Warm Archival Paper in light mode; True Matte Black (zero blue-slate cast) in dark mode.

## 2. Color Tokens
| Role | Light (Archival Paper) | Dark (Matte Black) |
| :--- | :--- | :--- |
| Canvas | `#F7F3EB` | `#111110` |
| Surface (Cards) | `#FAF6EE` | `#1A1A18` |
| Recessed (Panels / Inputs) | `#F2ECE0` | `#141412` |
| Subtle Border | `#E2D9C8` | `#2A2A26` |
| Primary Ink | `#1F1E1B` | `#EDEAE2` |
| Muted Ink | `#635E54` | `#9E998E` |
| Primary Accent (Steel Indigo) | `#3E4C6B` | `#6F82AD` |
| Semantic Sage (Verified / Good) | `#3B6B5C` | `#5B9A86` |
| Semantic Ochre (Alert / Due) | `#BA7D42` | `#D49A5E` |

## 3. Typography & Rhythm
- **Headings:** `Playfair Display` (editorial clarity, sentence case)
- **UI & Body:** `Sora` (weights `400` and `500` only; `tabular-nums` for all counters and metrics)
- **Code & Math Metadata:** `IBM Plex Mono`
- **Spacing Scale:** Strictly multiples of `4px` (`4, 8, 12, 16, 20, 24, 32, 40, 48`)
- **Nested Radii:** Outer container `12px`, `4px` padding → inner control `8px`

## 4. Mandatory States
Every route must ship with:
1. Skeleton loader (no abrupt layout shift)
2. Actionable empty state (explaining the next step, zero fake numbers)
3. Inline retryable error state (human-readable, no stack traces)
4. Full keyboard navigation and WCAG >= 4.5:1 contrast
