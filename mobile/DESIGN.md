# Khetyatra Mobile UI — Design System v3 "Sunlit Fields"

## Overview

A warm, editorial, agrarian-focused mobile design system for the Khetyatra farmstay platform. Built with accessibility, clarity, and distinctive identity as first-class concerns.

## Design Principles

1. **Warmth over Tech** — Earthy, botanical colors evoke trust and nature-connection
2. **Clarity over Decoration** — Every element serves information hierarchy
3. **Thumb-First** — All interactive elements reachable in bottom 30% of screen
4. **Accessibility Mandatory** — 5:1+ contrast, large touch targets (44-48dp), keyboard nav
5. **Distinctive, not Generic** — Fraunces serif headings + warm shadows differentiate from SaaS templates

## Color Palette

### Brand — Botanical Greens
- **Primary (600)**: `#18714A` — deep forest, safe/good state
- **Primary (700)**: `#125A3B` — darker variant for pressed states
- **Primary (500)**: `#248A5B` — lighter variant for backgrounds
- **Palette**: 50–900 stops for semantic usage

### Risk Levels (Always Color + Glyph + Text)
- **Safe (Green)**: `#18714A` on `#E7F4EB` bg
- **Caution (Yellow)**: `#C26A00` on `#FCF3DF` bg
- **Warning (Orange)**: `#D9541F` on `#FCEDE2` bg
- **Danger (Red)**: `#C62F24` on `#FBEAE7` bg

### Neutrals — Warm Canvas
- **Ink 900** (text): `#191B15` — deep warm black
- **Ink 700** (secondary): `#3F4439` — muted brown
- **Ink 100** (bg): `#F1EBDD` — limewash cream
- **Ink 50** (surface): `#FAF6EC` — soft cream

### Accents
- **Marigold**: `#F2A93B` — joy, highlights
- **Saffron**: `#E8890C` — warmth
- **Chili**: `#D6482B` — energy
- **Sky**: `#2E7DD1` — trust

## Typography

### Headings — Fraunces Serif
- **Display** (32px / 38lh) — hero moments
- **Title** (24px / 30lh) — screen titles
- **Heading** (19px / 25lh) — section headers

### Body — Outfit Sans
- **Body** (15px / 23lh) — primary reading
- **Caption** (13px / 18lh) — secondary text
- **Overline** (11px / 14lh) — labels, dates

**Font Weights**: 400 (regular), 500 (medium), 600 (semi), 700 (bold), 900 (black serif only)

## Layout & Spacing

- **Grid**: 8dp base unit (2, 4, 8, 12, 16, 20, 24, 32, 48)
- **Touch Targets**: 44dp minimum (iOS) / 48dp (Material)
- **Radius**: 8–34dp + pill (999) for badges/chips
- **Safe Areas**: Respected on notch, home indicator

## Elevation & Shadows

Dark warm shadows (not black):
- **Card**: `#2A2416` @ 8% opacity, 18px radius, 6px offset
- **Raised**: `#2A2416` @ 16% opacity, 28px radius, 12px offset
- **Float**: `#2A2416` @ 12% opacity, 20px radius, -6px offset (bottom sheets)

## Component Library

### Button
- **Variants**: primary (brand), secondary (surface), tertiary (text), destructive (red)
- **Sizes**: lg (56dp), md (48dp), sm (40dp)
- **States**: default, pressed (0.85x opacity), loading (spinner), disabled (50% opacity)

### Card
- **Variants**: default (border), elevated (shadow), filled (surfaceVariant)
- **Subcomponents**: CardHeader, CardContent, CardFooter
- **Press Feedback**: scale 0.98 + opacity

### Text
- **Semantic Variants**: display, title, heading, body, bodyStrong, caption, captionStrong, overline
- **Accessibility**: maxFontSizeMultiplier 1.3 (respects user scaling up to 130%)
- **Color Override**: Supports custom color while respecting theme

### Field (TextInput)
- **States**: default, focused (brandGreen border), error (red border)
- **Accessibility**: Label + hint + error messages, required star
- **Touch Target**: 48dp minimum height

### Chip
- **Variants**: default, filled, outlined
- **Usage**: Filters, categories, selection badges
- **Accessibility**: Optional delete button (X)

### RiskCard
- **Hero Image** with scrim gradient
- **Risk Badge** (top-right): color + icon + label
- **Title + Location** (bottom-left)
- **Distance** (top-right secondary)
- **CTA Button** (bottom)

### BottomNavBar
- **Items**: 5 max, labels always visible
- **Material 3 Expressive**: Bold icons, pill badges
- **Elevation**: Floating above content
- **Safe Area**: Respects home indicator

### SafetyBadge
- **Always**: color + glyph + text (never color alone)
- **Sizes**: sm (12px), md (14px)
- **Accessible**: role="status" + label

### EmptyState
- **Always**: icon + title + description + CTA
- **Icon**: Centered in circle (surfaceVariant bg)
- **Accessibility**: role="header"

### Toast & ConfirmDialog
- **Toast**: Auto-dismiss, bottom-left, non-modal
- **ConfirmDialog**: Modal, centered, 320px max-width

### Skeleton
- **Shimmer**: Animated opacity (300ms cycle)
- **SkeletonCard**: Pre-sized layout blocks for loading state

## Responsive Behavior

- **Portrait**: Optimized for 375–414px width (90% of market)
- **Landscape**: Considered but not primary (tourism context = portrait)
- **Large Phones**: Typography scales to 1.3x (accessibility)
- **Tablets**: Horizontal gutters increase, no change to component heights

## Dark Mode

Currently light-only (warm cream canvas). Dark mode would:
- Invert backgrounds (ink → ink inverse)
- Keep warm shadows (don't use pure black)
- Maintain 5:1+ contrast

## Accessibility Checklist

- [ ] All text ≥ 12px (body text ≥ 15px)
- [ ] Contrast ≥ 4.5:1 for normal text (3:1 for large)
- [ ] Touch targets ≥ 44–48dp with 8dp+ gaps
- [ ] No color-only communication (always text + icon)
- [ ] Focus rings visible (2–4px, brand color)
- [ ] Form labels semantic (`<label for>` or accessibilityLabel)
- [ ] Screen reader support: roles, labels, hints, state
- [ ] Reduced motion: respects prefers-reduced-motion
- [ ] Keyboard navigation: full, no traps, logical order

## Avoiding Generic AI Aesthetics

✗ Avoid:
- Flat design (too 2018)
- Neumorphism soft UI (low contrast)
- Glassmorphism alone (not enough hierarchy)
- Generic Material 3 (doesn't differentiate)
- Cool grays/blues (feels corporate)

✓ Do Instead:
- **Warm Shadows** — editorial photography feel
- **Serif + Sans** — premium, distinctive
- **Botanical Colors** — agrarian, natural, trustworthy
- **Elevation Layers** — Material 3 Expressive depth
- **Photography** — hero images drive storytelling
- **Icons + Text** — clear, redundant communication

## File Structure

```
mobile/
├── core/
│   └── theme.ts          # Master theme tokens (colors, fonts, spacing, elevation)
├── ui/
│   ├── Button.tsx        # Primary interactive element
│   ├── Card.tsx          # Layout container
│   ├── Screen.tsx        # Page wrapper (safe areas, headers)
│   ├── Text.tsx          # Semantic typography
│   ├── Field.tsx         # Form input
│   ├── Chip.tsx          # Selectable tag
│   ├── RiskCard.tsx      # Farm listing card
│   ├── BottomNavBar.tsx  # Navigation (Material 3)
│   ├── SafetyBadge.tsx   # Risk indicator
│   ├── EmptyState.tsx    # Content-less screen
│   ├── Skeleton.tsx      # Loading placeholder
│   ├── Toast.tsx         # Notifications
│   ├── ErrorBoundary.tsx # Error UI
│   └── index.ts          # Exports
└── app/
    ├── (tabs)/
    │   ├── index.tsx     # Explore screen (farms)
    │   ├── alerts.tsx    # Hazard alerts
    │   ├── trips.tsx     # Bookings
    │   ├── profile.tsx   # User profile
    │   └── ...
    └── ...
```

## Implementation Notes

1. **Import Pattern**: `import { Button, Card, Text } from "@/ui"`
2. **Theme Access**: Use `useColorScheme()` + theme tokens directly
3. **No Wrapper**: Components are composition-ready, no Provider needed
4. **Test IDs**: All components support testID for QA automation
5. **Accessibility**: Built-in, checked at component level

## Future Enhancements

- Dark mode variant (warm shadows maintained)
- Custom font licensing (Fraunces, Outfit)
- Animation microinteractions (Reanimated 3)
- Haptic feedback integration (expo-haptics)
- Responsive typography scaling
