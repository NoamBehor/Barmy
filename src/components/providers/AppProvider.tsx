'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { DAILY_QUESTIONS, getDailyQuestionForDate } from '@/lib/content/hebrewDecks';
import {
  loadDemoState,
  openDemoChannel,
  resetDemoState,
  saveDemoState,
  type DemoBroadcastMessage,
} from '@/lib/data/demoStore';
import {
  clearSignedUrlCache,
  createSupabaseCouple,
  fetchSupabaseCoupleData,
  fetchSupabaseDailyQuestion,
  fetchSupabaseGames,
  fetchSupabaseHearts,
  fetchSupabaseJournal,
  fetchSupabaseLetters,
  fetchSupabaseNotes,
  fetchSupabaseProfilesOnly,
  fetchSupabaseWorkspace,
  getOrSeedSupabaseQuestionId,
  joinSupabaseCouple,
  saveSupabaseDailyAnswer,
  saveSupabaseProfilePatch,
  updateSupabaseCoupleStartDate,
  uploadCoupleAvatar,
  uploadCoupleMedia,
} from '@/lib/data/supabaseService';
import type {
  Couple,
  DailyQuestionAnswer,
  DailyQuestionCategory,
  DailyQuestionStatusMap,
  DemoState,
  GenderRole,
  HeartTapBroadcast,
  JournalEntry,
  NoteItem,
  OpenWhenLetter,
  Profile,
  QuizQuestion,
  ThemeMode,
  ThisOrThatVote,
  TruthOrDareHistory,
} from '@/lib/data/types';
import { getTodayIsoDate, isLetterLocked } from '@/lib/hebrew';
import { generateId } from '@/lib/id';
import { clearOnboardingDraft } from '@/lib/onboardingDraft';
import { registerServiceWorker, triggerPartnerPush } from '@/lib/push';
import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export interface ToastItem {
  id: string;
  message: string;
}

interface AppContextValue {
  ready: boolean;
  isDemoMode: boolean;
  authenticated: boolean;
  couple: Couple | null;
  myProfile: Profile | null;
  partnerProfile: Profile | null;
  demoProfiles: Profile[];
  themeMode: ThemeMode;
  dailyStatusByQuestion: DailyQuestionStatusMap;
  dailyAnswers: DailyQuestionAnswer[];
  notes: NoteItem[];
  totalHeartsToday: number;
  myHeartsToday: number;
  letters: OpenWhenLetter[];
  journal: JournalEntry[];
  quizQuestions: QuizQuestion[];
  thisOrThatVotes: ThisOrThatVote[];
  truthOrDareHistory: TruthOrDareHistory[];
  incomingHearts: HeartTapBroadcast[];
  toasts: ToastItem[];
  showToast: (message: string) => void;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setPreviewThemeMode: (mode: ThemeMode | null) => void;
  switchDemoPartner: (userId: string) => void;
  resetDemo: () => void;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (
    email: string,
    password: string
  ) => Promise<{ needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
  createCouple: (startDate: string, creatorRole?: GenderRole) => Promise<Couple>;
  joinCouple: (inviteCode: string) => Promise<Couple>;
  completeCreatorOnboarding: (input: {
    displayName: string;
    genderRole: GenderRole;
    partnerNickname: string;
    startDate: string;
    avatarDataUrl?: string | null;
  }) => Promise<Couple>;
  completeJoinerOnboarding: (input: {
    inviteCode: string;
    displayName: string;
    genderRole: GenderRole;
    partnerNickname: string;
    avatarDataUrl?: string | null;
  }) => Promise<Couple>;
  refreshProfiles: () => Promise<void>;
  updateProfile: (
    patch: Partial<
      Pick<
        Profile,
        | 'display_name'
        | 'avatar_url'
        | 'gender_role'
        | 'theme_mode'
        | 'partner_nickname'
        | 'onboarding_completed'
      >
    >,
    avatarDataUrl?: string | null
  ) => Promise<void>;
  updateStartDate: (date: string) => Promise<void>;
  checkInLocation: (
    lat: number,
    lng: number,
    city: string | null
  ) => Promise<void>;
  submitDailyAnswer: (
    questionId: string,
    questionText: string,
    category: DailyQuestionCategory,
    sortOrder: number,
    answerText: string
  ) => Promise<void>;
  saveDrawingNote: (
    dataUrl: string,
    noteType: 'drawing' | 'photo_drawing',
    caption: string
  ) => Promise<void>;
  deleteNote: (noteId: string) => Promise<void>;
  sendHeartTap: (xRatio?: number) => void;
  createOpenWhenLetter: (input: {
    title: string;
    body: string;
    unlockAt: string | null;
  }) => Promise<void>;
  openLetter: (letterId: string) => Promise<void>;
  deleteLetter: (letterId: string) => Promise<void>;
  addJournalEntry: (input: {
    title: string;
    caption: string;
    photoDataUrl: string;
    memoryDate: string;
    isMilestone: boolean;
    milestoneLabel: string | null;
  }) => Promise<void>;
  deleteJournalEntry: (entryId: string) => Promise<void>;
  createQuizQuestion: (input: {
    questionText: string;
    options: string[];
    correctIndex: number;
  }) => Promise<void>;
  answerQuizQuestion: (questionId: string, chosenIndex: number) => Promise<void>;
  voteThisOrThat: (promptKey: string, choice: 'a' | 'b') => Promise<void>;
  recordTruthOrDare: (
    mode: 'truth' | 'dare',
    promptText: string,
    completed: boolean
  ) => Promise<void>;
  refreshData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}

const DEMO_ENABLED = !isSupabaseConfigured();

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [demoState, setDemoState] = useState<DemoState | null>(null);
  const [authenticated, setAuthenticated] = useState(DEMO_ENABLED);
  const [couple, setCouple] = useState<Couple | null>(null);
  const [myProfile, setMyProfile] = useState<Profile | null>(null);
  const [partnerProfile, setPartnerProfile] = useState<Profile | null>(null);
  const [dailyStatusByQuestion, setDailyStatusByQuestion] =
    useState<DailyQuestionStatusMap>({});
  const [dailyAnswers, setDailyAnswers] = useState<DailyQuestionAnswer[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [totalHeartsToday, setTotalHeartsToday] = useState(0);
  const [myHeartsToday, setMyHeartsToday] = useState(0);
  const [letters, setLetters] = useState<OpenWhenLetter[]>([]);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [thisOrThatVotes, setThisOrThatVotes] = useState<ThisOrThatVote[]>([]);
  const [truthOrDareHistory, setTruthOrDareHistory] = useState<
    TruthOrDareHistory[]
  >([]);
  const [incomingHearts, setIncomingHearts] = useState<HeartTapBroadcast[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [previewThemeMode, setPreviewThemeMode] = useState<ThemeMode | null>(null);

  const tabIdRef = useRef<string>('');
  const demoChannelRef = useRef<BroadcastChannel | null>(null);
  const supabaseHeartChannelRef = useRef<ReturnType<
    ReturnType<typeof createClient>['channel']
  > | null>(null);
  const pendingHeartDeltaRef = useRef<number>(0);
  const heartFlushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastHeartPushRef = useRef<number>(0);
  const toastTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  if (!tabIdRef.current) {
    tabIdRef.current = generateId();
  }

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const showToast = useCallback((message: string) => {
    const existingTimer = toastTimersRef.current.get(message);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    setToasts((prev) => {
      const existing = prev.find((t) => t.message === message);
      if (existing) {
        return prev;
      }
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      return [...prev.slice(-2), { id, message }];
    });

    const timer = setTimeout(() => {
      toastTimersRef.current.delete(message);
      setToasts((prev) => prev.filter((t) => t.message !== message));
    }, 3400);
    toastTimersRef.current.set(message, timer);
  }, []);

  const pushIncomingHeart = useCallback((heart: HeartTapBroadcast) => {
    setIncomingHearts((prev) => [...prev.slice(-24), heart]);
    setTimeout(() => {
      setIncomingHearts((prev) => prev.filter((h) => h.id !== heart.id));
    }, 2600);
  }, []);

  const hydrateFromDemo = useCallback((state: DemoState) => {
    const today = getTodayIsoDate();
    const me =
      state.profiles.find((p) => p.id === state.activeUserId) ??
      state.profiles[0] ??
      null;
    const partner = state.profiles.find((p) => p.id !== me?.id) ?? null;
    const todayAnswers = state.dailyAnswers
      .filter((a) => a.question_date === today)
      .map((a) => ({
        ...a,
        question_sort_order:
          a.question_sort_order ??
          DAILY_QUESTIONS.find((q) => q.id === a.question_id)?.sort_order,
      }));

    const statusMap: DailyQuestionStatusMap = {};
    for (const ans of todayAnswers) {
      const so = ans.question_sort_order;
      if (typeof so !== 'number') continue;
      const cur = statusMap[so] ?? { my_answered: false, partner_answered: false };
      if (ans.user_id === me?.id) {
        cur.my_answered = true;
      } else if (ans.user_id === partner?.id) {
        cur.partner_answered = true;
      }
      statusMap[so] = cur;
    }

    const visibleAnswers = todayAnswers.filter((a) => {
      if (a.user_id === me?.id) return true;
      const so = a.question_sort_order;
      if (typeof so !== 'number') return false;
      const st = statusMap[so];
      return Boolean(st?.my_answered && st?.partner_answered);
    });

    const totalHearts = Object.values(state.dailyHeartsByUser).reduce(
      (sum, entry) => (entry.date === today ? sum + entry.count : sum),
      0
    );
    const myHeartEntry = me ? state.dailyHeartsByUser[me.id] : undefined;

    setDemoState(state);
    setAuthenticated(true);
    setCouple(state.couple);
    setMyProfile(me);
    setPartnerProfile(partner);
    setDailyStatusByQuestion(statusMap);
    setDailyAnswers(visibleAnswers);
    setNotes(
      [...state.notes].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
    );
    setTotalHeartsToday(totalHearts);
    setMyHeartsToday(myHeartEntry?.date === today ? myHeartEntry.count : 0);
    setLetters(
      [...state.letters].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
    );
    setJournal(
      [...state.journal].sort((a, b) =>
        b.memory_date.localeCompare(a.memory_date)
      )
    );
    setQuizQuestions(state.quizQuestions);
    setThisOrThatVotes(state.thisOrThatVotes);
    setTruthOrDareHistory(state.truthOrDareHistory);
  }, []);

  const refreshSupabase = useCallback(async () => {
    const workspace = await fetchSupabaseWorkspace();
    if (workspace.transientOffline) {
      // Never log out or clear cached state during transient offline/network blips
      setAuthenticated(true);
      return;
    }
    setAuthenticated(Boolean(workspace.user));
    setMyProfile(workspace.profile);
    setPartnerProfile(workspace.partner);
    setCouple(workspace.couple);

    if (workspace.user && workspace.profile?.couple_id) {
      const data = await fetchSupabaseCoupleData(
        workspace.profile.couple_id,
        workspace.user.id
      );
      setDailyStatusByQuestion(data.dailyStatusByQuestion);
      setDailyAnswers(data.dailyAnswers);
      setNotes(data.notes);
      setTotalHeartsToday(data.totalHeartsToday);
      setMyHeartsToday(data.myHeartsToday);
      setLetters(data.letters);
      setJournal(data.journal);
      setQuizQuestions(data.quizQuestions);
      setThisOrThatVotes(data.thisOrThatVotes);
      setTruthOrDareHistory(data.truthOrDareHistory);
    } else {
      setDailyStatusByQuestion({});
      setDailyAnswers([]);
      setNotes([]);
      setTotalHeartsToday(0);
      setMyHeartsToday(0);
      setLetters([]);
      setJournal([]);
      setQuizQuestions([]);
      setThisOrThatVotes([]);
      setTruthOrDareHistory([]);
    }
  }, []);

  const refreshData = useCallback(async () => {
    if (DEMO_ENABLED) {
      hydrateFromDemo(loadDemoState());
    } else {
      await refreshSupabase();
    }
  }, [hydrateFromDemo, refreshSupabase]);

  // Initial mount & service worker registration
  useEffect(() => {
    void registerServiceWorker();
    void refreshData()
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, [refreshData]);

  // Persistent session listener & gentle resume sync (never kicks user out on offline blip)
  useEffect(() => {
    if (DEMO_ENABLED) return;
    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        clearSignedUrlCache();
        setAuthenticated(false);
        setMyProfile(null);
        setPartnerProfile(null);
        setCouple(null);
        setDailyStatusByQuestion({});
        setDailyAnswers([]);
        setNotes([]);
        setLetters([]);
        setJournal([]);
        setQuizQuestions([]);
        setThisOrThatVotes([]);
        setTruthOrDareHistory([]);
      } else if (event === 'TOKEN_REFRESHED') {
        setAuthenticated(true);
      }
    });

    let lastResumeSync = 0;
    const syncOnResume = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      const now = Date.now();
      if (now - lastResumeSync < 15_000) return;
      lastResumeSync = now;
      void refreshSupabase().catch(() => undefined);
    };

    window.addEventListener('online', syncOnResume);
    document.addEventListener('visibilitychange', syncOnResume);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('online', syncOnResume);
      document.removeEventListener('visibilitychange', syncOnResume);
    };
  }, [refreshSupabase]);

  // Sync data-theme on <html>
  const themeMode: ThemeMode = myProfile?.theme_mode ?? previewThemeMode ?? 'her';
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.theme = themeMode;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        themeMode === 'him' ? '#EEF6FC' : '#FDF1F5'
      );
    }
  }, [themeMode]);

  // Demo BroadcastChannel for instant multi-tab sync
  useEffect(() => {
    if (!DEMO_ENABLED) return;
    const channel = openDemoChannel();
    demoChannelRef.current = channel;
    if (!channel) return;

    channel.onmessage = (event: MessageEvent<DemoBroadcastMessage>) => {
      const msg = event.data;
      if (!msg || msg.senderTabId === tabIdRef.current) return;
      if (msg.type === 'state_updated') {
        hydrateFromDemo(loadDemoState());
      } else if (msg.type === 'heart_tap') {
        pushIncomingHeart(msg.payload);
        setTotalHeartsToday((prev) => prev + 1);
      }
    };

    return () => {
      channel.close();
      demoChannelRef.current = null;
    };
  }, [hydrateFromDemo, pushIncomingHeart]);

  // Supabase Realtime subscriptions (incremental per-domain sync)
  useEffect(() => {
    if (DEMO_ENABLED || !couple?.id || !myProfile?.id) return;
    const supabase = createClient();
    const coupleId = couple.id;
    const myId = myProfile.id;

    const timers: Record<string, ReturnType<typeof setTimeout>> = {};
    const scheduleRefresh = (key: string, fn: () => Promise<void>) => {
      if (timers[key]) clearTimeout(timers[key]);
      timers[key] = setTimeout(() => {
        void fn();
      }, 140);
    };

    const heartChannel = supabase.channel(`couple:${coupleId}:hearts`, {
      config: { broadcast: { self: false } },
    });
    heartChannel
      .on('broadcast', { event: 'heart_tap' }, ({ payload }) => {
        const tap = payload as HeartTapBroadcast;
        if (tap.senderId !== myId) {
          pushIncomingHeart(tap);
          setTotalHeartsToday((prev) => prev + 1);
        }
      })
      .subscribe();
    supabaseHeartChannelRef.current = heartChannel;

    const dbChannel = supabase
      .channel(`couple:${coupleId}:db`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notes', filter: `couple_id=eq.${coupleId}` },
        () => scheduleRefresh('notes', async () => setNotes(await fetchSupabaseNotes(coupleId)))
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'daily_question_answers',
          filter: `couple_id=eq.${coupleId}`,
        },
        () =>
          scheduleRefresh('dq', async () => {
            const dq = await fetchSupabaseDailyQuestion(coupleId, myId);
            setDailyStatusByQuestion(dq.dailyStatusByQuestion);
            setDailyAnswers(dq.dailyAnswers);
          })
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
          filter: `couple_id=eq.${coupleId}`,
        },
        () =>
          scheduleRefresh('profiles', async () => {
            const p = await fetchSupabaseProfilesOnly(myId);
            if (p.profile) setMyProfile(p.profile);
            setPartnerProfile(p.partner);
          })
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'open_when_letters',
          filter: `couple_id=eq.${coupleId}`,
        },
        () =>
          scheduleRefresh('letters', async () => setLetters(await fetchSupabaseLetters(coupleId)))
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'journal_entries',
          filter: `couple_id=eq.${coupleId}`,
        },
        () =>
          scheduleRefresh('journal', async () => setJournal(await fetchSupabaseJournal(coupleId)))
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'quiz_questions',
          filter: `couple_id=eq.${coupleId}`,
        },
        () =>
          scheduleRefresh('games', async () => {
            const gData = await fetchSupabaseGames(coupleId);
            setQuizQuestions(gData.quizQuestions);
            setThisOrThatVotes(gData.thisOrThatVotes);
            setTruthOrDareHistory(gData.truthOrDareHistory);
          })
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'this_or_that_votes',
          filter: `couple_id=eq.${coupleId}`,
        },
        () =>
          scheduleRefresh('games', async () => {
            const gData = await fetchSupabaseGames(coupleId);
            setQuizQuestions(gData.quizQuestions);
            setThisOrThatVotes(gData.thisOrThatVotes);
            setTruthOrDareHistory(gData.truthOrDareHistory);
          })
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'heart_daily_counts',
          filter: `couple_id=eq.${coupleId}`,
        },
        () =>
          scheduleRefresh('hearts', async () => {
            const h = await fetchSupabaseHearts(coupleId, myId);
            setTotalHeartsToday(h.totalHeartsToday);
            setMyHeartsToday(h.myHeartsToday);
          })
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'truth_or_dare_history',
          filter: `couple_id=eq.${coupleId}`,
        },
        () =>
          scheduleRefresh('games', async () => {
            const gData = await fetchSupabaseGames(coupleId);
            setQuizQuestions(gData.quizQuestions);
            setThisOrThatVotes(gData.thisOrThatVotes);
            setTruthOrDareHistory(gData.truthOrDareHistory);
          })
      )
      .subscribe();

    return () => {
      Object.values(timers).forEach(clearTimeout);
      void supabase.removeChannel(heartChannel);
      void supabase.removeChannel(dbChannel);
      supabaseHeartChannelRef.current = null;
    };
  }, [couple?.id, myProfile?.id, pushIncomingHeart]);

  const mutateDemo = useCallback(
    (updater: (prev: DemoState) => DemoState) => {
      const current = loadDemoState();
      const next = updater(current);
      saveDemoState(next);
      hydrateFromDemo(next);
      demoChannelRef.current?.postMessage({
        type: 'state_updated',
        senderTabId: tabIdRef.current,
      } satisfies DemoBroadcastMessage);
    },
    [hydrateFromDemo]
  );

  const setThemeMode = useCallback(
    async (mode: ThemeMode) => {
      if (!myProfile) return;
      if (DEMO_ENABLED) {
        mutateDemo((prev) => ({
          ...prev,
          profiles: prev.profiles.map((p) =>
            p.id === myProfile.id ? { ...p, theme_mode: mode } : p
          ),
        }));
        return;
      }
      const prevMode = myProfile.theme_mode;
      setMyProfile((prev) => (prev ? { ...prev, theme_mode: mode } : prev));
      try {
        await saveSupabaseProfilePatch(myProfile.id, { theme_mode: mode });
      } catch {
        setMyProfile((prev) => (prev ? { ...prev, theme_mode: prevMode } : prev));
        showToast('לא הצלחנו לשמור את העיצוב כרגע');
      }
    },
    [mutateDemo, myProfile, showToast]
  );

  const switchDemoPartner = useCallback(
    (userId: string) => {
      if (!DEMO_ENABLED) return;
      const current = loadDemoState();
      const target = current.profiles.find((p) => p.id === userId);
      if (!target) return;
      const next: DemoState = { ...current, activeUserId: userId };
      saveDemoState(next);
      hydrateFromDemo(next);
      showToast(`הוחלף לפרופיל של ${target.display_name}`);
    },
    [hydrateFromDemo, showToast]
  );

  const resetDemo = useCallback(() => {
    if (!DEMO_ENABLED) return;
    const fresh = resetDemoState();
    hydrateFromDemo(fresh);
    demoChannelRef.current?.postMessage({
      type: 'state_updated',
      senderTabId: tabIdRef.current,
    } satisfies DemoBroadcastMessage);
    showToast('נתוני ההדגמה אופסו בהצלחה ✨');
  }, [hydrateFromDemo, showToast]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      if (DEMO_ENABLED) {
        setAuthenticated(true);
        return;
      }
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await refreshSupabase();
    },
    [refreshSupabase]
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string) => {
      if (DEMO_ENABLED) {
        setAuthenticated(true);
        return { needsEmailConfirmation: false };
      }
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      await refreshSupabase();
      return { needsEmailConfirmation: !data.session };
    },
    [refreshSupabase]
  );

  const signOut = useCallback(async () => {
    if (DEMO_ENABLED) {
      showToast('במצב הדגמה אפשר להחליף פרופיל דרך ההגדרות');
      return;
    }
    const supabase = createClient();
    await supabase.auth.signOut();
    clearSignedUrlCache();
    clearOnboardingDraft();
    setPreviewThemeMode(null);
    await refreshSupabase();
  }, [refreshSupabase, showToast]);

  const createCouple = useCallback(
    async (startDate: string, creatorRole?: GenderRole) => {
      if (DEMO_ENABLED) {
        mutateDemo((prev) => ({
          ...prev,
          couple: { ...prev.couple, relationship_start_date: startDate },
        }));
        return loadDemoState().couple;
      }
      const created = await createSupabaseCouple(startDate, creatorRole);
      await refreshSupabase();
      return created;
    },
    [mutateDemo, refreshSupabase]
  );

  const joinCouple = useCallback(
    async (inviteCode: string) => {
      if (DEMO_ENABLED) {
        return loadDemoState().couple;
      }
      const joined = await joinSupabaseCouple(inviteCode);
      await refreshSupabase();
      return joined;
    },
    [refreshSupabase]
  );

  const refreshProfiles = useCallback(async () => {
    if (DEMO_ENABLED) {
      hydrateFromDemo(loadDemoState());
      return;
    }
    if (!myProfile?.id) return;
    const p = await fetchSupabaseProfilesOnly(myProfile.id);
    if (p.profile) setMyProfile(p.profile);
    setPartnerProfile(p.partner);
  }, [hydrateFromDemo, myProfile?.id]);

  const completeCreatorOnboarding = useCallback(
    async (input: {
      displayName: string;
      genderRole: GenderRole;
      partnerNickname: string;
      startDate: string;
      avatarDataUrl?: string | null;
    }) => {
      if (DEMO_ENABLED) {
        mutateDemo((prev) => {
          const activeId = prev.activeUserId;
          return {
            ...prev,
            couple: { ...prev.couple, relationship_start_date: input.startDate },
            profiles: prev.profiles.map((p) =>
              p.id === activeId
                ? {
                    ...p,
                    display_name: input.displayName.trim(),
                    gender_role: input.genderRole,
                    theme_mode: input.genderRole,
                    partner_nickname: input.partnerNickname.trim(),
                    avatar_url: input.avatarDataUrl ?? p.avatar_url,
                    onboarding_completed: true,
                  }
                : p
            ),
          };
        });
        setPreviewThemeMode(null);
        return loadDemoState().couple;
      }

      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('UNAUTHORIZED');

      await supabase
        .from('profiles')
        .upsert({ id: user.id }, { onConflict: 'id', ignoreDuplicates: true });

      const created = await createSupabaseCouple(input.startDate, input.genderRole);

      let avatarPath: string | undefined;
      if (input.avatarDataUrl && input.avatarDataUrl.startsWith('data:')) {
        avatarPath = await uploadCoupleAvatar(user.id, input.avatarDataUrl);
      }

      await saveSupabaseProfilePatch(user.id, {
        display_name: input.displayName.trim(),
        gender_role: input.genderRole,
        theme_mode: input.genderRole,
        partner_nickname: input.partnerNickname.trim(),
        onboarding_completed: true,
        ...(avatarPath ? { avatar_url: avatarPath } : {}),
      });

      await updateSupabaseCoupleStartDate(created.id, input.startDate);
      setPreviewThemeMode(null);
      await refreshSupabase();
      return created;
    },
    [mutateDemo, refreshSupabase]
  );

  const completeJoinerOnboarding = useCallback(
    async (input: {
      inviteCode: string;
      displayName: string;
      genderRole: GenderRole;
      partnerNickname: string;
      avatarDataUrl?: string | null;
    }) => {
      if (DEMO_ENABLED) {
        mutateDemo((prev) => {
          const activeId = prev.activeUserId;
          return {
            ...prev,
            profiles: prev.profiles.map((p) =>
              p.id === activeId
                ? {
                    ...p,
                    display_name: input.displayName.trim(),
                    gender_role: input.genderRole,
                    theme_mode: input.genderRole,
                    partner_nickname: input.partnerNickname.trim(),
                    avatar_url: input.avatarDataUrl ?? p.avatar_url,
                    onboarding_completed: true,
                  }
                : p
            ),
          };
        });
        setPreviewThemeMode(null);
        return loadDemoState().couple;
      }

      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('UNAUTHORIZED');

      await supabase
        .from('profiles')
        .upsert({ id: user.id }, { onConflict: 'id', ignoreDuplicates: true });

      const joined = await joinSupabaseCouple(input.inviteCode);

      // Belt-and-suspenders: confirm creator's committed role so joiner is ALWAYS opposite
      let finalRole: GenderRole = input.genderRole;
      const { partner } = await fetchSupabaseProfilesOnly(user.id);
      if (partner && partner.onboarding_completed) {
        finalRole = partner.gender_role === 'him' ? 'her' : 'him';
      }

      let avatarPath: string | undefined;
      if (input.avatarDataUrl && input.avatarDataUrl.startsWith('data:')) {
        avatarPath = await uploadCoupleAvatar(user.id, input.avatarDataUrl);
      }

      await saveSupabaseProfilePatch(user.id, {
        display_name: input.displayName.trim(),
        gender_role: finalRole,
        theme_mode: finalRole,
        partner_nickname: input.partnerNickname.trim(),
        onboarding_completed: true,
        ...(avatarPath ? { avatar_url: avatarPath } : {}),
      });

      setPreviewThemeMode(null);
      await refreshSupabase();
      return joined;
    },
    [mutateDemo, refreshSupabase]
  );

  const updateProfile = useCallback(
    async (
      patch: Partial<
        Pick<
          Profile,
          | 'display_name'
          | 'avatar_url'
          | 'gender_role'
          | 'theme_mode'
          | 'partner_nickname'
          | 'onboarding_completed'
        >
      >,
      avatarDataUrl?: string | null
    ) => {
      if (!myProfile) return;
      if (DEMO_ENABLED) {
        mutateDemo((prev) => ({
          ...prev,
          profiles: prev.profiles.map((p) =>
            p.id === myProfile.id
              ? {
                  ...p,
                  ...patch,
                  avatar_url: avatarDataUrl ?? patch.avatar_url ?? p.avatar_url,
                }
              : p
          ),
        }));
        return;
      }

      const prevProfile = myProfile;
      setMyProfile((prev) =>
        prev
          ? {
              ...prev,
              ...patch,
              avatar_url:
                avatarDataUrl && avatarDataUrl.startsWith('data:')
                  ? avatarDataUrl
                  : patch.avatar_url ?? prev.avatar_url,
            }
          : prev
      );

      try {
        let avatarPath = patch.avatar_url;
        if (avatarDataUrl && avatarDataUrl.startsWith('data:')) {
          avatarPath = await uploadCoupleAvatar(myProfile.id, avatarDataUrl);
        }
        await saveSupabaseProfilePatch(myProfile.id, {
          ...patch,
          ...(avatarPath !== undefined ? { avatar_url: avatarPath } : {}),
        });
      } catch (err) {
        setMyProfile(prevProfile);
        throw err;
      }
    },
    [mutateDemo, myProfile]
  );

  const updateStartDate = useCallback(
    async (date: string) => {
      if (!couple) return;
      if (DEMO_ENABLED) {
        mutateDemo((prev) => ({
          ...prev,
          couple: { ...prev.couple, relationship_start_date: date },
        }));
        return;
      }
      const prevCouple = couple;
      setCouple((prev) =>
        prev ? { ...prev, relationship_start_date: date } : prev
      );
      try {
        await updateSupabaseCoupleStartDate(couple.id, date);
      } catch (err) {
        setCouple(prevCouple);
        throw err;
      }
    },
    [couple, mutateDemo]
  );

  const checkInLocation = useCallback(
    async (lat: number, lng: number, city: string | null) => {
      if (!myProfile) return;
      const nowIso = new Date().toISOString();
      if (DEMO_ENABLED) {
        mutateDemo((prev) => ({
          ...prev,
          profiles: prev.profiles.map((p) =>
            p.id === myProfile.id
              ? {
                  ...p,
                  last_lat: lat,
                  last_lng: lng,
                  last_city: city ?? p.last_city,
                  last_location_at: nowIso,
                }
              : p
          ),
        }));
        return;
      }
      const prevProfile = myProfile;
      setMyProfile((prev) =>
        prev
          ? {
              ...prev,
              last_lat: lat,
              last_lng: lng,
              last_city: city ?? prev.last_city,
              last_location_at: nowIso,
            }
          : prev
      );
      try {
        await saveSupabaseProfilePatch(myProfile.id, {
          last_lat: lat,
          last_lng: lng,
          last_city: city,
          last_location_at: nowIso,
        });
      } catch (err) {
        setMyProfile(prevProfile);
        throw err;
      }
    },
    [mutateDemo, myProfile]
  );

  const submitDailyAnswer = useCallback(
    async (
      questionId: string,
      questionText: string,
      category: DailyQuestionCategory,
      sortOrder: number,
      answerText: string
    ) => {
      if (!couple || !myProfile) return;
      const trimmed = answerText.trim();
      if (!trimmed) return;
      const today = getTodayIsoDate();

      if (DEMO_ENABLED) {
        mutateDemo((prev) => {
          const filtered = prev.dailyAnswers.filter(
            (a) =>
              !(
                a.question_date === today &&
                a.question_id === questionId &&
                a.user_id === myProfile.id
              )
          );
          const nextAnswer: DailyQuestionAnswer = {
            id: `dqa-${Date.now()}`,
            couple_id: couple.id,
            question_id: questionId,
            question_sort_order: sortOrder,
            question_date: today,
            user_id: myProfile.id,
            answer_text: trimmed,
            created_at: new Date().toISOString(),
          };
          return { ...prev, dailyAnswers: [...filtered, nextAnswer] };
        });
        return;
      }

      const prevStatusMap = dailyStatusByQuestion;
      const prevAnswers = dailyAnswers;
      const optimisticAnswer: DailyQuestionAnswer = {
        id: `temp-dqa-${Date.now()}`,
        couple_id: couple.id,
        question_id: questionId,
        question_sort_order: sortOrder,
        question_date: today,
        user_id: myProfile.id,
        answer_text: trimmed,
        created_at: new Date().toISOString(),
      };
      setDailyStatusByQuestion((prev) => ({
        ...prev,
        [sortOrder]: {
          my_answered: true,
          partner_answered: prev[sortOrder]?.partner_answered ?? false,
        },
      }));
      setDailyAnswers((prev) => [
        ...prev.filter(
          (a) =>
            !(
              (a.question_sort_order === sortOrder || a.question_id === questionId) &&
              a.user_id === myProfile.id
            )
        ),
        optimisticAnswer,
      ]);

      try {
        const dbQuestionId = await getOrSeedSupabaseQuestionId(
          questionText,
          category,
          sortOrder
        );
        await saveSupabaseDailyAnswer(
          couple.id,
          myProfile.id,
          dbQuestionId,
          trimmed
        );
        const dq = await fetchSupabaseDailyQuestion(couple.id, myProfile.id);
        setDailyStatusByQuestion(dq.dailyStatusByQuestion);
        setDailyAnswers(dq.dailyAnswers);
        void triggerPartnerPush('daily_question', '/');
      } catch (err) {
        setDailyStatusByQuestion(prevStatusMap);
        setDailyAnswers(prevAnswers);
        throw err;
      }
    },
    [couple, dailyAnswers, dailyStatusByQuestion, mutateDemo, myProfile]
  );

  const saveDrawingNote = useCallback(
    async (
      dataUrl: string,
      noteType: 'drawing' | 'photo_drawing',
      caption: string
    ) => {
      if (!couple || !myProfile) return;
      if (DEMO_ENABLED) {
        mutateDemo((prev) => ({
          ...prev,
          notes: [
            {
              id: `note-${Date.now()}`,
              couple_id: couple.id,
              author_id: myProfile.id,
              note_type: noteType,
              image_path: `demo-note-${Date.now()}`,
              image_url: dataUrl,
              caption: caption.trim() || null,
              created_at: new Date().toISOString(),
            },
            ...prev.notes,
          ],
        }));
        return;
      }

      const tempId = `temp-note-${Date.now()}`;
      const prevNotes = notes;
      const optimisticNote: NoteItem = {
        id: tempId,
        couple_id: couple.id,
        author_id: myProfile.id,
        note_type: noteType,
        image_path: null,
        image_url: dataUrl,
        caption: caption.trim() || null,
        created_at: new Date().toISOString(),
      };
      setNotes((prev) => [optimisticNote, ...prev]);

      let uploadedPath: string | null = null;
      try {
        uploadedPath = await uploadCoupleMedia('drawings', couple.id, dataUrl);
        const supabase = createClient();
        const { data: inserted, error } = await supabase
          .from('notes')
          .insert({
            couple_id: couple.id,
            author_id: myProfile.id,
            note_type: noteType,
            image_path: uploadedPath,
            caption: caption.trim() || null,
          })
          .select('*')
          .single();
        if (error) throw error;
        const realNote = { ...(inserted as NoteItem), image_url: dataUrl };
        setNotes((prev) => prev.map((n) => (n.id === tempId ? realNote : n)));
        void triggerPartnerPush('note', '/');
      } catch (err) {
        if (uploadedPath) {
          const supabase = createClient();
          void supabase.storage
            .from('drawings')
            .remove([uploadedPath])
            .catch(() => undefined);
        }
        setNotes(prevNotes);
        throw err;
      }
    },
    [couple, mutateDemo, myProfile, notes]
  );

  const sendHeartTap = useCallback(
    (xRatio = 0.5) => {
      if (!couple || !myProfile) return;
      const tap: HeartTapBroadcast = {
        id: `heart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        senderId: myProfile.id,
        senderNickname:
          myProfile.display_name ||
          (myProfile.gender_role === 'her' ? 'אהובתך' : 'אהובך'),
        xRatio,
        hueOffset: Math.round((Math.random() - 0.5) * 18),
        sentAt: Date.now(),
      };

      setTotalHeartsToday((prev) => prev + 1);
      setMyHeartsToday((prev) => prev + 1);

      if (DEMO_ENABLED) {
        const today = getTodayIsoDate();
        const current = loadDemoState();
        const prevEntry = current.dailyHeartsByUser[myProfile.id];
        const prevCount = prevEntry?.date === today ? prevEntry.count : 0;
        const next: DemoState = {
          ...current,
          dailyHeartsByUser: {
            ...current.dailyHeartsByUser,
            [myProfile.id]: { date: today, count: prevCount + 1 },
          },
        };
        saveDemoState(next);
        demoChannelRef.current?.postMessage({
          type: 'heart_tap',
          senderTabId: tabIdRef.current,
          payload: tap,
        } satisfies DemoBroadcastMessage);
        return;
      }

      void supabaseHeartChannelRef.current?.send({
        type: 'broadcast',
        event: 'heart_tap',
        payload: tap,
      });

      pendingHeartDeltaRef.current += 1;
      if (heartFlushTimerRef.current) {
        clearTimeout(heartFlushTimerRef.current);
      }
      heartFlushTimerRef.current = setTimeout(async () => {
        const delta = pendingHeartDeltaRef.current;
        pendingHeartDeltaRef.current = 0;
        if (delta > 0) {
          const supabase = createClient();
          await supabase.rpc('increment_daily_hearts', { p_delta: delta });
        }
      }, 900);

      if (Date.now() - lastHeartPushRef.current > 60_000) {
        lastHeartPushRef.current = Date.now();
        void triggerPartnerPush('heart', '/hearts');
      }
    },
    [couple, myProfile]
  );

  const createOpenWhenLetter = useCallback(
    async (input: { title: string; body: string; unlockAt: string | null }) => {
      if (!couple || !myProfile) return;
      if (DEMO_ENABLED) {
        mutateDemo((prev) => ({
          ...prev,
          letters: [
            {
              id: `letter-${Date.now()}`,
              couple_id: couple.id,
              author_id: myProfile.id,
              recipient_id: partnerProfile?.id ?? null,
              title: input.title.trim(),
              body: input.body.trim(),
              unlock_at: input.unlockAt,
              is_opened: false,
              opened_at: null,
              created_at: new Date().toISOString(),
            },
            ...prev.letters,
          ],
        }));
        return;
      }

      const tempId = `temp-letter-${Date.now()}`;
      const prevLetters = letters;
      const optimisticLetter: OpenWhenLetter = {
        id: tempId,
        couple_id: couple.id,
        author_id: myProfile.id,
        recipient_id: partnerProfile?.id ?? null,
        title: input.title.trim(),
        body: input.body.trim(),
        unlock_at: input.unlockAt,
        is_opened: false,
        opened_at: null,
        created_at: new Date().toISOString(),
      };
      setLetters((prev) => [optimisticLetter, ...prev]);

      try {
        const supabase = createClient();
        const { data: inserted, error } = await supabase
          .from('open_when_letters')
          .insert({
            couple_id: couple.id,
            author_id: myProfile.id,
            recipient_id: partnerProfile?.id ?? null,
            title: input.title.trim(),
            body: input.body.trim(),
            unlock_at: input.unlockAt,
          })
          .select('*')
          .single();
        if (error) throw error;
        setLetters((prev) =>
          prev.map((l) => (l.id === tempId ? (inserted as OpenWhenLetter) : l))
        );
        void triggerPartnerPush('letter', '/letters');
      } catch (err) {
        setLetters(prevLetters);
        throw err;
      }
    },
    [couple, letters, mutateDemo, myProfile, partnerProfile?.id]
  );

  const openLetter = useCallback(
    async (letterId: string) => {
      const target = letters.find((l) => l.id === letterId);
      if (
        !target ||
        target.is_opened ||
        target.author_id === myProfile?.id ||
        isLetterLocked(target)
      ) {
        return;
      }

      const nowIso = new Date().toISOString();
      if (DEMO_ENABLED) {
        mutateDemo((prev) => ({
          ...prev,
          letters: prev.letters.map((l) =>
            l.id === letterId && !l.is_opened
              ? { ...l, is_opened: true, opened_at: nowIso }
              : l
          ),
        }));
        return;
      }
      const prevLetters = letters;
      setLetters((prev) =>
        prev.map((l) =>
          l.id === letterId && !l.is_opened
            ? { ...l, is_opened: true, opened_at: nowIso }
            : l
        )
      );
      try {
        const supabase = createClient();
        const { error } = await supabase
          .from('open_when_letters')
          .update({ is_opened: true, opened_at: nowIso })
          .eq('id', letterId);
        if (error) throw error;
        void triggerPartnerPush('letter_opened', '/letters');
      } catch (err) {
        setLetters(prevLetters);
        showToast('לא הצלחנו לפתוח את המכתב כרגע');
        throw err;
      }
    },
    [letters, mutateDemo, myProfile?.id, showToast]
  );

  const addJournalEntry = useCallback(
    async (input: {
      title: string;
      caption: string;
      photoDataUrl: string;
      memoryDate: string;
      isMilestone: boolean;
      milestoneLabel: string | null;
    }) => {
      if (!couple || !myProfile) return;
      const tilts = [-1.8, 1.5, -1.2, 1.9, -0.9];
      const rotation = tilts[journal.length % tilts.length];

      if (DEMO_ENABLED) {
        mutateDemo((prev) => ({
          ...prev,
          journal: [
            {
              id: `journal-${Date.now()}`,
              couple_id: couple.id,
              author_id: myProfile.id,
              title: input.title.trim(),
              caption: input.caption.trim(),
              photo_path: `demo-journal-${Date.now()}`,
              photo_url: input.photoDataUrl,
              memory_date: input.memoryDate,
              is_milestone: input.isMilestone,
              milestone_label: input.isMilestone
                ? input.milestoneLabel?.trim() || 'רגע מיוחד'
                : null,
              rotation_deg: rotation,
              created_at: new Date().toISOString(),
            },
            ...prev.journal,
          ],
        }));
        return;
      }

      const tempId = `temp-journal-${Date.now()}`;
      const prevJournal = journal;
      const optimisticEntry: JournalEntry = {
        id: tempId,
        couple_id: couple.id,
        author_id: myProfile.id,
        title: input.title.trim(),
        caption: input.caption.trim(),
        photo_path: '',
        photo_url: input.photoDataUrl,
        memory_date: input.memoryDate,
        is_milestone: input.isMilestone,
        milestone_label: input.isMilestone
          ? input.milestoneLabel?.trim() || 'רגע מיוחד'
          : null,
        rotation_deg: rotation,
        created_at: new Date().toISOString(),
      };
      setJournal((prev) =>
        [optimisticEntry, ...prev].sort((a, b) =>
          b.memory_date.localeCompare(a.memory_date)
        )
      );

      let uploadedPath: string | null = null;
      try {
        uploadedPath = await uploadCoupleMedia('journal', couple.id, input.photoDataUrl);
        const supabase = createClient();
        const { data: inserted, error } = await supabase
          .from('journal_entries')
          .insert({
            couple_id: couple.id,
            author_id: myProfile.id,
            title: input.title.trim(),
            caption: input.caption.trim(),
            photo_path: uploadedPath,
            memory_date: input.memoryDate,
            is_milestone: input.isMilestone,
            milestone_label: input.isMilestone
              ? input.milestoneLabel?.trim() || 'רגע מיוחד'
              : null,
            rotation_deg: rotation,
          })
          .select('*')
          .single();
        if (error) throw error;
        const realEntry = {
          ...(inserted as JournalEntry),
          photo_url: input.photoDataUrl,
        };
        setJournal((prev) =>
          prev.map((j) => (j.id === tempId ? realEntry : j))
        );
      } catch (err) {
        if (uploadedPath) {
          const supabase = createClient();
          void supabase.storage
            .from('journal')
            .remove([uploadedPath])
            .catch(() => undefined);
        }
        setJournal(prevJournal);
        throw err;
      }
    },
    [couple, journal, mutateDemo, myProfile]
  );

  const createQuizQuestion = useCallback(
    async (input: {
      questionText: string;
      options: string[];
      correctIndex: number;
    }) => {
      if (!couple || !myProfile) return;
      if (DEMO_ENABLED) {
        mutateDemo((prev) => ({
          ...prev,
          quizQuestions: [
            {
              id: `quiz-${Date.now()}`,
              couple_id: couple.id,
              author_id: myProfile.id,
              question_text: input.questionText.trim(),
              options: input.options.map((o) => o.trim()),
              correct_index: input.correctIndex,
              partner_answer_index: null,
              answered_by: null,
              answered_at: null,
              created_at: new Date().toISOString(),
            },
            ...prev.quizQuestions,
          ],
        }));
        return;
      }

      const tempId = `temp-quiz-${Date.now()}`;
      const prevQuizzes = quizQuestions;
      const optimisticQuiz: QuizQuestion = {
        id: tempId,
        couple_id: couple.id,
        author_id: myProfile.id,
        question_text: input.questionText.trim(),
        options: input.options.map((o) => o.trim()),
        correct_index: input.correctIndex,
        partner_answer_index: null,
        answered_by: null,
        answered_at: null,
        created_at: new Date().toISOString(),
      };
      setQuizQuestions((prev) => [optimisticQuiz, ...prev]);

      try {
        const supabase = createClient();
        const { data: inserted, error } = await supabase
          .from('quiz_questions')
          .insert({
            couple_id: couple.id,
            author_id: myProfile.id,
            question_text: input.questionText.trim(),
            options: input.options.map((o) => o.trim()),
            correct_index: input.correctIndex,
          })
          .select('*')
          .single();
        if (error) throw error;
        setQuizQuestions((prev) =>
          prev.map((q) => (q.id === tempId ? (inserted as QuizQuestion) : q))
        );
        void triggerPartnerPush('quiz', '/games');
      } catch (err) {
        setQuizQuestions(prevQuizzes);
        throw err;
      }
    },
    [couple, mutateDemo, myProfile, quizQuestions]
  );

  const answerQuizQuestion = useCallback(
    async (questionId: string, chosenIndex: number) => {
      if (!myProfile) return;
      const nowIso = new Date().toISOString();
      if (DEMO_ENABLED) {
        mutateDemo((prev) => ({
          ...prev,
          quizQuestions: prev.quizQuestions.map((q) =>
            q.id === questionId
              ? {
                  ...q,
                  partner_answer_index: chosenIndex,
                  answered_by: myProfile.id,
                  answered_at: nowIso,
                }
              : q
          ),
        }));
        return;
      }

      const prevQuizzes = quizQuestions;
      setQuizQuestions((prev) =>
        prev.map((q) =>
          q.id === questionId
            ? {
                ...q,
                partner_answer_index: chosenIndex,
                answered_by: myProfile.id,
                answered_at: nowIso,
              }
            : q
        )
      );

      try {
        const supabase = createClient();
        const { error } = await supabase
          .from('quiz_questions')
          .update({
            partner_answer_index: chosenIndex,
            answered_by: myProfile.id,
            answered_at: nowIso,
          })
          .eq('id', questionId);
        if (error) throw error;
      } catch {
        setQuizQuestions(prevQuizzes);
        showToast('לא הצלחנו לשמור את התשובה');
      }
    },
    [mutateDemo, myProfile, quizQuestions, showToast]
  );

  const voteThisOrThat = useCallback(
    async (promptKey: string, choice: 'a' | 'b') => {
      if (!couple || !myProfile) return;
      if (DEMO_ENABLED) {
        mutateDemo((prev) => {
          const filtered = prev.thisOrThatVotes.filter(
            (v) => !(v.prompt_key === promptKey && v.user_id === myProfile.id)
          );
          return {
            ...prev,
            thisOrThatVotes: [
              ...filtered,
              {
                id: `tot-${Date.now()}`,
                couple_id: couple.id,
                prompt_key: promptKey,
                user_id: myProfile.id,
                choice,
                created_at: new Date().toISOString(),
              },
            ],
          };
        });
        return;
      }

      const prevVotes = thisOrThatVotes;
      const optimisticVote: ThisOrThatVote = {
        id: `temp-tot-${Date.now()}`,
        couple_id: couple.id,
        prompt_key: promptKey,
        user_id: myProfile.id,
        choice,
        created_at: new Date().toISOString(),
      };
      setThisOrThatVotes((prev) => [
        ...prev.filter((v) => !(v.prompt_key === promptKey && v.user_id === myProfile.id)),
        optimisticVote,
      ]);

      try {
        const supabase = createClient();
        const { error } = await supabase.from('this_or_that_votes').upsert(
          {
            couple_id: couple.id,
            prompt_key: promptKey,
            user_id: myProfile.id,
            choice,
          },
          { onConflict: 'couple_id,prompt_key,user_id' }
        );
        if (error) throw error;
      } catch {
        setThisOrThatVotes(prevVotes);
        showToast('לא הצלחנו לשמור את הבחירה');
      }
    },
    [couple, mutateDemo, myProfile, showToast, thisOrThatVotes]
  );

  const deleteNote = useCallback(
    async (noteId: string) => {
      if (!myProfile) return;
      const target = notes.find((n) => n.id === noteId);
      if (!target || target.author_id !== myProfile.id) return;

      if (DEMO_ENABLED) {
        mutateDemo((prev) => ({
          ...prev,
          notes: prev.notes.filter((n) => n.id !== noteId),
        }));
        return;
      }

      const prevNotes = notes;
      setNotes((prev) => prev.filter((n) => n.id !== noteId));

      try {
        const supabase = createClient();
        const { error } = await supabase
          .from('notes')
          .delete()
          .eq('id', noteId)
          .eq('author_id', myProfile.id);
        if (error) throw error;

        if (target.image_path && !target.image_path.startsWith('demo')) {
          void supabase.storage
            .from('drawings')
            .remove([target.image_path])
            .catch(() => undefined);
        }
      } catch (err) {
        setNotes(prevNotes);
        throw err;
      }
    },
    [mutateDemo, myProfile, notes]
  );

  const deleteLetter = useCallback(
    async (letterId: string) => {
      if (!myProfile) return;
      const target = letters.find((l) => l.id === letterId);
      if (!target || target.author_id !== myProfile.id || target.is_opened) {
        return;
      }

      if (DEMO_ENABLED) {
        mutateDemo((prev) => ({
          ...prev,
          letters: prev.letters.filter((l) => l.id !== letterId),
        }));
        return;
      }

      const prevLetters = letters;
      setLetters((prev) => prev.filter((l) => l.id !== letterId));

      try {
        const supabase = createClient();
        const { error } = await supabase
          .from('open_when_letters')
          .delete()
          .eq('id', letterId)
          .eq('author_id', myProfile.id)
          .eq('is_opened', false);
        if (error) throw error;
      } catch (err) {
        setLetters(prevLetters);
        throw err;
      }
    },
    [letters, mutateDemo, myProfile]
  );

  const deleteJournalEntry = useCallback(
    async (entryId: string) => {
      if (!myProfile) return;
      const target = journal.find((j) => j.id === entryId);
      if (!target || target.author_id !== myProfile.id) return;

      if (DEMO_ENABLED) {
        mutateDemo((prev) => ({
          ...prev,
          journal: prev.journal.filter((j) => j.id !== entryId),
        }));
        return;
      }

      const prevJournal = journal;
      setJournal((prev) => prev.filter((j) => j.id !== entryId));

      try {
        const supabase = createClient();
        const { error } = await supabase
          .from('journal_entries')
          .delete()
          .eq('id', entryId)
          .eq('author_id', myProfile.id);
        if (error) throw error;

        if (target.photo_path && !target.photo_path.startsWith('demo')) {
          void supabase.storage
            .from('journal')
            .remove([target.photo_path])
            .catch(() => undefined);
        }
      } catch (err) {
        setJournal(prevJournal);
        throw err;
      }
    },
    [journal, mutateDemo, myProfile]
  );

  const recordTruthOrDare = useCallback(
    async (mode: 'truth' | 'dare', promptText: string, completed: boolean) => {
      if (!couple || !myProfile) return;
      if (DEMO_ENABLED) {
        mutateDemo((prev) => ({
          ...prev,
          truthOrDareHistory: [
            {
              id: `tod-${Date.now()}`,
              couple_id: couple.id,
              picker_id: myProfile.id,
              mode,
              prompt_text: promptText,
              completed,
              created_at: new Date().toISOString(),
            },
            ...prev.truthOrDareHistory.slice(0, 19),
          ],
        }));
        return;
      }

      const tempId = `temp-tod-${Date.now()}`;
      const prevHistory = truthOrDareHistory;
      const optimisticItem: TruthOrDareHistory = {
        id: tempId,
        couple_id: couple.id,
        picker_id: myProfile.id,
        mode,
        prompt_text: promptText,
        completed,
        created_at: new Date().toISOString(),
      };
      setTruthOrDareHistory((prev) => [optimisticItem, ...prev.slice(0, 19)]);

      try {
        const supabase = createClient();
        const { data: inserted, error } = await supabase
          .from('truth_or_dare_history')
          .insert({
            couple_id: couple.id,
            picker_id: myProfile.id,
            mode,
            prompt_text: promptText,
            completed,
          })
          .select('*')
          .single();
        if (error) throw error;
        setTruthOrDareHistory((prev) =>
          prev.map((item) =>
            item.id === tempId ? (inserted as TruthOrDareHistory) : item
          )
        );
      } catch {
        setTruthOrDareHistory(prevHistory);
        showToast('לא הצלחנו לשמור את ההיסטוריה');
      }
    },
    [couple, mutateDemo, myProfile, showToast, truthOrDareHistory]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      isDemoMode: DEMO_ENABLED,
      authenticated,
      couple,
      myProfile,
      partnerProfile,
      demoProfiles: demoState?.profiles ?? [],
      themeMode,
      dailyStatusByQuestion,
      dailyAnswers,
      notes,
      totalHeartsToday,
      myHeartsToday,
      letters,
      journal,
      quizQuestions,
      thisOrThatVotes,
      truthOrDareHistory,
      incomingHearts,
      toasts,
      showToast,
      setThemeMode,
      setPreviewThemeMode,
      switchDemoPartner,
      resetDemo,
      signInWithEmail,
      signUpWithEmail,
      signOut,
      createCouple,
      joinCouple,
      completeCreatorOnboarding,
      completeJoinerOnboarding,
      refreshProfiles,
      updateProfile,
      updateStartDate,
      checkInLocation,
      submitDailyAnswer,
      saveDrawingNote,
      deleteNote,
      sendHeartTap,
      createOpenWhenLetter,
      openLetter,
      deleteLetter,
      addJournalEntry,
      deleteJournalEntry,
      createQuizQuestion,
      answerQuizQuestion,
      voteThisOrThat,
      recordTruthOrDare,
      refreshData,
    }),
    [
      ready,
      authenticated,
      couple,
      myProfile,
      partnerProfile,
      demoState?.profiles,
      themeMode,
      dailyStatusByQuestion,
      dailyAnswers,
      notes,
      totalHeartsToday,
      myHeartsToday,
      letters,
      journal,
      quizQuestions,
      thisOrThatVotes,
      truthOrDareHistory,
      incomingHearts,
      toasts,
      showToast,
      setThemeMode,
      setPreviewThemeMode,
      switchDemoPartner,
      resetDemo,
      signInWithEmail,
      signUpWithEmail,
      signOut,
      createCouple,
      joinCouple,
      completeCreatorOnboarding,
      completeJoinerOnboarding,
      refreshProfiles,
      updateProfile,
      updateStartDate,
      checkInLocation,
      submitDailyAnswer,
      saveDrawingNote,
      deleteNote,
      sendHeartTap,
      createOpenWhenLetter,
      openLetter,
      deleteLetter,
      addJournalEntry,
      deleteJournalEntry,
      createQuizQuestion,
      answerQuizQuestion,
      voteThisOrThat,
      recordTruthOrDare,
      refreshData,
    ]
  );

  // Reference getDailyQuestionForDate so bundler keeps consistent seed sync
  void getDailyQuestionForDate;

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
