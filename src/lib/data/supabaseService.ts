import { createClient } from '@/lib/supabase/client';
import type {
  Couple,
  DailyQuestionAnswer,
  DailyQuestionCategory,
  DailyQuestionStatusMap,
  GenderRole,
  InvitePreviewResult,
  JournalEntry,
  NoteItem,
  OpenWhenLetter,
  Profile,
  QuizQuestion,
  ThisOrThatVote,
  TruthOrDareHistory,
} from '@/lib/data/types';
import { dataUrlToBlob } from '@/lib/image';
import { getTodayIsoDate } from '@/lib/hebrew';
import { generateId } from '@/lib/id';

type MediaBucket = 'avatars' | 'drawings' | 'journal';

// In-memory signed URL cache (45m TTL for 60m signed URLs) to avoid slow re-signing
const SIGNED_URL_TTL_MS = 45 * 60 * 1000;
const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();

export function primeSignedUrlCache(
  bucket: MediaBucket,
  path: string | null,
  url: string | null
) {
  if (!path || !url) return;
  signedUrlCache.set(`${bucket}:${path}`, {
    url,
    expiresAt: Date.now() + SIGNED_URL_TTL_MS,
  });
}

export function invalidateSignedUrl(bucket: MediaBucket, path: string | null) {
  if (!path) return;
  signedUrlCache.delete(`${bucket}:${path}`);
}

export function clearSignedUrlCache() {
  signedUrlCache.clear();
  inFlightWorkspace = null;
}

export async function refreshSignedUrl(
  bucket: MediaBucket,
  path: string | null
): Promise<string | null> {
  if (!path || path.startsWith('http') || path.startsWith('data:') || path.startsWith('demo')) {
    return null;
  }
  invalidateSignedUrl(bucket, path);
  return resolveSignedUrlCached(bucket, path);
}

function getCachedSignedUrl(bucket: MediaBucket, path: string | null): string | null {
  if (!path) return null;
  if (path.startsWith('http') || path.startsWith('data:')) return path;
  const entry = signedUrlCache.get(`${bucket}:${path}`);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    signedUrlCache.delete(`${bucket}:${path}`);
    return null;
  }
  return entry.url;
}

async function resolveSignedUrlCached(
  bucket: MediaBucket,
  path: string | null
): Promise<string | null> {
  if (!path) return null;
  const cached = getCachedSignedUrl(bucket, path);
  if (cached) return cached;

  const supabase = createClient();
  const { data } = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
  const url = data?.signedUrl ?? null;
  if (url) primeSignedUrlCache(bucket, path, url);
  return url;
}

async function resolveSignedUrlsBatch(
  bucket: MediaBucket,
  paths: Array<string | null>
): Promise<Array<string | null>> {
  const results: Array<string | null> = new Array(paths.length).fill(null);
  const missingIndices: number[] = [];
  const missingPaths: string[] = [];

  paths.forEach((p, idx) => {
    if (!p) return;
    const cached = getCachedSignedUrl(bucket, p);
    if (cached) {
      results[idx] = cached;
    } else {
      missingIndices.push(idx);
      missingPaths.push(p);
    }
  });

  if (missingPaths.length === 0) return results;

  const supabase = createClient();
  const { data } = await supabase.storage
    .from(bucket)
    .createSignedUrls(missingPaths, 3600);

  if (data) {
    data.forEach((item, i) => {
      const idx = missingIndices[i];
      const path = missingPaths[i];
      const url = item.signedUrl ?? null;
      if (url) primeSignedUrlCache(bucket, path, url);
      results[idx] = url;
    });
  }

  return results;
}

function isTransientAuthError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { name?: string; status?: number; message?: string };
  if (err.name === 'AuthRetryableFetchError') return true;
  if (typeof err.status === 'number' && (err.status === 0 || err.status >= 500)) {
    return true;
  }
  const msg = (err.message ?? '').toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('network') ||
    msg.includes('timeout') ||
    msg.includes('load failed')
  );
}

let inFlightWorkspace: Promise<{
  user: { id: string } | null;
  profile: Profile | null;
  partner: Profile | null;
  couple: Couple | null;
  transientOffline?: boolean;
}> | null = null;

export async function fetchSupabaseWorkspace() {
  if (inFlightWorkspace) return inFlightWorkspace;

  inFlightWorkspace = (async () => {
    const supabase = createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (!user) {
      if (session?.user && isTransientAuthError(userError)) {
        return {
          user: { id: session.user.id },
          profile: null,
          partner: null,
          couple: null,
          transientOffline: true,
        };
      }
      return {
        user: null,
        profile: null,
        partner: null,
        couple: null,
        transientOffline: false,
      };
    }

    let { data: profiles } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: true });

    let list = (profiles ?? []) as Profile[];
    let profile = list.find((p) => p.id === user.id) ?? null;

    // Backfill profile row if auth user existed before on_auth_user_created trigger
    if (!profile) {
      await supabase
        .from('profiles')
        .upsert({ id: user.id }, { onConflict: 'id', ignoreDuplicates: true });
      const refetched = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: true });
      profiles = refetched.data;
      list = (profiles ?? []) as Profile[];
      profile = list.find((p) => p.id === user.id) ?? null;
    }

    let partner = list.find((p) => p.id !== user.id) ?? null;

    const myRawAvatarPath =
      profile?.avatar_url &&
      !profile.avatar_url.startsWith('http') &&
      !profile.avatar_url.startsWith('data:')
        ? profile.avatar_url
        : null;
    const partnerRawAvatarPath =
      partner?.avatar_url &&
      !partner.avatar_url.startsWith('http') &&
      !partner.avatar_url.startsWith('data:')
        ? partner.avatar_url
        : null;

    const [myAvatar, partnerAvatar, coupleRes] = await Promise.all([
      resolveSignedUrlCached('avatars', profile?.avatar_url ?? null),
      resolveSignedUrlCached('avatars', partner?.avatar_url ?? null),
      profile?.couple_id
        ? supabase
            .from('couples')
            .select('*')
            .eq('id', profile.couple_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    if (profile) {
      profile = {
        ...profile,
        avatar_path: myRawAvatarPath,
        avatar_url: myAvatar ?? profile.avatar_url,
      };
    }
    if (partner) {
      partner = {
        ...partner,
        avatar_path: partnerRawAvatarPath,
        avatar_url: partnerAvatar ?? partner.avatar_url,
      };
    }

    const couple = (coupleRes.data as Couple | null) ?? null;
    return {
      user: { id: user.id },
      profile,
      partner,
      couple,
      transientOffline: false,
    };
  })().finally(() => {
    inFlightWorkspace = null;
  });

  return inFlightWorkspace;
}

export async function fetchSupabaseProfilesOnly(myId: string): Promise<{
  profile: Profile | null;
  partner: Profile | null;
}> {
  const supabase = createClient();
  const { data: profiles } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: true });

  const list = (profiles ?? []) as Profile[];
  let profile = list.find((p) => p.id === myId) ?? null;
  let partner = list.find((p) => p.id !== myId) ?? null;

  const myRawAvatarPath =
    profile?.avatar_url &&
    !profile.avatar_url.startsWith('http') &&
    !profile.avatar_url.startsWith('data:')
      ? profile.avatar_url
      : null;
  const partnerRawAvatarPath =
    partner?.avatar_url &&
    !partner.avatar_url.startsWith('http') &&
    !partner.avatar_url.startsWith('data:')
      ? partner.avatar_url
      : null;

  const [myAvatar, partnerAvatar] = await Promise.all([
    resolveSignedUrlCached('avatars', profile?.avatar_url ?? null),
    resolveSignedUrlCached('avatars', partner?.avatar_url ?? null),
  ]);

  if (profile) {
    profile = {
      ...profile,
      avatar_path: myRawAvatarPath,
      avatar_url: myAvatar ?? profile.avatar_url,
    };
  }
  if (partner) {
    partner = {
      ...partner,
      avatar_path: partnerRawAvatarPath,
      avatar_url: partnerAvatar ?? partner.avatar_url,
    };
  }

  return { profile, partner };
}

export async function fetchSupabaseDailyQuestion(
  coupleId: string,
  myId: string
): Promise<{
  dailyStatusByQuestion: DailyQuestionStatusMap;
  dailyAnswers: DailyQuestionAnswer[];
}> {
  const supabase = createClient();
  const today = getTodayIsoDate();
  const [statusesRes, answersRes] = await Promise.all([
    supabase.rpc('get_daily_question_statuses', { p_date: today }),
    supabase
      .from('daily_question_answers')
      .select('*, daily_questions(sort_order)')
      .eq('couple_id', coupleId)
      .eq('question_date', today),
  ]);

  type JoinedRow = DailyQuestionAnswer & {
    daily_questions?: { sort_order?: number } | Array<{ sort_order?: number }> | null;
  };

  const dailyAnswers: DailyQuestionAnswer[] = ((answersRes.data ?? []) as JoinedRow[]).map(
    (row) => {
      const rel = row.daily_questions;
      const sortOrder = Array.isArray(rel) ? rel[0]?.sort_order : rel?.sort_order;
      const { daily_questions: _omit, ...rest } = row;
      void _omit;
      return {
        ...rest,
        question_sort_order: typeof sortOrder === 'number' ? sortOrder : undefined,
      };
    }
  );

  const dailyStatusByQuestion: DailyQuestionStatusMap = {};

  if (!statusesRes.error && Array.isArray(statusesRes.data)) {
    for (const s of statusesRes.data as Array<{
      sort_order?: number;
      my_answered?: boolean;
      partner_answered?: boolean;
    }>) {
      if (typeof s.sort_order === 'number') {
        dailyStatusByQuestion[s.sort_order] = {
          my_answered: Boolean(s.my_answered),
          partner_answered: Boolean(s.partner_answered),
        };
      }
    }
  } else {
    // Graceful fallback before incremental SQL migration is applied in live DB
    for (const ans of dailyAnswers) {
      const so = ans.question_sort_order;
      if (typeof so !== 'number') continue;
      const current = dailyStatusByQuestion[so] ?? {
        my_answered: false,
        partner_answered: false,
      };
      if (ans.user_id === myId) {
        current.my_answered = true;
      } else {
        current.partner_answered = true;
      }
      dailyStatusByQuestion[so] = current;
    }
  }

  return { dailyStatusByQuestion, dailyAnswers };
}

export async function fetchSupabaseNotes(coupleId: string): Promise<NoteItem[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('notes')
    .select('*')
    .eq('couple_id', coupleId)
    .order('created_at', { ascending: false })
    .limit(25);

  const rawNotes = (data ?? []) as NoteItem[];
  const signed = await resolveSignedUrlsBatch(
    'drawings',
    rawNotes.map((n) => n.image_path)
  );
  return rawNotes.map((n, idx) => ({ ...n, image_url: signed[idx] }));
}

export async function fetchSupabaseLetters(
  coupleId: string
): Promise<OpenWhenLetter[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('open_when_letters')
    .select('*')
    .eq('couple_id', coupleId)
    .order('created_at', { ascending: false });
  return (data ?? []) as OpenWhenLetter[];
}

export async function fetchSupabaseJournal(
  coupleId: string
): Promise<JournalEntry[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('journal_entries')
    .select('*')
    .eq('couple_id', coupleId)
    .order('memory_date', { ascending: false });

  const rawJournal = (data ?? []) as JournalEntry[];
  const signed = await resolveSignedUrlsBatch(
    'journal',
    rawJournal.map((j) => j.photo_path)
  );
  return rawJournal.map((entry, idx) => ({
    ...entry,
    photo_url: signed[idx] ?? undefined,
  }));
}

export async function fetchSupabaseHearts(
  coupleId: string,
  myId: string
): Promise<{ totalHeartsToday: number; myHeartsToday: number }> {
  const supabase = createClient();
  const today = getTodayIsoDate();
  const { data } = await supabase
    .from('heart_daily_counts')
    .select('sender_id, count')
    .eq('couple_id', coupleId)
    .eq('heart_date', today);

  const heartRows = (data ?? []) as Array<{ sender_id: string; count: number }>;
  return {
    totalHeartsToday: heartRows.reduce((acc, row) => acc + row.count, 0),
    myHeartsToday: heartRows.find((r) => r.sender_id === myId)?.count ?? 0,
  };
}

export async function fetchSupabaseGames(coupleId: string): Promise<{
  quizQuestions: QuizQuestion[];
  thisOrThatVotes: ThisOrThatVote[];
  truthOrDareHistory: TruthOrDareHistory[];
}> {
  const supabase = createClient();
  const [quizRes, totRes, todRes] = await Promise.all([
    supabase
      .from('quiz_questions')
      .select('*')
      .eq('couple_id', coupleId)
      .order('created_at', { ascending: false }),
    supabase.from('this_or_that_votes').select('*').eq('couple_id', coupleId),
    supabase
      .from('truth_or_dare_history')
      .select('*')
      .eq('couple_id', coupleId)
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  return {
    quizQuestions: (quizRes.data ?? []) as QuizQuestion[],
    thisOrThatVotes: (totRes.data ?? []) as ThisOrThatVote[],
    truthOrDareHistory: (todRes.data ?? []) as TruthOrDareHistory[],
  };
}

export async function fetchSupabaseCoupleData(coupleId: string, myId: string) {
  const [dq, notes, hearts, letters, journal, games] = await Promise.all([
    fetchSupabaseDailyQuestion(coupleId, myId),
    fetchSupabaseNotes(coupleId),
    fetchSupabaseHearts(coupleId, myId),
    fetchSupabaseLetters(coupleId),
    fetchSupabaseJournal(coupleId),
    fetchSupabaseGames(coupleId),
  ]);

  return {
    dailyStatusByQuestion: dq.dailyStatusByQuestion,
    dailyAnswers: dq.dailyAnswers,
    notes,
    totalHeartsToday: hearts.totalHeartsToday,
    myHeartsToday: hearts.myHeartsToday,
    letters,
    journal,
    quizQuestions: games.quizQuestions,
    thisOrThatVotes: games.thisOrThatVotes,
    truthOrDareHistory: games.truthOrDareHistory,
  };
}

export async function uploadCoupleAvatar(userId: string, dataUrl: string): Promise<string> {
  const supabase = createClient();
  const blob = await dataUrlToBlob(dataUrl);
  const path = `${userId}/avatar-${Date.now()}.webp`;
  const { error } = await supabase.storage
    .from('avatars')
    .upload(path, blob, { upsert: true, contentType: blob.type || 'image/webp' });
  if (error) throw error;
  primeSignedUrlCache('avatars', path, dataUrl);
  return path;
}

export async function uploadCoupleMedia(
  bucket: 'drawings' | 'journal',
  coupleId: string,
  dataUrl: string
): Promise<string> {
  const supabase = createClient();
  const blob = await dataUrlToBlob(dataUrl);
  const ext = blob.type.includes('webp')
    ? 'webp'
    : blob.type.includes('jpeg')
    ? 'jpg'
    : bucket === 'drawings'
    ? 'png'
    : 'webp';
  const path = `${coupleId}/${generateId()}.${ext}`;
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, blob, { contentType: blob.type || `image/${ext}` });
  if (error) throw error;
  primeSignedUrlCache(bucket, path, dataUrl);
  return path;
}

export async function saveSupabaseProfilePatch(
  userId: string,
  patch: Partial<
    Pick<
      Profile,
      | 'display_name'
      | 'avatar_url'
      | 'gender_role'
      | 'theme_mode'
      | 'partner_nickname'
      | 'last_lat'
      | 'last_lng'
      | 'last_city'
      | 'last_location_at'
      | 'onboarding_completed'
    >
  >
) {
  const supabase = createClient();
  const { error } = await supabase.from('profiles').update(patch).eq('id', userId);
  if (error) throw error;
}

export async function previewSupabaseInviteRole(
  inviteCode: string
): Promise<InvitePreviewResult> {
  const supabase = createClient();
  const normalized = inviteCode.trim().toUpperCase();
  const { data, error } = await supabase.rpc('preview_invite_role', {
    p_invite_code: normalized,
  });
  if (error) {
    throw error;
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== 'object') {
    return { valid: false, is_full: false, inviter_role: null };
  }
  const rawRole = (row as { inviter_role?: string | null }).inviter_role;
  const inviterRole: GenderRole | null =
    rawRole === 'her' || rawRole === 'him' ? rawRole : null;
  return {
    valid: Boolean((row as { valid?: boolean }).valid),
    is_full: Boolean((row as { is_full?: boolean }).is_full),
    inviter_role: inviterRole,
  };
}

export async function createSupabaseCouple(
  startDate: string,
  creatorRole?: GenderRole
): Promise<Couple> {
  const supabase = createClient();
  const args: Record<string, string> = {
    p_relationship_start_date: startDate,
  };
  if (creatorRole) {
    args.p_creator_role = creatorRole;
  }
  const { data, error } = await supabase.rpc('create_couple', args);
  if (error) {
    const code = (error as { code?: string }).code;
    const msg = error.message || '';
    // Seamless fallback if incremental SQL hasn't been applied in live DB yet
    if (
      creatorRole &&
      (code === 'PGRST202' ||
        code === '42883' ||
        msg.includes('p_creator_role') ||
        msg.includes('Could not find the function'))
    ) {
      const fallbackRes = await supabase.rpc('create_couple', {
        p_relationship_start_date: startDate,
      });
      if (fallbackRes.error) throw fallbackRes.error;
      return fallbackRes.data as Couple;
    }
    throw error;
  }
  return data as Couple;
}

export async function joinSupabaseCouple(inviteCode: string): Promise<Couple> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc('join_couple_by_code', {
    p_invite_code: inviteCode.trim().toUpperCase(),
  });
  if (error) throw error;
  return data as Couple;
}

export async function updateSupabaseCoupleStartDate(
  coupleId: string,
  startDate: string
) {
  const supabase = createClient();
  const { error } = await supabase
    .from('couples')
    .update({ relationship_start_date: startDate })
    .eq('id', coupleId);
  if (error) throw error;
}

export async function saveSupabaseDailyAnswer(
  coupleId: string,
  userId: string,
  questionId: string,
  answerText: string
) {
  const supabase = createClient();
  const today = getTodayIsoDate();
  const { error } = await supabase.from('daily_question_answers').upsert(
    {
      couple_id: coupleId,
      question_id: questionId,
      question_date: today,
      user_id: userId,
      answer_text: answerText,
    },
    { onConflict: 'couple_id,question_date,question_id,user_id' }
  );
  if (error) {
    console.error('[MiAmor] saveSupabaseDailyAnswer failed:', {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
    throw error;
  }
}

export async function getOrSeedSupabaseQuestionId(
  questionHe: string,
  category: DailyQuestionCategory,
  sortOrder: number
): Promise<string> {
  const supabase = createClient();
  const { data } = await supabase
    .from('daily_questions')
    .select('id')
    .eq('sort_order', sortOrder)
    .maybeSingle();
  if (data?.id) return data.id as string;

  // Deterministic fallback into existing 1..21 seed if seed_daily_questions.sql
  // hasn't been executed in Supabase yet, avoiding collisions across tabs
  const fallbackOrder =
    category === 'romantic'
      ? ((sortOrder % 7) + 1)
      : category === 'deep'
      ? ((sortOrder % 7) + 8)
      : category === 'playful'
      ? ((sortOrder % 7) + 15)
      : (((sortOrder + 3) % 21) + 1);

  const { data: fallbackRow } = await supabase
    .from('daily_questions')
    .select('id')
    .eq('sort_order', fallbackOrder)
    .maybeSingle();
  if (fallbackRow?.id) return fallbackRow.id as string;

  const { data: first } = await supabase
    .from('daily_questions')
    .select('id')
    .order('sort_order', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (first?.id) return first.id as string;

  const { data: inserted, error } = await supabase
    .from('daily_questions')
    .insert({ question_he: questionHe, category, sort_order: sortOrder })
    .select('id')
    .single();
  if (error) throw error;
  return inserted.id as string;
}

export type SupabaseAuthMode = {
  email: string;
  password: string;
  isSignUp: boolean;
  defaultRole?: GenderRole;
};
