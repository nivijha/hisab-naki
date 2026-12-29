# HisabNaki Design System

Global source of truth for the HisabNaki marketing site + dashboard.

## Product
Voice-first digital ledger for small Indian shopkeepers. Users speak transactions in Hindi/English; app interprets intent via Gemini and records to a deterministic PostgreSQL ledger.

## Tone
Premium, editorial, minimal, confident, clean, technically sophisticated. Not corporate. Not generic.

## Brand Color Palette (Strict)

| Token | Hex | Usage | Distribution |
|-------|-----|-------|--------------|
| `--color-primary` / `forest` | `#243B83` | Deep Cobalt Blue — hero bg, nav/header, sidebar, footer, primary buttons, dark sections, primary surfaces | 60% |
| `--color-background` / `beige` | `#F8F5EA` | Warm Background — page bg, alternating sections, cards, breathing room | 30% |
| `--color-accent` / `purple` | `#F2C94C` | Butter Yellow — primary CTAs (secondary buttons), highlights, active nav, badges, mic button, interactive icons | 10% |

Supporting tonal variations:
- Deep Cobalt dark: `#172554` — pressed states, subtle depth, primary text
- Royal Blue: `#4169C9` — hover states, hover accent
- Warm Background dark: `#E5E1D5` — borders on warm background
- Light Yellow: `#FFF4CC` — subtle accent surface
- Light Blue: `#E8EEFF` — table headers, subtle panel backgrounds

Text contrast rules:
- On cobalt: use cream `#F8F5EA` or white `#FFFFFF`
- On warm background: use cobalt `#243B83`
- On butter yellow: use deep cobalt `#172554`

Supporting colours:
- Background: `#F8F5EA`
- Surface / Cards: `#FFFFFF`
- Light Blue: `#E8EEFF`
- Light Yellow: `#FFF4CC`
- Border: `#E5E1D5`

Text colours:
- Primary Text: `#172554`
- Secondary Text: `#64748B`
- Muted Text: `#94A3B8`
- White Text: `#FFFFFF`

Status colours (semantic — preserved):
- Success: `#16845B`
- Error: `#DC4545`
- Warning: `#E9A23B`
- Information: `#4169C9`

Tailwind mapping:
- `bg-forest` / `text-forest` → `#243B83` (Deep Cobalt Blue)
- `bg-beige` / `text-beige` → `#F8F5EA` (Warm Background) — text-on-dark uses `text-white`
- `bg-purple` / `text-purple` → `#F2C94C` (Butter Yellow)
- `hover:bg-forest-light` → `#4169C9` (Royal Blue)
- `hover:bg-purple-dark` → `#4169C9` (Royal Blue)
- `text-forest-dark` → `#172554` (Deep Cobalt text on yellow)
- `border-forest/*` → cobalt-tinted borders
- `bg-success` → `#16845B`, `bg-error` → `#DC4545`, `bg-warning` → `#E9A23B`, `bg-info` → `#4169C9`

## Typography
Font: **Inter** (via `next/font/google`), weights 400/500/600/700.

| Role | Size | Weight | Line-height | Use |
|------|------|--------|-------------|-----|
| Hero | 56px (md 64px) | 700 | 1.1 | Landing hero headline |
| Section heading | 30px | 600 | 1.25 | Section titles |
| Subheading | 20px | 500 | 1.4 | Feature titles |
| Body | 16px | 400 | 1.6 | Paragraph copy |
| Small | 14px | 400 | 1.5 | Captions, helper text |
| Label | 12px | 600 | 1.4 | Form labels, badges |
| Mono (currency) | 14px | 500 | 1.2 | Numbers, amounts |

## Spacing
Unified spacing scale:
- Small: 8px
- Component: 16px
- Element: 24px
- Card: 32px
- Section: 80–112px

Sections: `py-[112px]` desktop, `py-20` mobile. Page gutters: `px-4` mobile, `px-8` tablet+.

## Border Radius
- sm: 8px — buttons, chips, small controls
- md: 14px — cards, inputs, standard surfaces
- lg: 22px — section cards, prominent surfaces
- xl: 28px — hero product mockups, key focal elements

## Shadows
- `shadow-soft`: `0 18px 45px rgba(24, 61, 50, 0.10)` — cards on beige
- `shadow-forest`: `0 20px 50px rgba(24, 61, 50, 0.18)` — elevated forest surfaces
- No gradients. No glassmorphism.

## Borders
`1px solid rgba(24, 61, 50, 0.14)` on forest cards; `1px solid #E5D9C2` on beige/white cards. Consistent across themes.

## Iconography
`lucide-react` only. One icon family. Stroke width consistent (2px). No emojis as structural icons.

## Touch Targets
Minimum 44×44px. Expand hit area via padding on small icons.

## Motion
- Duration: 150–300ms micro-interactions; ≤400ms page/section transitions
- Easing: ease-out enter, ease-in exit; spring for natural feel
- Button press: scale 0.95–0.97 on active; purple background on press
- Card hover: lift `-2px`, subtle shadow increase
- Reveals: fade + slight upward translate (framer-motion), respect `prefers-reduced-motion`
- Modal/sheet: scale + fade from trigger

## Layout
- Max container width: 1200px
- Mobile-first breakpoints: 640 / 768 / 1024 / 1280 / 1440
- No horizontal scroll. Safe-area padding for fixed bars.
- Line length: 60–75 chars desktop; 35–60 mobile.

## Accessibility
- Visible focus rings (2–4px)
- `aria-label` on icon-only buttons
- Semantic HTML (`<main>`, `<nav>`, `<section>`, `<h1>` hierarchy)
- 4.5:1 contrast minimum for body text
- `prefers-reduced-motion` respected

## Anti-Patterns (avoid)
- Emoji as icons
- Raw hex in components (use tokens/Tailwind config)
- Purple, blue gradients, neon green, random accent colors
- Generic AI website gradient backgrounds
- Coral overpowering navy and cream
- Alternating unrelated color themes
- Horizontal scroll on mobile
- Placeholder-only form labels
- Tiny tap targets (<44px)
- Excessive animation (>500ms or constant motion)
- Endless grids of identical cards
- Random floating decorative shapes
- Excessive rounded containers
- Unnecessary glassmorphism
- Repeated feature descriptions
