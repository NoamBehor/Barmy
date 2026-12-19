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
  created_by uuid,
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

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'couples_created_by_fkey'
  ) THEN
    ALTER TABLE public.couples
      ADD CONSTRAINT couples_created_by_fkey
      FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_couples_created_by ON public.couples(created_by);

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
  category text NOT NULL DEFAULT 'romantic' CHECK (category IN ('romantic', 'deep', 'playful', 'mixed')),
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
  UNIQUE (couple_id, question_date, question_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_dqa_couple_date
  ON public.daily_question_answers(couple_id, question_date);

CREATE INDEX IF NOT EXISTS idx_dqa_couple_date_question
  ON public.daily_question_answers(couple_id, question_date, question_id);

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

CREATE OR REPLACE FUNCTION public.has_answered_daily_question(
  p_couple_id uuid,
  p_date date,
  p_question_id uuid
)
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
      AND question_id = p_question_id
      AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.get_daily_question_statuses(p_date date DEFAULT CURRENT_DATE)
RETURNS TABLE (
  question_id uuid,
  sort_order integer,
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
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    dqa.question_id,
    dq.sort_order,
    bool_or(dqa.user_id = auth.uid()) AS my_answered,
    bool_or(dqa.user_id <> auth.uid()) AS partner_answered
  FROM public.daily_question_answers dqa
  JOIN public.daily_questions dq ON dq.id = dqa.question_id
  WHERE dqa.couple_id = v_couple_id
    AND dqa.question_date = p_date
  GROUP BY dqa.question_id, dq.sort_order;
END;
$$;

REVOKE ALL ON FUNCTION public.get_daily_question_statuses(date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_daily_question_statuses(date) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_daily_question_status(
  p_date date DEFAULT CURRENT_DATE,
  p_question_id uuid DEFAULT NULL
)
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
      WHERE couple_id = v_couple_id
        AND question_date = p_date
        AND (p_question_id IS NULL OR question_id = p_question_id)
        AND user_id = auth.uid()
    ) AS my_answered,
    EXISTS (
      SELECT 1 FROM public.daily_question_answers
      WHERE couple_id = v_couple_id
        AND question_date = p_date
        AND (p_question_id IS NULL OR question_id = p_question_id)
        AND user_id <> auth.uid()
    ) AS partner_answered;
END;
$$;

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

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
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

CREATE OR REPLACE FUNCTION public.enforce_joiner_opposite_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_created_by uuid;
  v_creator_role text;
  v_creator_completed boolean;
  v_opposite text;
BEGIN
  IF NEW.couple_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Fire only when a user is committing onboarding for the first time
  IF NOT (NEW.onboarding_completed = true AND COALESCE(OLD.onboarding_completed, false) = false) THEN
    RETURN NEW;
  END IF;

  SELECT created_by INTO v_created_by
  FROM public.couples
  WHERE id = NEW.couple_id;

  -- Never lock or alter the couple creator
  IF v_created_by IS NOT NULL AND NEW.id = v_created_by THEN
    RETURN NEW;
  END IF;

  IF v_created_by IS NOT NULL THEN
    SELECT gender_role, onboarding_completed
      INTO v_creator_role, v_creator_completed
    FROM public.profiles
    WHERE id = v_created_by;
  ELSE
    SELECT gender_role, onboarding_completed
      INTO v_creator_role, v_creator_completed
    FROM public.profiles
    WHERE couple_id = NEW.couple_id
      AND id <> NEW.id
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;

  IF v_creator_completed = true AND v_creator_role IN ('her', 'him') THEN
    v_opposite := CASE WHEN v_creator_role = 'him' THEN 'her' ELSE 'him' END;
    IF NEW.gender_role = v_creator_role THEN
      NEW.gender_role := v_opposite;
    END IF;
    IF NEW.theme_mode = v_creator_role THEN
      NEW.theme_mode := v_opposite;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_joiner_opposite_role ON public.profiles;
CREATE TRIGGER trg_enforce_joiner_opposite_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.enforce_joiner_opposite_role();

CREATE OR REPLACE FUNCTION public.preview_invite_role(p_invite_code text)
RETURNS TABLE (
  valid boolean,
  is_full boolean,
  inviter_role text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_normalized text := upper(trim(coalesce(p_invite_code, '')));
  v_couple public.couples;
  v_member_count integer;
  v_creator_role text;
  v_creator_completed boolean;
BEGIN
  IF length(v_normalized) <> 6 THEN
    RETURN QUERY SELECT false, false, NULL::text;
    RETURN;
  END IF;

  SELECT * INTO v_couple
  FROM public.couples
  WHERE invite_code = v_normalized
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, false, NULL::text;
    RETURN;
  END IF;

  SELECT count(*) INTO v_member_count
  FROM public.profiles
  WHERE couple_id = v_couple.id;

  IF v_member_count >= 2 THEN
    RETURN QUERY SELECT true, true, NULL::text;
    RETURN;
  END IF;

  IF v_couple.created_by IS NOT NULL THEN
    SELECT p.gender_role, p.onboarding_completed
      INTO v_creator_role, v_creator_completed
    FROM public.profiles p
    WHERE p.id = v_couple.created_by
    LIMIT 1;
  ELSE
    SELECT p.gender_role, p.onboarding_completed
      INTO v_creator_role, v_creator_completed
    FROM public.profiles p
    WHERE p.couple_id = v_couple.id
    ORDER BY p.created_at ASC
    LIMIT 1;
  END IF;

  IF COALESCE(v_creator_completed, false) = true AND v_creator_role IN ('her', 'him') THEN
    RETURN QUERY SELECT true, false, v_creator_role;
  ELSE
    RETURN QUERY SELECT true, false, NULL::text;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.preview_invite_role(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.preview_invite_role(text) TO anon, authenticated;

DROP FUNCTION IF EXISTS public.create_couple(date);
CREATE OR REPLACE FUNCTION public.create_couple(
  p_relationship_start_date date DEFAULT CURRENT_DATE,
  p_creator_role text DEFAULT NULL
)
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
  v_role text := NULL;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  IF p_creator_role IN ('her', 'him') THEN
    v_role := p_creator_role;
  END IF;

  SELECT c.* INTO v_couple
  FROM public.couples c
  JOIN public.profiles p ON p.couple_id = c.id
  WHERE p.id = v_uid;

  IF FOUND THEN
    IF v_couple.created_by IS NULL THEN
      UPDATE public.couples
      SET created_by = v_uid
      WHERE id = v_couple.id
      RETURNING * INTO v_couple;
    END IF;
    IF v_role IS NOT NULL THEN
      UPDATE public.profiles
      SET gender_role = v_role, theme_mode = v_role
      WHERE id = v_uid;
    END IF;
    RETURN v_couple;
  END IF;

  LOOP
    v_attempts := v_attempts + 1;
    v_code := '';
    FOR i IN 1..6 LOOP
      v_code := v_code || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1);
    END LOOP;

    BEGIN
      INSERT INTO public.couples (invite_code, relationship_start_date, created_by)
      VALUES (v_code, COALESCE(p_relationship_start_date, CURRENT_DATE), v_uid)
      RETURNING * INTO v_couple;

      UPDATE public.profiles
      SET couple_id = v_couple.id,
          gender_role = COALESCE(v_role, gender_role),
          theme_mode = COALESCE(v_role, theme_mode)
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

CREATE OR REPLACE FUNCTION public.join_couple_by_code(p_invite_code text)
RETURNS public.couples
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_normalized text := upper(trim(coalesce(p_invite_code, '')));
  v_couple public.couples;
  v_member_count integer;
  v_creator_role text;
  v_creator_completed boolean;
  v_forced_role text;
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

  IF v_couple.created_by IS NOT NULL AND v_couple.created_by <> v_uid THEN
    SELECT gender_role, onboarding_completed
      INTO v_creator_role, v_creator_completed
    FROM public.profiles
    WHERE id = v_couple.created_by;
  ELSE
    SELECT gender_role, onboarding_completed
      INTO v_creator_role, v_creator_completed
    FROM public.profiles
    WHERE couple_id = v_couple.id
      AND id <> v_uid
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;

  IF v_creator_role IS NOT NULL AND COALESCE(v_creator_completed, false) = false THEN
    RAISE EXCEPTION 'CREATOR_NOT_READY';
  END IF;

  IF COALESCE(v_creator_completed, false) = true AND v_creator_role IN ('her', 'him') THEN
    v_forced_role := CASE WHEN v_creator_role = 'him' THEN 'her' ELSE 'him' END;
    UPDATE public.profiles
    SET couple_id = v_couple.id,
        gender_role = v_forced_role,
        theme_mode = v_forced_role
    WHERE id = v_uid;
  ELSE
    UPDATE public.profiles
    SET couple_id = v_couple.id
    WHERE id = v_uid;
  END IF;

  RETURN v_couple;
END;
$$;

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

CREATE POLICY "couples_select_member" ON public.couples
  FOR SELECT TO authenticated
  USING (id = public.current_couple_id());

CREATE POLICY "couples_update_member" ON public.couples
  FOR UPDATE TO authenticated
  USING (id = public.current_couple_id())
  WITH CHECK (id = public.current_couple_id());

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

CREATE POLICY "daily_questions_select_all" ON public.daily_questions
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "dqa_select_locked_reveal" ON public.daily_question_answers
  FOR SELECT TO authenticated
  USING (
    couple_id = public.current_couple_id()
    AND (
      user_id = auth.uid()
      OR public.has_answered_daily_question(couple_id, question_date, question_id)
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

CREATE POLICY "notes_select_couple" ON public.notes
  FOR SELECT TO authenticated
  USING (couple_id = public.current_couple_id());

CREATE POLICY "notes_insert_author" ON public.notes
  FOR INSERT TO authenticated
  WITH CHECK (couple_id = public.current_couple_id() AND author_id = auth.uid());

CREATE POLICY "notes_update_author" ON public.notes
  FOR UPDATE TO authenticated
  USING (couple_id = public.current_couple_id() AND author_id = auth.uid())
  WITH CHECK (couple_id = public.current_couple_id() AND author_id = auth.uid());

CREATE POLICY "notes_delete_author" ON public.notes
  FOR DELETE TO authenticated
  USING (couple_id = public.current_couple_id() AND author_id = auth.uid());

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
  USING (couple_id = public.current_couple_id() AND author_id = auth.uid() AND is_opened = false);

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

CREATE POLICY "tot_select_couple" ON public.this_or_that_votes
  FOR SELECT TO authenticated
  USING (couple_id = public.current_couple_id());

CREATE POLICY "tot_write_self" ON public.this_or_that_votes
  FOR ALL TO authenticated
  USING (couple_id = public.current_couple_id() AND user_id = auth.uid())
  WITH CHECK (couple_id = public.current_couple_id() AND user_id = auth.uid());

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
-- 6. MIXED HEBREW DAILY QUESTIONS SEED (21 QUESTIONS ACROSS 3 CATEGORIES)
-- ----------------------------------------------------------------------------

INSERT INTO public.daily_questions (question_he, category, sort_order) VALUES
  ('מה הרגע הקטן מהשבוע האחרון שהכי גרם לך לחייך בגללי?', 'romantic', 1),
  ('איזה דייט חלומי עוד לא עשינו ביחד והיית רוצה שנתכנן החודש?', 'romantic', 2),
  ('איזה שיר תמיד יזכיר לך אותנו?', 'romantic', 3),
  ('אם היית יכול/ה להקפיא רגע אחד שלנו מהשנה האחרונה, איזה רגע זה היה?', 'romantic', 4),
  ('מה הדבר הכי רומנטי בעינייך שאפשר לעשות ביום רגיל לגמרי?', 'romantic', 5),
  ('איפה בעולם היית רוצה שנתעורר ביחד ביום השנה הבא שלנו?', 'romantic', 6),
  ('מה הריח או הטעם שהכי מזכיר לך את תחילת הקשר שלנו?', 'romantic', 7),
  ('מה הדבר שהכי מרגיע אותך כשאנחנו מתחבקים בסוף יום ארוך?', 'deep', 8),
  ('מה המחמאה הכי טובה שקיבלת ממני אי פעם?', 'deep', 9),
  ('איזו תכונה שלי הכי מפתיעה אותך לטובה גם היום?', 'deep', 10),
  ('מתי בפעם האחרונה הרגשת שאני ממש מבין/ה אותך בלי מילים?', 'deep', 11),
  ('מה החלום המשותף שלנו שהכי מרגש אותך לחשוב עליו?', 'deep', 12),
  ('במה את/ה מרגיש/ה שצמחתי או השתניתי לטובה מאז שאנחנו יחד?', 'deep', 13),
  ('מה עוזר לך להרגיש הכי בטוח/ה ואהוב/ה כשאנחנו מתווכחים?', 'deep', 14),
  ('אם היינו יכולים לטוס מחר בבוקר ל-48 שעות, לאן היינו ממריאים?', 'playful', 15),
  ('מה ההרגל הכי מצחיק או חמוד שלי שרק את/ה מכיר/ה?', 'playful', 16),
  ('איזו סדרה, אוכל או פינוק היית מזמין/ה לערב מושלם במיטה?', 'playful', 17),
  ('מה הדבר הכי ספונטני שבא לך שנעשה כבר בסופ"ש הקרוב?', 'playful', 18),
  ('אם היו עושים סרט על הזוגיות שלנו, איזה שיר היה מתנגן בכתוביות?', 'playful', 19),
  ('מה המבט או המשפט שלי שתמיד גורם לך להסמיק או לצחוק?', 'playful', 20),
  ('מה את/ה הכי אוהב/ת כשאנחנו עושים כשאף אחד לא מסתכל?', 'playful', 21)
ON CONFLICT (sort_order) DO NOTHING;
