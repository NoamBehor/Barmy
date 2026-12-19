# מיאמור (MiAmor) — Technical Architecture & Backend Specification

> **Phase 1 Specification** · Next.js App Router · Supabase (Auth, Postgres RLS, Realtime, Storage) · Native Web Push (VAPID) · Vercel Free Tier

---

## 1. System Overview & Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend & App Shell** | Next.js (App Router, TypeScript), Tailwind CSS, Lucide Icons, Framer Motion | RTL Hebrew-first mobile PWA, adaptive `her`/`him` themes, animated envelopes, canvas & games |
| **Authentication** | Supabase Auth (`@supabase/ssr`, `@supabase/supabase-js`) | Email/Password auth + cookie-backed SSR middleware + 6-character couple invite linking |
| **Database & Security** | Supabase PostgreSQL + Strict 2-User RLS | Private couple-scoped data, trigger-enforced 2-member cap, locked Daily Question answers |
| **Real-time Sync** | Supabase Realtime (Broadcast + Postgres Changes) | Instant floating hearts broadcast + live updates for notes, answers, check-ins, and games |
| **Media Storage** | Supabase Storage (Private Buckets + Signed URLs) | Compressed avatars, hand-drawn notes/photo-overlays, and Polaroid journal photos |
| **Push Notifications** | Native Web Push API (`web-push` + `public/sw.js`) | VAPID push delivery to Android Chrome & iOS Safari 16.4+ installed PWAs |
| **Reverse Geocoding** | OpenStreetMap Nominatim (via Next.js API proxy) | One-time explicit click city lookup (`accept-language=he`), zero background GPS tracking |
| **Local Fallback** | Demo Repository (`localStorage` + `BroadcastChannel`) | Full offline/no-env preview with instant 2-partner switching when `.env.local` is not configured |
| **Hosting** | Vercel (Hobby / Free Tier) | Zero-cost Next.js SSR, API routes, and edge/static PWA asset hosting |

---

## 2. Project Directory Structure

```text
c:\MiAmor\
├── public/
│   ├── manifest.json                 # PWA manifest (RTL, standalone, icons, theme)
│   ├── sw.js                         # Service Worker (push, notificationclick, safe asset cache)
│   └── icons/
│       ├── icon-192.png
│       ├── icon-512.png
│       ├── icon-maskable-512.png
│       └── apple-touch-icon.png      # 180x180 for iOS Add to Home Screen
├── supabase/
│   └── schema.sql                    # Complete PostgreSQL tables, RPCs, triggers, RLS, Storage
├── src/
│   ├── app/
│   │   ├── layout.tsx                # <html lang="he" dir="rtl">, fonts, ThemeProvider, SW register
│   │   ├── globals.css               # Adaptive [data-theme="her"|"him"] CSS custom properties
│   │   ├── page.tsx                  # היום (Home Dashboard)
│   │   ├── onboarding/page.tsx       # Auth + 6-char Couple Invite Code + Onboarding wizard
│   │   ├── journal/page.tsx          # אנחנו (Polaroid Timeline + Milestones)
│   │   ├── games/page.tsx            # משחקים (Truth or Dare, Couple Quiz, This or That)
│   │   ├── draw/page.tsx             # Shared HTML5 Canvas (Paper & Photo overlay)
│   │   ├── hearts/page.tsx           # Full-screen Live Hearts broadcast stage
│   │   ├── letters/page.tsx          # Open When Letters (Wax-sealed envelopes)
│   │   ├── settings/page.tsx         # Theme toggle, profile, invite code, Web Push, Demo switcher
│   │   └── api/
│   │       ├── geocode/reverse/route.ts   # Nominatim reverse-geocode proxy
│   │       └── push/
│   │           ├── subscribe/route.ts     # Save / delete push_subscriptions
│   │           └── notify/route.ts        # Authenticate caller & send VAPID push to partner
│   ├── components/
│   │   ├── shell/
│   │   │   ├── AppShell.tsx          # Mobile 430px container, BottomNav, Push prompt banner
│   │   │   ├── BottomNav.tsx         # 3-tab RTL navigation (היום / אנחנו / משחקים)
│   │   │   └── ThemeProvider.tsx     # Syncs data-theme="her"|"him" on <html>
│   │   ├── home/
│   │   │   ├── CoupleHeroTimer.tsx   # Overlapping avatars + live DD:HH:MM:SS counter
│   │   │   ├── DistanceCard.tsx      # One-time "עדכן מיקום" + Haversine km + city
│   │   │   ├── DailyQuestionCard.tsx # Deep burgundy locked/reveal card
│   │   │   └── LatestNoteCard.tsx    # Partner's latest drawing/note preview
│   │   ├── canvas/
│   │   │   └── DrawingStudio.tsx     # Touch HTML5 canvas + photo underlay + color/brush dock
│   │   ├── hearts/
│   │   │   └── LiveHeartsStage.tsx   # Floating hearts animation + Realtime Broadcast
│   │   ├── letters/
│   │   │   ├── EnvelopeCard.tsx      # Cream envelope + crimson heart wax seal
│   │   │   └── LetterModal.tsx       # 3-stage paper unfold Framer Motion modal
│   │   ├── journal/
│   │   │   └── PolaroidCard.tsx      # Tilted Polaroid frame + milestone badge
│   │   └── games/
│   │       ├── TruthOrDareGame.tsx   # Spinning bottle + Hebrew deck
│   │       ├── CoupleQuizGame.tsx    # Create & answer personal quizzes
│   │       └── ThisOrThatGame.tsx    # Real-time synced binary choices
│   └── lib/
│       ├── data/
│       │   ├── types.ts              # Domain TypeScript interfaces
│       │   ├── repository.ts         # Unified AppRepository interface + mode selector
│       │   ├── supabaseRepo.ts       # Live Supabase queries, Storage, Realtime
│       │   └── demoRepo.ts           # Pre-seeded localStorage + BroadcastChannel fallback
│       ├── supabase/
│       │   ├── client.ts             # Browser client (@supabase/ssr)
│       │   ├── server.ts             # Server client for Route Handlers & Server Components
│       │   └── middleware.ts         # Session refresh & onboarding route guard
│       ├── push.ts                   # Client PushSubscription & iOS standalone helpers
│       ├── hebrew.ts                 # Dynamic partner_nickname & gender-aware copy formatter
│       ├── distance.ts               # Haversine formula + Hebrew distance formatter
│       └── image.ts                  # Client-side Canvas compression before Storage upload
├── next.config.ts
├── package.json
└── .env.local.example
```

---

## 3. Complete `supabase/schema.sql`

The entire database schema, security helper functions, 2-partner cap trigger, strict RLS policies, Realtime publication, and Storage bucket policies are defined below.

```sql
-- ============================================================================
-- מיאמור (MiAmor) — Supabase PostgreSQL Schema, Strict 2-User RLS & Storage
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.couples (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_code text NOT NULL UNIQUE CHECK (invite_code ~ '^[A-Z0-9]{6}$'),
  relationship_start_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  couple_id uuid REFERENCES public.couples(id) ON DELETE SET NULL,
  display_name text NOT NULL DEFAULT '',
  avatar_url text,
  gender_role text NOT NULL DEFAULT 'her' CHECK (gender_role IN ('her', 'him')),
  theme_mode text NOT NULL DEFAULT 'her' CHECK (theme_mode IN ('her', 'him')),
  partner_nickname text NOT NULL DEFAULT '',
  last_lat double precision,
  last_lng double precision,
  last_city text,
  last_location_at timestamptz,
  onboarding_completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_couple_id ON public.profiles(couple_id);

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  couple_id uuid REFERENCES public.couples(id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_couple_user
  ON public.push_subscriptions(couple_id, user_id);

CREATE TABLE IF NOT EXISTS public.daily_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_he text NOT NULL,
  category text NOT NULL DEFAULT 'romantic' CHECK (category IN ('romantic', 'deep', 'playful')),
  sort_order integer NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.daily_question_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id uuid NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.daily_questions(id) ON DELETE CASCADE,
  question_date date NOT NULL DEFAULT CURRENT_DATE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  answer_text text NOT NULL CHECK (char_length(trim(answer_text)) > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (couple_id, question_date, user_id)
);

CREATE INDEX IF NOT EXISTS idx_dqa_couple_date
  ON public.daily_question_answers(couple_id, question_date);

CREATE TABLE IF NOT EXISTS public.notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id uuid NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  note_type text NOT NULL CHECK (note_type IN ('drawing', 'photo_drawing', 'text')),
  image_path text,
  caption text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notes_couple_created
  ON public.notes(couple_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.heart_daily_counts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id uuid NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  heart_date date NOT NULL DEFAULT CURRENT_DATE,
  count integer NOT NULL DEFAULT 0 CHECK (count >= 0),
  last_push_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (couple_id, sender_id, heart_date)
);

CREATE TABLE IF NOT EXISTS public.open_when_letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id uuid NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(trim(title)) > 0),
  body text NOT NULL CHECK (char_length(trim(body)) > 0),
  unlock_at timestamptz,
  is_opened boolean NOT NULL DEFAULT false,
  opened_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_letters_couple_created
  ON public.open_when_letters(couple_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id uuid NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) > 0),
  caption text NOT NULL DEFAULT '',
  photo_path text NOT NULL,
  memory_date date NOT NULL DEFAULT CURRENT_DATE,
  is_milestone boolean NOT NULL DEFAULT false,
  milestone_label text,
  rotation_deg numeric(3,1) NOT NULL DEFAULT 0.0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_journal_couple_date
  ON public.journal_entries(couple_id, memory_date DESC, created_at DESC);

CREATE TABLE IF NOT EXISTS public.quiz_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id uuid NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question_text text NOT NULL,
  options jsonb NOT NULL CHECK (jsonb_typeof(options) = 'array' AND jsonb_array_length(options) BETWEEN 2 AND 4),
  correct_index smallint NOT NULL CHECK (correct_index >= 0 AND correct_index <= 3),
  partner_answer_index smallint CHECK (partner_answer_index >= 0 AND partner_answer_index <= 3),
  answered_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  answered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.this_or_that_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id uuid NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  prompt_key text NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  choice text NOT NULL CHECK (choice IN ('a', 'b')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (couple_id, prompt_key, user_id)
);

CREATE TABLE IF NOT EXISTS public.truth_or_dare_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id uuid NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  picker_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mode text NOT NULL CHECK (mode IN ('truth', 'dare')),
  prompt_text text NOT NULL,
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. SECURITY HELPER FUNCTIONS & TRIGGERS
-- ----------------------------------------------------------------------------

-- Returns the authenticated user's couple_id without causing RLS recursion
CREATE OR REPLACE FUNCTION public.current_couple_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT couple_id
  FROM public.profiles
  WHERE id = auth.uid()
  LIMIT 1;
$$;

-- Checks whether auth.uid() has submitted an answer for p_date
CREATE OR REPLACE FUNCTION public.has_answered_daily_question(p_couple_id uuid, p_date date)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.daily_question_answers
    WHERE couple_id = p_couple_id
      AND question_date = p_date
      AND user_id = auth.uid()
  );
$$;

-- Safe status RPC so a user sees "{nickname} כבר ענה/תה" WITHOUT exposing answer_text
CREATE OR REPLACE FUNCTION public.get_daily_question_status(p_date date DEFAULT CURRENT_DATE)
RETURNS TABLE (
  my_answered boolean,
  partner_answered boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_couple_id uuid;
BEGIN
  v_couple_id := public.current_couple_id();
  IF v_couple_id IS NULL THEN
    RETURN QUERY SELECT false, false;
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    EXISTS (
      SELECT 1 FROM public.daily_question_answers
      WHERE couple_id = v_couple_id AND question_date = p_date AND user_id = auth.uid()
    ) AS my_answered,
    EXISTS (
      SELECT 1 FROM public.daily_question_answers
      WHERE couple_id = v_couple_id AND question_date = p_date AND user_id <> auth.uid()
    ) AS partner_answered;
END;
$$;

-- Auto-create profile row when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id)
  VALUES (NEW.id)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Keep updated_at current
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Strict 2-Partner Enforcement Trigger on profiles.couple_id
CREATE OR REPLACE FUNCTION public.enforce_max_two_partners()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  IF NEW.couple_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.couple_id IS NOT DISTINCT FROM NEW.couple_id THEN
    RETURN NEW;
  END IF;

  SELECT count(*) INTO v_count
  FROM public.profiles
  WHERE couple_id = NEW.couple_id
    AND id <> NEW.id;

  IF v_count >= 2 THEN
    RAISE EXCEPTION 'COUPLE_FULL: A couple may contain at most 2 partners.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_max_two_partners ON public.profiles;
CREATE TRIGGER trg_enforce_max_two_partners
  BEFORE INSERT OR UPDATE OF couple_id ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.enforce_max_two_partners();

-- Atomic couple creation with unambiguous 6-char invite code
CREATE OR REPLACE FUNCTION public.create_couple(p_relationship_start_date date DEFAULT CURRENT_DATE)
RETURNS public.couples
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  v_couple public.couples;
  v_attempts integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  -- If user already has a couple, return it
  SELECT c.* INTO v_couple
  FROM public.couples c
  JOIN public.profiles p ON p.couple_id = c.id
  WHERE p.id = v_uid;

  IF FOUND THEN
    RETURN v_couple;
  END IF;

  LOOP
    v_attempts := v_attempts + 1;
    v_code := '';
    FOR i IN 1..6 LOOP
      v_code := v_code || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1);
    END LOOP;

    BEGIN
      INSERT INTO public.couples (invite_code, relationship_start_date)
      VALUES (v_code, COALESCE(p_relationship_start_date, CURRENT_DATE))
      RETURNING * INTO v_couple;

      UPDATE public.profiles
      SET couple_id = v_couple.id
      WHERE id = v_uid;

      RETURN v_couple;
    EXCEPTION WHEN unique_violation THEN
      IF v_attempts >= 15 THEN
        RAISE EXCEPTION 'INVITE_CODE_GENERATION_FAILED';
      END IF;
    END;
  END LOOP;
END;
$$;

-- Atomic couple join by 6-char code (locks couple row, prevents > 2 partners)
CREATE OR REPLACE FUNCTION public.join_couple_by_code(p_invite_code text)
RETURNS public.couples
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_normalized text := upper(trim(p_invite_code));
  v_couple public.couples;
  v_member_count integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  SELECT * INTO v_couple
  FROM public.couples
  WHERE invite_code = v_normalized
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'INVALID_INVITE_CODE';
  END IF;

  SELECT count(*) INTO v_member_count
  FROM public.profiles
  WHERE couple_id = v_couple.id
    AND id <> v_uid;

  IF v_member_count >= 2 THEN
    RAISE EXCEPTION 'COUPLE_FULL';
  END IF;

  UPDATE public.profiles
  SET couple_id = v_couple.id
  WHERE id = v_uid;

  RETURN v_couple;
END;
$$;

-- Increment today's heart count atomically
CREATE OR REPLACE FUNCTION public.increment_daily_hearts(p_delta integer DEFAULT 1)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_couple_id uuid := public.current_couple_id();
  v_new_count integer;
BEGIN
  IF v_uid IS NULL OR v_couple_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  INSERT INTO public.heart_daily_counts (couple_id, sender_id, heart_date, count, updated_at)
  VALUES (v_couple_id, v_uid, CURRENT_DATE, GREATEST(1, p_delta), now())
  ON CONFLICT (couple_id, sender_id, heart_date)
  DO UPDATE SET
    count = public.heart_daily_counts.count + GREATEST(1, p_delta),
    updated_at = now()
  RETURNING count INTO v_new_count;

  RETURN v_new_count;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. ENABLE ROW LEVEL SECURITY & POLICIES
-- ----------------------------------------------------------------------------

ALTER TABLE public.couples ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_question_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.heart_daily_counts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.open_when_letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.this_or_that_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.truth_or_dare_history ENABLE ROW LEVEL SECURITY;

-- COUPLES
CREATE POLICY "couples_select_member" ON public.couples
  FOR SELECT TO authenticated
  USING (id = public.current_couple_id());

CREATE POLICY "couples_update_member" ON public.couples
  FOR UPDATE TO authenticated
  USING (id = public.current_couple_id())
  WITH CHECK (id = public.current_couple_id());

-- PROFILES (read self + partner in same couple; write self only; couple_id mutated via RPCs)
CREATE POLICY "profiles_select_couple" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR (couple_id IS NOT NULL AND couple_id = public.current_couple_id())
  );

CREATE POLICY "profiles_insert_self" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_update_self" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND (couple_id IS NULL OR couple_id = public.current_couple_id())
  );

-- PUSH SUBSCRIPTIONS (strictly self-owned)
CREATE POLICY "push_sub_select_self" ON public.push_subscriptions
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "push_sub_insert_self" ON public.push_subscriptions
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND (couple_id IS NULL OR couple_id = public.current_couple_id()));

CREATE POLICY "push_sub_update_self" ON public.push_subscriptions
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "push_sub_delete_self" ON public.push_subscriptions
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- DAILY QUESTIONS (read-only catalog for authenticated users)
CREATE POLICY "daily_questions_select_all" ON public.daily_questions
  FOR SELECT TO authenticated
  USING (true);

-- DAILY QUESTION ANSWERS (partner's text hidden until auth.uid() has answered that date!)
CREATE POLICY "dqa_select_locked_reveal" ON public.daily_question_answers
  FOR SELECT TO authenticated
  USING (
    couple_id = public.current_couple_id()
    AND (
      user_id = auth.uid()
      OR public.has_answered_daily_question(couple_id, question_date)
    )
  );

CREATE POLICY "dqa_insert_self" ON public.daily_question_answers
  FOR INSERT TO authenticated
  WITH CHECK (
    couple_id = public.current_couple_id()
    AND user_id = auth.uid()
  );

CREATE POLICY "dqa_update_self" ON public.daily_question_answers
  FOR UPDATE TO authenticated
  USING (couple_id = public.current_couple_id() AND user_id = auth.uid())
  WITH CHECK (couple_id = public.current_couple_id() AND user_id = auth.uid());

-- NOTES (Shared Canvas & Notes)
CREATE POLICY "notes_couple_all" ON public.notes
  FOR ALL TO authenticated
  USING (couple_id = public.current_couple_id())
  WITH CHECK (couple_id = public.current_couple_id() AND author_id = auth.uid());

-- HEART DAILY COUNTS
CREATE POLICY "hearts_select_couple" ON public.heart_daily_counts
  FOR SELECT TO authenticated
  USING (couple_id = public.current_couple_id());

CREATE POLICY "hearts_insert_self" ON public.heart_daily_counts
  FOR INSERT TO authenticated
  WITH CHECK (couple_id = public.current_couple_id() AND sender_id = auth.uid());

CREATE POLICY "hearts_update_self" ON public.heart_daily_counts
  FOR UPDATE TO authenticated
  USING (couple_id = public.current_couple_id() AND sender_id = auth.uid())
  WITH CHECK (couple_id = public.current_couple_id() AND sender_id = auth.uid());

-- OPEN WHEN LETTERS
CREATE POLICY "letters_select_couple" ON public.open_when_letters
  FOR SELECT TO authenticated
  USING (couple_id = public.current_couple_id());

CREATE POLICY "letters_insert_author" ON public.open_when_letters
  FOR INSERT TO authenticated
  WITH CHECK (couple_id = public.current_couple_id() AND author_id = auth.uid());

CREATE POLICY "letters_update_couple" ON public.open_when_letters
  FOR UPDATE TO authenticated
  USING (couple_id = public.current_couple_id())
  WITH CHECK (couple_id = public.current_couple_id());

CREATE POLICY "letters_delete_author" ON public.open_when_letters
  FOR DELETE TO authenticated
  USING (couple_id = public.current_couple_id() AND author_id = auth.uid());

-- JOURNAL ENTRIES
CREATE POLICY "journal_select_couple" ON public.journal_entries
  FOR SELECT TO authenticated
  USING (couple_id = public.current_couple_id());

CREATE POLICY "journal_insert_couple" ON public.journal_entries
  FOR INSERT TO authenticated
  WITH CHECK (couple_id = public.current_couple_id() AND author_id = auth.uid());

CREATE POLICY "journal_update_author" ON public.journal_entries
  FOR UPDATE TO authenticated
  USING (couple_id = public.current_couple_id() AND author_id = auth.uid())
  WITH CHECK (couple_id = public.current_couple_id() AND author_id = auth.uid());

CREATE POLICY "journal_delete_author" ON public.journal_entries
  FOR DELETE TO authenticated
  USING (couple_id = public.current_couple_id() AND author_id = auth.uid());

-- QUIZ QUESTIONS
CREATE POLICY "quiz_select_couple" ON public.quiz_questions
  FOR SELECT TO authenticated
  USING (couple_id = public.current_couple_id());

CREATE POLICY "quiz_insert_author" ON public.quiz_questions
  FOR INSERT TO authenticated
  WITH CHECK (couple_id = public.current_couple_id() AND author_id = auth.uid());

CREATE POLICY "quiz_update_couple" ON public.quiz_questions
  FOR UPDATE TO authenticated
  USING (couple_id = public.current_couple_id())
  WITH CHECK (couple_id = public.current_couple_id());

-- THIS OR THAT VOTES
CREATE POLICY "tot_select_couple" ON public.this_or_that_votes
  FOR SELECT TO authenticated
  USING (couple_id = public.current_couple_id());

CREATE POLICY "tot_write_self" ON public.this_or_that_votes
  FOR ALL TO authenticated
  USING (couple_id = public.current_couple_id() AND user_id = auth.uid())
  WITH CHECK (couple_id = public.current_couple_id() AND user_id = auth.uid());

-- TRUTH OR DARE HISTORY
CREATE POLICY "tod_select_couple" ON public.truth_or_dare_history
  FOR SELECT TO authenticated
  USING (couple_id = public.current_couple_id());

CREATE POLICY "tod_insert_couple" ON public.truth_or_dare_history
  FOR INSERT TO authenticated
  WITH CHECK (couple_id = public.current_couple_id() AND picker_id = auth.uid());

CREATE POLICY "tod_update_couple" ON public.truth_or_dare_history
  FOR UPDATE TO authenticated
  USING (couple_id = public.current_couple_id())
  WITH CHECK (couple_id = public.current_couple_id());

-- ----------------------------------------------------------------------------
-- 4. SUPABASE REALTIME PUBLICATION
-- ----------------------------------------------------------------------------

ALTER PUBLICATION supabase_realtime ADD TABLE
  public.profiles,
  public.daily_question_answers,
  public.notes,
  public.heart_daily_counts,
  public.open_when_letters,
  public.journal_entries,
  public.quiz_questions,
  public.this_or_that_votes,
  public.truth_or_dare_history;

-- ----------------------------------------------------------------------------
-- 5. SUPABASE STORAGE BUCKETS & STRICT COUPLE RLS
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars',  'avatars',  false, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('drawings', 'drawings', false, 4194304, ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('journal',  'journal',  false, 6291456, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- AVATARS: folder[1] = user_id
CREATE POLICY "avatars_read_couple" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id::text = (storage.foldername(name))[1]
          AND p.couple_id = public.current_couple_id()
      )
    )
  );

CREATE POLICY "avatars_write_self" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "avatars_update_self" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

-- DRAWINGS & JOURNAL: folder[1] = couple_id
CREATE POLICY "couple_media_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id IN ('drawings', 'journal')
    AND (storage.foldername(name))[1] = public.current_couple_id()::text
  );

CREATE POLICY "couple_media_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('drawings', 'journal')
    AND (storage.foldername(name))[1] = public.current_couple_id()::text
  );

CREATE POLICY "couple_media_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id IN ('drawings', 'journal')
    AND (storage.foldername(name))[1] = public.current_couple_id()::text
  );

-- ----------------------------------------------------------------------------
-- 6. INITIAL HEBREW DAILY QUESTIONS SEED (SAMPLE STARTER SET)
-- ----------------------------------------------------------------------------

INSERT INTO public.daily_questions (question_he, category, sort_order) VALUES
  ('מה הרגע הקטן מהשבוע האחרון שהכי גרם לך לחייך בגללי?', 'romantic', 1),
  ('איזה דייט חלומי עוד לא עשינו ביחד והיית רוצה שנתכנן החודש?', 'romantic', 2),
  ('מה הדבר שהכי מרגיע אותך כשאנחנו מתחבקים בסוף יום ארוך?', 'deep', 3),
  ('אם היינו יכולים לטוס מחר בבוקר ל-48 שעות, לאן היינו ממריאים?', 'playful', 4),
  ('איזה שיר תמיד יזכיר לך אותנו?', 'romantic', 5),
  ('מה המחמאה הכי טובה שקיבלת ממני אי פעם?', 'deep', 6),
  ('איזו תכונה שלי הכי מפתיעה אותך לטובה גם היום?', 'deep', 7)
ON CONFLICT (sort_order) DO NOTHING;
```

---

## 4. Supabase Storage Media & Optimization Strategy

- **Private Buckets Only:** `avatars` (2 MB limit), `drawings` (4 MB limit), `journal` (6 MB limit).
- **Signed URLs:** Client requests short-lived signed URLs (`createSignedUrl(path, 3600)`) so private photos are never exposed on public URLs.
- **Client-Side Compression (`src/lib/image.ts`):** Before uploading avatars or Polaroid photos, resize to max `1200px` on the longest edge and encode as `image/webp` (`quality: 0.84`) with JPEG fallback for older iOS WebViews, keeping couple storage well under Supabase's 1 GB free tier.

---

## 5. Supabase Realtime & Live Hearts Architecture

1. **Ephemeral Broadcast Channel (`couple:{couple_id}:hearts`):**
   - Payload: `{ event: 'heart_tap', senderId, senderNickname, xRatio, hueOffset, sentAt }`.
   - Zero database writes per tap; renders floating hearts simultaneously on both partners' screens in <100ms.
   - Daily counter persistence uses a debounced client batch calling `supabase.rpc('increment_daily_hearts', { p_delta })` every 1.5s or on page blur.
   - Push notification (`POST /api/push/notify` with `type: 'heart'`) is server-throttled via `heart_daily_counts.last_push_at` to at most **1 push per 60 seconds** so tapping 20 hearts sends 1 loving ping instead of 20 notifications.
2. **Postgres Changes Channel (`couple:{couple_id}:db`):**
   - Subscribes to `INSERT`/`UPDATE` filtered by `couple_id=eq.${coupleId}` on `notes`, `daily_question_answers`, `profiles`, `open_when_letters`, `journal_entries`, `quiz_questions`, and `this_or_that_votes`.
   - On `daily_question_answers` insert by partner, calls `get_daily_question_status` and re-queries revealed answers if both answered.

---

## 6. Native Web Push API (VAPID) — Android Chrome & iOS Safari 16.4+

### 6.1 Environment Variables
Generate once during setup:
```bash
npx web-push generate-vapid-keys
```

| Variable | Scope | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Client + Server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client + Server | Supabase anon/publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server Only | Used inside `/api/push/notify` to read partner's `push_subscriptions` and prune `410 Gone` endpoints |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Client + Server | Base64URL VAPID public key for `pushManager.subscribe` |
| `VAPID_PRIVATE_KEY` | Server Only | VAPID private key for `web-push` |
| `VAPID_SUBJECT` | Server Only | e.g. `mailto:hello@miamor.app` |

### 6.2 API Route Contracts
- **`POST /api/push/subscribe`:** Validates Supabase session (`supabase.auth.getUser()`), upserts `{ user_id, couple_id, endpoint, p256dh, auth, user_agent }` into `push_subscriptions`.
- **`DELETE /api/push/subscribe`:** Removes caller's endpoint on toggle-off.
- **`POST /api/push/notify`:**
  - Accepts `{ type: 'note' | 'heart' | 'letter' | 'daily_question' | 'quiz', url?: string }`.
  - Verifies caller's `profiles.couple_id`, queries the **partner's** profile (`couple_id = caller.couple_id AND id <> caller.id`) and partner's `push_subscriptions` via server admin client.
  - Formats localized Hebrew payload using **partner's `partner_nickname` for the caller** and **caller's `gender_role`** (e.g., `"{nickname} השאירה לך פתק 💌"`).
  - Sends via `webpush.sendNotification(...)` and deletes any subscription returning HTTP `404` or `410`.
- **`GET /api/geocode/reverse?lat=..&lng=..`:**
  - Authenticated proxy calling `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=...&lon=...&accept-language=he` with compliant `User-Agent: MiAmorCouplesPWA/1.0`, returning `{ city }`.

### 6.3 Service Worker (`public/sw.js`) & iOS Safari 16.4+ Compliance
- **`push` event:** Parses JSON `{ title, body, url, tag }`, shows notification with `dir: 'rtl'`, `lang: 'he'`, `icon: '/icons/icon-192.png'`, `badge: '/icons/icon-192.png'`.
- **`notificationclick` event:** Closes notification, focuses an existing matching PWA client window and navigates to `data.url`, or calls `clients.openWindow(url)`.
- **iOS Requirements:**
  - `manifest.json` sets `"display": "standalone"`, `"dir": "rtl"`, `"lang": "he"`, `"start_url": "/"`.
  - `layout.tsx` includes `apple-mobile-web-app-capable` and `apple-touch-icon`.
  - Settings & Home detect iOS Safari non-standalone (`!window.matchMedia('(display-mode: standalone)').matches && !navigator.standalone`) and show a clear Hebrew guide: **שתף ← הוסף למסך הבית** before prompting `Notification.requestPermission()` on user gesture.

---

## 7. One-Time Location Check-in Privacy Model

- **Zero background tracking:** `navigator.geolocation.watchPosition` is never used anywhere in the codebase.
- **User-initiated check-in only:** Clicking `"עדכן מיקום"` triggers `navigator.geolocation.getCurrentPosition(..., { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 })`.
- Stores `last_lat`, `last_lng`, `last_city`, and `last_location_at` on `profiles`, and computes partner-to-partner distance client-side with the Haversine formula (`src/lib/distance.ts`).

---

## 8. Local Demo / Fallback Mode Architecture

When `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` are absent (or set to placeholder values), `src/lib/data/repository.ts` automatically selects `demoRepo`:
- **Persistence:** Hydrates a complete pre-seeded couple in `localStorage` (`miamor_demo_state_v1`):
  - **נועה** (`her`, nickname for partner: `"אהובי"`, city: `"תל אביב"`)
  - **דניאל** (`him`, nickname for partner: `"יפה שלי"`, city: `"הרצליה"`)
  - Pre-seeded relationship start date, 3 Polaroid journal memories (including `"שנה ביחד"`), 2 Open When sealed envelopes, 1 sample drawing note, and 1 partner-answered Daily Question ready for the user to unlock!
- **Cross-Tab Realtime Simulation:** Uses browser `BroadcastChannel('miamor-demo')` so opening two browser tabs (one switched to `נועה` and one to `דניאל` in Settings) delivers **live floating hearts**, **Daily Question reveals**, and **This or That matches** in real time even before connecting Supabase.
- **Clear Banner:** Subtle non-intrusive indicator in Settings showing *"מצב הדגמה מקומי (ללא חיבור Supabase)"*.
