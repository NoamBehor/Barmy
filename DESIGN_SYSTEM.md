# מיאמור (MiAmor) — Adaptive Romantic Design System

> **Phase 1 Specification** · Hebrew-First (`lang="he"`, `dir="rtl"`) · Couples PWA · Adaptive `her` / `him` Themes

---

## 1. Brand & Aesthetic Direction

**מיאמור** is an intimate, editorial-romantic mobile-first PWA designed for two partners. Its visual identity balances tactile warmth—like handwritten love notes, wax-sealed cream envelopes, and slightly tilted Polaroid snapshots—with modern mobile clarity and silky Framer Motion transitions.

### Viewport & Shell Framing
- **Mobile-first full-bleed:** `100dvh` height, `viewport-fit=cover`, edge-to-edge bottom navigation with `env(safe-area-inset-bottom)` padding.
- **Desktop / Tablet frame:** Centered mobile shell (`max-width: 430px`, `min-height: 100dvh`) framed by a subtle ambient backdrop (`--bg-outer-backdrop`) and soft elevation border so the app always feels like a native handheld keepsake.
- **Shared Cross-Theme Anchors:** Regardless of whether the logged-in partner uses the `her` or `him` theme, three tactile motifs remain consistent to unite the couple's visual world:
  1. **Polaroid Photo Cards:** Crisp cream-white photo frames (`--polaroid-bg`) with subtle deterministic tilts (`-2deg` to `+2deg`), serif dates, and handwritten-style captions.
  2. **Deep-Burgundy Interactive Zones:** Rich wine-burgundy gradient surfaces (`#4A1219` → `#2B0A0F`) used for the Daily Question Card, Live Hearts canvas, and Couples Games Hub.
  3. **Wax-Sealed Cream Envelopes:** Warm parchment envelopes (`#FBF5EC`) with a crimson wax heart seal (`#B82D28`) for *מכתבים לרגע הנכון* (Open When Letters).

---

## 2. Adaptive Theme Token Architecture

Themes are controlled by setting `data-theme="her"` or `data-theme="him"` on `<html>` (persisted via `profiles.theme_mode` and synced immediately on toggle in Settings or Onboarding).

### 2.1 Complete CSS Custom Properties Table

| Token | Role | `her` — Soft Blush Pink | `him` — Soft Sky Blue |
| :--- | :--- | :--- | :--- |
| `--bg-outer-backdrop` | Desktop shell outer fill | `#F7E4EC` | `#DCEBF7` |
| `--bg-canvas` | Main app background | `#FDF1F5` | `#EEF6FC` |
| `--bg-surface` | Primary card background | `#FFFFFF` | `#FFFFFF` |
| `--bg-surface-subtle` | Secondary / pill / input fill | `#FFF7FA` | `#F7FBFF` |
| `--bg-elevated` | Modals, sheets, popovers | `#FFFFFF` | `#FFFFFF` |
| `--text-primary` | Headings & primary body | `#2D1F26` | `#1A2B3C` |
| `--text-secondary` | Subtitles, metadata, labels | `#6E5360` | `#4D657A` |
| `--text-muted` | Placeholders, disabled, timestamps | `#937684` | `#6C8296` |
| `--accent-primary` | Primary CTA, active states, hearts | `#C95B84` | `#2F6F9F` |
| `--accent-primary-hover` | Pressed / hover CTA | `#B44870` | `#255A82` |
| `--accent-deep` | Deep accent badges / highlights | `#7A2B4C` | `#1E4768` |
| `--accent-soft` | Tinted chips & soft icon circles | `rgba(201, 91, 132, 0.12)` | `rgba(47, 111, 159, 0.12)` |
| `--accent-on-primary` | Text/icons on `--accent-primary` | `#FFFFFF` | `#FFFFFF` |
| `--border-subtle` | Hairline dividers & card borders | `#F3D9E4` | `#D4E6F5` |
| `--border-strong` | Focused inputs & active outlines | `#E4B7C9` | `#A9CBE6` |
| `--shadow-card` | Standard card elevation | `0 8px 28px -8px rgba(122, 43, 76, 0.10)` | `0 8px 28px -8px rgba(30, 71, 104, 0.10)` |
| `--shadow-floating` | Bottom bar & floating buttons | `0 12px 32px -6px rgba(122, 43, 76, 0.16)` | `0 12px 32px -6px rgba(30, 71, 104, 0.16)` |
| `--nav-bg` | Frosted bottom tab bar | `rgba(255, 255, 255, 0.88)` | `rgba(255, 255, 255, 0.88)` |
| `--nav-active` | Active tab icon & label | `#C95B84` | `#2F6F9F` |
| `--nav-inactive` | Inactive tab icon & label | `#947684` | `#6C8296` |
| `--burgundy-start` | Interactive deep-accent gradient top | `#7A2B4C` | `#26567C` |
| `--burgundy-end` | Interactive deep-accent gradient bottom | `#4E1930` | `#173854` |
| `--burgundy-text` | Primary text on interactive cards | `#FFF8FA` | `#F7FBFF` |
| `--burgundy-muted` | Secondary text on interactive cards | `#F0CFD9` | `#C6DCF0` |
| `--burgundy-highlight` | Soft highlight on interactive cards | `#F9D8C8` | `#B8DEFA` |
| `--burgundy-glass` | Frosted control on interactive cards | `rgba(255, 255, 255, 0.10)` | `rgba(255, 255, 255, 0.10)` |
| `--burgundy-glass-border` | Glass border on interactive cards | `rgba(255, 255, 255, 0.18)` | `rgba(255, 255, 255, 0.18)` |
| `--envelope-paper` | Open When envelope surface | `#FFF9F5` | `#FBF9F5` |
| `--envelope-flap` | Envelope inner/flap shadow tone | `#F6E6E0` | `#EAF1F7` |
| `--envelope-ink` | Text written inside cream letters | `#381F29` | `#1A2B3C` |
| `--wax-seal` | Heart wax seal | `#C95B84` | `#2F6F9F` |
| `--polaroid-bg` | Polaroid frame background | `#FFFFFF` | `#FFFFFF` |
| `--polaroid-ink` | Caption ink on Polaroid bottom | `#2D1F26` | `#1A2B3C` |
| `--success` | Synced / matched / unlocked state | `#2E7D5B` | `#2E7D5B` |
| `--warning` | Pending partner / permission prompt | `#C27A2C` | `#C27A2C` |
| `--danger` | Destructive / error feedback | `#C62828` | `#C62828` |

### 2.2 Tailwind CSS v4 (`@theme`) & CSS Variable Mapping

```css
/* src/app/globals.css */
:root,
[data-theme="her"] {
  color-scheme: light;
  --bg-outer-backdrop: #F7E4EC;
  --bg-canvas: #FDF1F5;
  --bg-surface: #FFFFFF;
  --bg-surface-subtle: #FFF7FA;
  --bg-elevated: #FFFFFF;
  --text-primary: #2D1F26;
  --text-secondary: #6E5360;
  --text-muted: #937684;
  --accent-primary: #C95B84;
  --accent-primary-hover: #B44870;
  --accent-deep: #7A2B4C;
  --accent-soft: rgba(201, 91, 132, 0.12);
  --accent-on-primary: #FFFFFF;
  --border-subtle: #F3D9E4;
  --border-strong: #E4B7C9;
  --shadow-card: 0 8px 28px -8px rgba(122, 43, 76, 0.10);
  --shadow-floating: 0 12px 32px -6px rgba(122, 43, 76, 0.16);
  --nav-bg: rgba(255, 255, 255, 0.88);
  --nav-active: #C95B84;
  --nav-inactive: #947684;
  --burgundy-start: #7A2B4C;
  --burgundy-end: #4E1930;
  --burgundy-text: #FFF8FA;
  --burgundy-muted: #F0CFD9;
  --burgundy-highlight: #F9D8C8;
  --burgundy-glass: rgba(255, 255, 255, 0.10);
  --burgundy-glass-border: rgba(255, 255, 255, 0.18);
  --envelope-paper: #FFF9F5;
  --envelope-flap: #F6E6E0;
  --envelope-ink: #381F29;
  --wax-seal: #C95B84;
  --polaroid-bg: #FFFFFF;
  --polaroid-ink: #2D1F26;
}

[data-theme="him"] {
  color-scheme: light;
  --bg-outer-backdrop: #DCEBF7;
  --bg-canvas: #EEF6FC;
  --bg-surface: #FFFFFF;
  --bg-surface-subtle: #F7FBFF;
  --bg-elevated: #FFFFFF;
  --text-primary: #1A2B3C;
  --text-secondary: #4D657A;
  --text-muted: #6C8296;
  --accent-primary: #2F6F9F;
  --accent-primary-hover: #255A82;
  --accent-deep: #1E4768;
  --accent-soft: rgba(47, 111, 159, 0.12);
  --accent-on-primary: #FFFFFF;
  --border-subtle: #D4E6F5;
  --border-strong: #A9CBE6;
  --shadow-card: 0 8px 28px -8px rgba(30, 71, 104, 0.10);
  --shadow-floating: 0 12px 32px -6px rgba(30, 71, 104, 0.16);
  --nav-bg: rgba(255, 255, 255, 0.88);
  --nav-active: #2F6F9F;
  --nav-inactive: #6C8296;
  --burgundy-start: #26567C;
  --burgundy-end: #173854;
  --burgundy-text: #F7FBFF;
  --burgundy-muted: #C6DCF0;
  --burgundy-highlight: #B8DEFA;
  --burgundy-glass: rgba(255, 255, 255, 0.10);
  --burgundy-glass-border: rgba(255, 255, 255, 0.18);
  --envelope-paper: #FBF9F5;
  --envelope-flap: #EAF1F7;
  --envelope-ink: #1A2B3C;
  --wax-seal: #2F6F9F;
  --polaroid-bg: #FFFFFF;
  --polaroid-ink: #1A2B3C;
}

@theme inline {
  --color-canvas: var(--bg-canvas);
  --color-surface: var(--bg-surface);
  --color-surface-subtle: var(--bg-surface-subtle);
  --color-elevated: var(--bg-elevated);
  --color-ink: var(--text-primary);
  --color-ink-secondary: var(--text-secondary);
  --color-ink-muted: var(--text-muted);
  --color-accent: var(--accent-primary);
  --color-accent-deep: var(--accent-deep);
  --color-accent-soft: var(--accent-soft);
  --color-border-subtle: var(--border-subtle);
  --font-sans: var(--font-heebo), system-ui, sans-serif;
  --font-serif: var(--font-frank-ruhl), Georgia, serif;
  --font-rounded: var(--font-rubik), var(--font-heebo), sans-serif;
}
```

---

## 3. Typography (Hebrew-First)

Loaded via `next/font/google` in `src/app/layout.tsx` with explicit `subsets: ['hebrew', 'latin']`:

| Font Role | Font Family | Weights | Usage |
| :--- | :--- | :--- | :--- |
| Primary UI Sans | `Heebo` (`--font-heebo`) | `300, 400, 500, 600, 700` | Navigation, buttons, body copy, forms, chat/notes, distance labels |
| Romantic Serif Display | `Frank Ruhl Libre` (`--font-frank-ruhl`) | `400, 500, 700` | Hero couple title, Daily Question prompt, Open When letter headings, Polaroid dates |
| Rounded Numeric / Badge | `Rubik` (`--font-rubik`) | `400, 500, 600, 700` | Live counter digits, invite code pills, heart counters, game badges |

### Type Scale & Hebrew Spacing Rules
- **Display Hero:** `1.875rem` (`30px`), line-height `1.25`, `Frank Ruhl Libre`, weight `700`
- **Page Heading (`h1`):** `1.5rem` (`24px`), line-height `1.35`, `Frank Ruhl Libre` or `Heebo` `700`
- **Section Heading (`h2`):** `1.125rem` (`18px`), line-height `1.4`, `Heebo` `700`
- **Card Title:** `1rem` (`16px`), line-height `1.45`, `Heebo` `600`
- **Body Copy:** `0.9375rem` (`15px`), line-height `1.6` (generous Hebrew niqqud/ascender clearance)
- **Caption / Metadata:** `0.8125rem` (`13px`), line-height `1.45`
- **Micro / Tab Label:** `0.6875rem` (`11px`), line-height `1.25`, weight `500`
- **Numeric Stability:** Apply `font-variant-numeric: tabular-nums` on the live relationship timer (`ימים : שעות : דקות : שניות`), distance (`ק"מ`), and heart counters to prevent layout jitter every second.
- **No uppercase transforms:** Never apply `uppercase` or wide positive `letter-spacing` to Hebrew text.

---

## 4. Strict Hebrew RTL & Grammatical Gender Rules

### 4.1 RTL Layout Rules
1. **Document Root:** `<html lang="he" dir="rtl">`.
2. **Logical CSS Properties Only:**
   - Use `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `rounded-s-*`, `rounded-e-*`, `border-s-*`, `border-e-*`.
   - **Forbidden:** `ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right` (except inside explicit `dir="ltr"` islands or centered geometry).
3. **Directional Icon Rules (Lucide):**
   - In RTL, "forward / open detail" uses `ChevronLeft` (`<`), and "back" uses `ChevronRight` (`>`).
   - Symmetric icons (`Heart`, `Camera`, `MapPin`, `Mail`, `Sparkles`, `Settings`, `Lock`, `Unlock`) remain unmirrored.
4. **LTR Islands (`dir="ltr"`):**
   - Live timer numeric blocks (though labels `ימים`, `שעות`, `דקות`, `שניות` sit beneath each number in RTL order or standard `DD : HH : MM : SS` inside a `dir="ltr"` row with Hebrew captions).
   - 6-character Couple Invite Code (`A7K9P2`), email inputs, coordinates/distance (`14.2 km` or `14.2 ק"מ` with `bidi-isolate`), and `HH:MM` timestamps (`21:40`).

### 4.2 Dynamic `partner_nickname` & Gender-Aware Copy Matrix

All partner-facing copy is centralized in `src/lib/hebrew.ts`:
- `myRole`: `'her' | 'him'` (determines second-person instructions addressed to the logged-in user).
- `partnerRole`: `'her' | 'him' | null` (inferred from partner's `gender_role`, or opposite of `myRole` if partner hasn't joined yet, with neutral fallback `'neutral'` when ambiguous).
- `nickname`: `myProfile.partner_nickname` (fallback: `"החצי השני"` if unset).

| Context | Partner is `him` (e.g. `"ברי"`) | Partner is `her` (e.g. `"יפה שלי"`) | Partner Not Yet Linked |
| :--- | :--- | :--- | :--- |
| Daily Question (locked) | `ברי כבר ענה 🔒` | `יפה שלי כבר ענתה 🔒` | `מחכים לתשובה שלך` |
| Daily Question (waiting) | `מחכים שברי יענה...` | `מחכים שיפה שלי תענה...` | `שתף/י את קוד ההזמנה כדי להתחיל` |
| Latest Note / Drawing | `ברי השאיר לך פתק 💌` | `יפה שלי השאירה לך פתק 💌` | `עדיין אין פתקים` |
| Live Hearts CTA | `שלח/י לב לברי ❤️` | `שלח/י לב ליפה שלי ❤️` | `שלח/י לב ❤️` |
| Live Heart Push | `ברי שלח לך לב ❤️` | `יפה שלי שלחה לך לב ❤️` | `קיבלת לב חדש ❤️` |
| Open When Push | `ברי כתב לך מכתב חדש ✉️` | `יפה שלי כתבה לך מכתב חדש ✉️` | `מכתב חדש מחכה לך ✉️` |
| Location Check-in | `ברי עודכן ב-18:40` | `יפה שלי עודכנה ב-18:40` | `ממתין לשיתוף מיקום` |
| Quiz Challenge | `ברי יצר עבורך חידון חדש 🎯` | `יפה שלי יצרה עבורך חידון חדש 🎯` | `צור/י חידון ראשון` |

*Note on second-person prompts to the current user:* Because `myProfile.gender_role` is known immediately after onboarding (`'her'` = בת זוג, `'him'` = בן זוג), buttons and headers address the user naturally without awkward slashes: e.g., `"כתבי תשובה"` / `"כתוב תשובה"`, `"עדכני מיקום"` / `"עדכן מיקום"`, `"שמרי פתק"` / `"שמור פתק"`.

---

## 5. Navigation, Layout & Component Specifications

### 5.1 Bottom Navigation Bar (3 Primary Tabs)
Fixed floating/docked frosted glass bar (`backdrop-blur-xl`, `--nav-bg`, border-top `--border-subtle`, `pb-[max(0.625rem,env(safe-area-inset-bottom))]`):
1. **היום** (`/`) — `HeartHandshake` or `Home` icon — Home Dashboard (Avatars + Timer, Location Check-in, Daily Question, Latest Note/Drawing, quick actions for Live Hearts & Open When Letters).
2. **אנחנו** (`/journal`) — `BookHeart` or `Camera` icon — Our Journal / Polaroid Timeline + Milestone Badges + Quick Add Memory.
3. **משחקים** (`/games`) — `Sparkles` or `Gamepad2` icon — Deep-Burgundy Couples Games Hub (Truth or Dare, Couple Quiz, This or That).

**Secondary Routes (pushed smoothly over or navigated from Today header/cards without cluttering the 3-tab bar):**
- `/draw` — Shared Canvas & Notes (Paper & Draw-on-Photo modes)
- `/hearts` — Full-screen Live Hearts interactive tap space
- `/letters` — Open When Letters (Sealed Envelopes + Composer)
- `/settings` — Theme switcher (`her` / `him`), Profile & Partner Nickname, Couple Invite Code, Push Notifications setup, Demo Partner Switcher
- `/onboarding` — Email Auth + Couple Invite Code + 4-step Setup

### 5.2 Core Component Specifications

1. **Couple Hero & Live Timer Card (`היום`):**
   - Two overlapping circular avatars (`72px × 72px`, `border: 3px solid var(--bg-surface)`, `-ms-4` overlap) with a tiny floating crimson heart badge centered at the intersection.
   - Display title in `Frank Ruhl Libre`: `"{myName} & {partnerName}"` + subtitle `"ביחד כבר"`.
   - 4-pill live timer grid (`ימים` · `שעות` · `דקות` · `שניות`) using `tabular-nums`, updating every `1000ms` via `requestAnimationFrame`/interval aligned to the second.

2. **Distance & One-Time Location Check-in Card (`היום`):**
   - Displays `"המרחק בינינו"` with calculated Haversine distance (`12.4 ק"מ` or `"קרובים מתמיד • פחות מק"מ"` when `< 1 km`), both partners' last known city (`תל אביב` ↔ `חיפה`), and timestamp `"עודכן ב-18:42"`.
   - Action button: `"עדכן מיקום"` / `"עדכני מיקום"` with `MapPin` icon and subtle loading spinner while acquiring one-shot `getCurrentPosition()` and reverse-geocoding via Nominatim.
   - Reassuring micro-caption: `"המיקום מתעדכן רק בלחיצה שלך — ללא מעקב רקע"`.

3. **Daily Question Card — Deep Burgundy (`היום`):**
   - Surface: `linear-gradient(155deg, var(--burgundy-start), var(--burgundy-end))`, rounded `24px`, soft inner glow border.
   - Badge: `"השאלה היומית"` + date pill.
   - Question prompt in `Frank Ruhl Libre` `1.25rem` (`#FAF4F2`).
   - **Three explicit visual states:**
     - *Unanswered:* Soft glass textarea + `"שלח/י תשובה"` CTA. If partner already answered, displays locked badge `"{nickname} כבר ענה/תה 🔒"` above a frosted blurred preview block (`filter: blur(8px)`, non-selectable dummy bars).
     - *Waiting on Partner:* User's answer shown cleanly; partner slot shows locked frosted blur + `"התשובות ייפתחו כש{nickname} יענה/תענה"`.
     - *Both Revealed:* Smooth Framer Motion scale/unblur reveal showing both answers side-by-side in warm glass cards.

4. **Latest Note / Drawing Preview Card & Shared Canvas (`/draw`):**
   - Home card displays thumbnail preview of the latest `notes` item (drawing or photo-with-drawing), author nickname badge, relative/exact time (`"לפני 14 דקות"`), and `"צייר/י חזרה"` action button.
   - **Canvas Studio (`/draw`):**
     - Two background modes: **נייר חם** (`#FBF5EC` textured warm paper) OR **על גבי תמונה** (user selects/captures a photo scaled with `object-contain` underneath the drawing layer).
     - Touch-optimized HTML5 `<canvas>` with `touch-action: none`, DPR scaling (`window.devicePixelRatio`), smooth quadratic Bézier stroke interpolation.
     - Bottom floating tool dock: 6 romantic ink swatches (`#2D1619`, `#C83A32`, `#FAF4F2`, `#D4896A`, `#3E5C76`, `#3A6B4C`), 3 brush sizes, Eraser toggle, Undo (`Undo2`), Clear (`Trash2`), optional short caption, and `"שלח/י ל{nickname}"` primary CTA.

5. **Live Hearts Experience (`/hearts`):**
   - Deep-burgundy full-screen interactive tap stage (`min-h-[100dvh]`) with subtle radial pulse around a central glowing heart emblem.
   - Every tap anywhere on the stage spawns a Framer Motion floating heart (`scale`, random horizontal drift, opacity fade-out, rotation) at the tap coordinates AND broadcasts via Supabase Realtime so hearts rise simultaneously on the partner's open screen.
   - Top HUD pill: `"לבבות ששלחנו היום: {count}"` + `"חזור"` (`ChevronRight`).

6. **Open When Letters (`/letters`):**
   - Grid of cream envelopes (`--envelope-paper`) with diagonal flap SVG, recipient/moment prompt (*"למקרה שהיה לך יום קשה"*), and a 3D-styled crimson heart wax seal (`--wax-seal`).
   - Already-opened envelopes show a broken/opened seal badge (`"נפתח • {date}"`).
   - Unopened envelopes can optionally carry an `unlock_at` lock badge if scheduled.
   - Tapping an unopened envelope triggers a 3-stage Framer Motion paper sequence: wax seal lift → flap rotateX (`-180deg`) → cream letter sheet sliding upward into a readable modal (`Frank Ruhl Libre` heading + `Heebo` body).

7. **Our Journal — Polaroid Timeline (`/journal`):**
   - Vertical chronological feed with a delicate dashed timeline spine on the inline-start side (`border-s-2 border-dashed`).
   - Milestone entries display a gold/crimson ribbon pill (e.g., `✨ שנה ביחד`, `✨ 100 ימים`, `✨ הטיול הראשון`).
   - Each memory renders as a Polaroid card (`padding: 12px 12px 24px 12px`, `--polaroid-bg`, `--shadow-card`) rotated gently (`-1.8deg`, `+1.4deg`, `-1.0deg` deterministically by index), straightened to `0deg` on tap/hover, with `4:5` or `1:1` photo, title, caption, and formatted Hebrew date.

8. **Couples Games Hub (`/games`):**
   - Deep-burgundy atmospheric hub with 3 distinct game cards:
     - **אמת או חובה (Truth or Dare):** Interactive bottle SVG spun via Framer Motion spring physics (`rotate: current + 720..1440deg`), landing toward "אמת" or "חובה" / partner turn, revealing a shuffled Hebrew deck card with category filter (*רומנטי*, *עמוק*, *שובב*).
     - **כמה את/ה מכיר/ה אותי (Couple Quiz):** Create custom 3–4 option multiple-choice questions about yourself; partner answers live and receives instant score + celebration confetti/hearts.
     - **זה או זה (This or That):** Swipeable/tappable split binary cards (e.g., `"קפה של בוקר ביחד ☕"` vs `"דייט לילי מאוחר 🌙"`), synced in real time via Postgres Changes showing a `"התאמה! 💕"` badge when both partners pick the same option.

---

## 6. Motion, Accessibility & PWA Touch Polish

- **Framer Motion Spring Tokens:**
  - `gentleSpring`: `{ type: 'spring', stiffness: 260, damping: 24 }` (cards, modals, Polaroid lift)
  - `snappySpring`: `{ type: 'spring', stiffness: 420, damping: 28 }` (tab indicator, heart tap bounce, button press)
  - `envelopeEase`: `[0.22, 1, 0.36, 1]` over `0.55s` (wax seal + paper unfold)
- **Reduced Motion:** Wrap root app in `<MotionConfig reducedMotion="user">` so users with OS reduced-motion preferences still receive clean fade transitions without spinning/floating motion.
- **PWA Ergonomics:**
  - Minimum `44px × 44px` tap targets on all interactive icons and nav tabs.
  - `overscroll-behavior-y: contain` on the app shell to avoid accidental pull-to-refresh while drawing or tapping hearts.
  - `user-select: none` on game controls, heart tap zone, and canvas toolbars (while keeping letter text and quiz text selectable).
  - Contrast verified >= `4.5:1` for body text and >= `3:1` for large headings across both `her` (`#2D1619` on `#FDF2F0`/`#FFFFFF`) and `him` (`#FAF4F2` on `#161214`/`#221B1E`).
