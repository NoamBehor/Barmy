# מיאמור (MiAmor) — Phased Action Plan

> **Status:** Phases 1, 2 & 3 Complete ✅ (Demo Mode Ready + `tsc` & `next build` Verified)

---

## Phase 1: Specification & Approval Gate ✅
- [x] `DESIGN_SYSTEM.md` — Adaptive `her` (Soft Romantic Blush) & `him` (Sleek Warm Midnight & Burgundy) tokens, Hebrew typography (`Heebo`, `Frank Ruhl Libre`, `Rubik`), strict RTL logical CSS rules, and gender/nickname copy matrix.
- [x] `ARCHITECTURE_SPEC.md` — Complete `supabase/schema.sql` with strict 2-user RLS, Storage buckets, Realtime Broadcast/Postgres Changes, VAPID Web Push API, Nominatim reverse-geocode proxy, and Local Demo Fallback architecture.
- [x] `ACTION_PLAN.md` — Phased execution & verification checklist.
- [x] **User Gate:** Approved with preferences (`מיאמור`, Local Demo Mode boot first, mixed categorized decks, optional unlock date on Open When Letters).

---

## Phase 2: Application Build ✅

### Milestone 2.1 — Project Bootstrap, PWA & Adaptive Theme Foundation
- [x] Next.js App Router, TypeScript, Tailwind CSS v4, Lucide Icons, Framer Motion, `@supabase/supabase-js`, `@supabase/ssr`, and `web-push`.
- [x] `src/app/layout.tsx` (`lang="he" dir="rtl"`, `Heebo` + `Frank Ruhl Libre` + `Rubik`, Apple PWA meta tags) & `src/app/globals.css` (`[data-theme="her"]` and `[data-theme="him"]`).
- [x] PWA assets: `public/manifest.json` (`מיאמור`), `public/sw.js`, and PNG icons (`192x192`, `512x512`, `maskable-512`, `apple-touch-icon` `180x180`).
- [x] `AppShell` and 3-tab frosted `BottomNav` (**היום** / **אנחנו** / **משחקים**).

### Milestone 2.2 — Backend Schema, Data Layer & Demo Fallback
- [x] `supabase/schema.sql` and `.env.local.example`.
- [x] Supabase helpers, `src/lib/hebrew.ts`, `src/lib/distance.ts`, `src/lib/image.ts`, `src/lib/content/hebrewDecks.ts`.
- [x] `demoStore.ts` + `demoSeed.ts` (`localStorage` + `BroadcastChannel` with 2-partner switching) & `supabaseService.ts`.

### Milestone 2.3 — Auth & Onboarding (`/onboarding`)
- [x] Email/Password Sign Up & Sign In + 6-char Couple Invite Code create/join.
- [x] Profile setup: display name, avatar upload, profile style (`her`/`him`), `partner_nickname`, and relationship start date.

### Milestone 2.4 — היום Home Dashboard (`/`)
- [x] Overlapping couple avatars + live `ימים : שעות : דקות : שניות` timer.
- [x] One-Time Location Check-in (`"עדכן מיקום"` → `getCurrentPosition()` → `/api/geocode/reverse` → Haversine distance).
- [x] Deep Burgundy Daily Question Card with category vibe filter (`מעורב`, `רומנטי`, `עמוק`, `שובב`), locked frosted preview, and dual reveal.
- [x] Latest Note/Drawing preview card + quick tiles for Live Hearts and Open When Letters.

### Milestone 2.5 — Shared Canvas (`/draw`), Live Hearts (`/hearts`) & Open When Letters (`/letters`)
- [x] Touch HTML5 Canvas (warm paper & photo underlay modes, ink swatches, brush sizes, eraser, undo).
- [x] Live Hearts full-screen tap stage synced via Realtime Broadcast / Demo `BroadcastChannel`.
- [x] Open When Letters with cream wax-sealed envelopes, 3-stage Framer Motion paper unfold, and optional `unlock_at` date lock.

### Milestone 2.6 — Our Journal (`/journal`) & Couples Games (`/games`)
- [x] Chronological Polaroid timeline with tilted cards, photo upload, dates, and milestone badges.
- [x] Deep-burgundy Games Hub with mixed category filter: Truth or Dare (spinning bottle + Hebrew decks), Couple Quiz, and This or That.

### Milestone 2.7 — Settings & Native Web Push (`/settings` + API Routes)
- [x] `/api/push/subscribe`, `/api/push/notify`, and `/api/geocode/reverse`.
- [x] `/settings` with Demo Partner Switcher (`נועה` ⇄ `דניאל`), theme toggle, profile/nickname editor, invite code copy, and Web Push setup with iOS guidance.

---

## Phase 3: Verification & Deployment Readiness ✅
1. [x] `npx tsc --noEmit` — passed with 0 errors.
2. [x] `npm run build` — passed with 0 errors (14 routes compiled).
