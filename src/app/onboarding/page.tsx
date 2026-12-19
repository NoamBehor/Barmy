'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Camera,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Heart,
  Loader2,
  Lock,
  MailCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { previewSupabaseInviteRole } from '@/lib/data/supabaseService';
import type { GenderRole } from '@/lib/data/types';
import {
  g,
  getNicknamePromptConfig,
  translateAuthErrorHe,
} from '@/lib/hebrew';
import { compressImageFile } from '@/lib/image';
import {
  clearOnboardingDraft,
  loadOnboardingDraft,
  saveOnboardingDraft,
} from '@/lib/onboardingDraft';

type OnboardingView =
  | 'entry'
  | 'creator-details'
  | 'creator-auth'
  | 'joiner-code'
  | 'joiner-details'
  | 'joiner-auth'
  | 'signin'
  | 'email-confirm';

const ROLE_META: Record<
  GenderRole,
  { title: string; subtitle: string; swatch: string; dot: string }
> = {
  her: {
    title: 'בת זוג',
    subtitle: 'ורוד בהיר עדין',
    swatch: '#FDF1F5',
    dot: '#C95B84',
  },
  him: {
    title: 'בן זוג',
    subtitle: 'כחול בהיר עדין',
    swatch: '#EEF6FC',
    dot: '#2F6F9F',
  },
};

export default function OnboardingPage() {
  const router = useRouter();
  const {
    ready,
    isDemoMode,
    authenticated,
    myProfile,
    partnerProfile,
    signInWithEmail,
    signUpWithEmail,
    completeCreatorOnboarding,
    completeJoinerOnboarding,
    setPreviewThemeMode,
    signOut,
    showToast,
  } = useApp();

  const [view, setView] = useState<OnboardingView>('entry');
  const [authSubMode, setAuthSubMode] = useState<'signup' | 'signin'>('signup');

  // Shared form state
  const [displayName, setDisplayName] = useState('');
  const [creatorRole, setCreatorRole] = useState<GenderRole>('her');
  const [inviterRole, setInviterRole] = useState<GenderRole | null>(null);
  const [partnerNickname, setPartnerNickname] = useState('');
  const [startDate, setStartDate] = useState('2025-11-01');
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  // Joiner invite code state
  const [inviteCode, setInviteCode] = useState('');
  const [codeLoading, setCodeLoading] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);

  // Credentials state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resumingDraft, setResumingDraft] = useState(false);

  const autoValidatedRef = useRef(false);
  const autoResumedRef = useRef(false);

  // Derive active role cleanly for each flow
  const joinerRole: GenderRole | null = inviterRole
    ? inviterRole === 'him'
      ? 'her'
      : 'him'
    : null;
  const activeRole: GenderRole =
    view.startsWith('joiner-') && joinerRole ? joinerRole : creatorRole;
  const partnerTargetRole: GenderRole =
    view.startsWith('joiner-') && inviterRole
      ? inviterRole
      : activeRole === 'her'
      ? 'him'
      : 'her';
  const nicknameConfig = getNicknamePromptConfig(partnerTargetRole);

  // Redirect already completed users cleanly
  useEffect(() => {
    if (!ready || isDemoMode) return;
    if (!authenticated || !myProfile?.onboarding_completed || !myProfile?.couple_id) {
      return;
    }
    const partnerReady = Boolean(partnerProfile && partnerProfile.onboarding_completed);
    router.replace(partnerReady ? '/' : '/waiting');
  }, [authenticated, isDemoMode, myProfile, partnerProfile, ready, router]);

  // Apply saved draft automatically when returning from email confirmation link
  useEffect(() => {
    if (!ready || isDemoMode || !authenticated || autoResumedRef.current) return;
    if (myProfile?.onboarding_completed && myProfile?.couple_id) return;
    if (submitting) return;

    const draft = loadOnboardingDraft();
    if (!draft) return;

    autoResumedRef.current = true;
    setResumingDraft(true);
    setPreviewThemeMode(draft.genderRole);

    const run = async () => {
      try {
        if (draft.mode === 'creator') {
          await completeCreatorOnboarding({
            displayName: draft.displayName,
            genderRole: draft.genderRole,
            partnerNickname: draft.partnerNickname,
            startDate: draft.startDate,
            avatarDataUrl: draft.avatarDataUrl,
          });
          clearOnboardingDraft();
          showToast('החשבון והחדר הזוגי מוכנים! 💌');
          router.replace('/waiting');
        } else if (draft.inviteCode) {
          await completeJoinerOnboarding({
            inviteCode: draft.inviteCode,
            displayName: draft.displayName,
            genderRole: draft.genderRole,
            partnerNickname: draft.partnerNickname,
            avatarDataUrl: draft.avatarDataUrl,
          });
          clearOnboardingDraft();
          showToast('התחברתם יחד בהצלחה! ❤️');
          router.replace('/');
        }
      } catch (err: unknown) {
        autoResumedRef.current = false;
        showToast(translateAuthErrorHe(err));
      } finally {
        setResumingDraft(false);
      }
    };

    void run();
  }, [
    authenticated,
    completeCreatorOnboarding,
    completeJoinerOnboarding,
    isDemoMode,
    myProfile?.couple_id,
    myProfile?.onboarding_completed,
    ready,
    router,
    setPreviewThemeMode,
    showToast,
    submitting,
  ]);

  const validateInviteCode = useCallback(
    async (rawCode: string) => {
      const normalized = rawCode.trim().toUpperCase();
      setCodeError(null);
      if (normalized.length !== 6) {
        setCodeError('יש להזין קוד בן 6 תווים בדיוק.');
        return;
      }

      setCodeLoading(true);
      try {
        if (isDemoMode) {
          setInviteCode(normalized);
          setInviterRole('her');
          setPreviewThemeMode('him');
          setView('joiner-details');
          return;
        }

        const preview = await previewSupabaseInviteRole(normalized);
        if (!preview.valid) {
          setCodeError('קוד ההזמנה לא נמצא — בדקו שהוא בן 6 תווים בדיוק.');
          return;
        }
        if (preview.is_full) {
          setCodeError('הקוד הזה כבר משויך לזוג פעיל (מקסימום 2 בני זוג).');
          return;
        }
        if (!preview.inviter_role) {
          setCodeError('החצי השני עדיין מסיים את ההרשמה — נסו שוב בעוד כמה שניות.');
          return;
        }

        const lockedOpposite: GenderRole =
          preview.inviter_role === 'him' ? 'her' : 'him';
        setInviteCode(normalized);
        setInviterRole(preview.inviter_role);
        setPreviewThemeMode(lockedOpposite);
        setPartnerNickname('');
        setView('joiner-details');
      } catch (err: unknown) {
        setCodeError(translateAuthErrorHe(err));
      } finally {
        setCodeLoading(false);
      }
    },
    [isDemoMode, setPreviewThemeMode]
  );

  // Skip straight to Joiner flow if ?invite=CODE is in the URL
  useEffect(() => {
    if (typeof window === 'undefined' || autoValidatedRef.current) return;
    const urlCode = new URLSearchParams(window.location.search)
      .get('invite')
      ?.trim()
      .toUpperCase()
      .slice(0, 6);
    if (urlCode && urlCode.length > 0) {
      autoValidatedRef.current = true;
      setInviteCode(urlCode);
      setView('joiner-code');
      if (urlCode.length === 6) {
        void validateInviteCode(urlCode);
      }
    }
  }, [validateInviteCode]);

  async function handleAvatarSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 512, 0.84);
      setAvatarPreview(compressed.dataUrl);
    } catch {
      showToast('שגיאה בטעינת התמונה');
    } finally {
      e.target.value = '';
    }
  }

  function handleSelectCreatorRole(role: GenderRole) {
    setCreatorRole(role);
    setPreviewThemeMode(role);
  }

  async function handleCreatorDetailsSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!displayName.trim() || !partnerNickname.trim()) {
      showToast('נא למלא שם תצוגה וכינוי לחצי השני');
      return;
    }

    // If user is already authenticated (e.g. incomplete account or demo mode), finalize right away
    if (authenticated || isDemoMode) {
      setSubmitting(true);
      setAuthError(null);
      try {
        await completeCreatorOnboarding({
          displayName,
          genderRole: creatorRole,
          partnerNickname,
          startDate,
          avatarDataUrl: avatarPreview,
        });
        clearOnboardingDraft();
        showToast(isDemoMode ? 'ברוכים הבאים ל-Barni ❤️' : 'קוד ההזמנה הזוגי נוצר! 💌');
        router.replace(isDemoMode ? '/' : '/waiting');
      } catch (err: unknown) {
        showToast(translateAuthErrorHe(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setAuthSubMode('signup');
    setAuthError(null);
    setView('creator-auth');
  }

  async function handleJoinerDetailsSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!joinerRole) return;
    if (!displayName.trim() || !partnerNickname.trim()) {
      showToast('נא למלא שם תצוגה וכינוי לחצי השני');
      return;
    }

    if (authenticated || isDemoMode) {
      setSubmitting(true);
      setAuthError(null);
      try {
        await completeJoinerOnboarding({
          inviteCode,
          displayName,
          genderRole: joinerRole,
          partnerNickname,
          avatarDataUrl: avatarPreview,
        });
        clearOnboardingDraft();
        showToast('התחברתם יחד בהצלחה! ❤️');
        router.replace('/');
      } catch (err: unknown) {
        showToast(translateAuthErrorHe(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setAuthSubMode('signup');
    setAuthError(null);
    setView('joiner-auth');
  }

  async function handleCredentialsSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);

    const isCreator = view === 'creator-auth';
    const committedRole: GenderRole = isCreator
      ? creatorRole
      : joinerRole ?? 'her';

    saveOnboardingDraft({
      mode: isCreator ? 'creator' : 'joiner',
      email: email.trim(),
      inviteCode: isCreator ? undefined : inviteCode,
      displayName: displayName.trim(),
      genderRole: committedRole,
      partnerNickname: partnerNickname.trim(),
      startDate,
      avatarDataUrl: avatarPreview,
    });

    try {
      if (authSubMode === 'signup') {
        const res = await signUpWithEmail(email.trim(), password);
        if (res.needsEmailConfirmation) {
          setView('email-confirm');
          showToast('נשלח מייל אימות לתיבה שלך ✉️');
          return;
        }
      } else {
        await signInWithEmail(email.trim(), password);
      }

      if (isCreator) {
        await completeCreatorOnboarding({
          displayName,
          genderRole: committedRole,
          partnerNickname,
          startDate,
          avatarDataUrl: avatarPreview,
        });
        clearOnboardingDraft();
        showToast('קוד ההזמנה הזוגי נוצר! 💌');
        router.replace('/waiting');
      } else {
        await completeJoinerOnboarding({
          inviteCode,
          displayName,
          genderRole: committedRole,
          partnerNickname,
          avatarDataUrl: avatarPreview,
        });
        clearOnboardingDraft();
        showToast('התחברתם יחד בהצלחה! ❤️');
        router.replace('/');
      }
    } catch (err: unknown) {
      const msg = translateAuthErrorHe(err);
      setAuthError(msg);
      showToast(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignInOnly(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      await signInWithEmail(email.trim(), password);
      showToast('התחברת בהצלחה 💕');
    } catch (err: unknown) {
      const msg = translateAuthErrorHe(err);
      setAuthError(msg);
      showToast(msg);
    } finally {
      setSubmitting(false);
    }
  }

  if (resumingDraft) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 px-6 text-center">
        <Loader2
          className="h-8 w-8 animate-spin"
          style={{ color: 'var(--accent-primary)' }}
        />
        <p className="font-serif text-xl font-bold">משלים את ההרשמה שלך…</p>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          שומרים את הפרטים שבחרת ומכינים את המרחב הזוגי
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] px-4 py-8">
      {/* Brand Header */}
      <div className="mb-6 text-center">
        <div
          className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full shadow-md"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-on-primary)',
          }}
        >
          <Heart className="h-7 w-7 fill-current" />
        </div>
        <h1 dir="ltr" className="font-serif text-3xl font-bold">Barni</h1>
        <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
          המרחב הפרטי והרומנטי של שניכם
        </p>
      </div>

      {/* ENTRY VIEW */}
      {view === 'entry' && (
        <section className="space-y-3.5">
          <div className="surface-card space-y-3 rounded-[26px] p-5">
            <button
              type="button"
              onClick={() => {
                setPreviewThemeMode(creatorRole);
                setView('creator-details');
              }}
              className="flex min-h-[68px] w-full items-center gap-3.5 rounded-2xl p-4 text-start shadow-sm transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-on-primary)',
              }}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/20">
                <Sparkles className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold">יצירת זוג חדש</span>
                <span className="mt-0.5 block text-xs opacity-90">
                  פתחו חדר פרטי וקבלו קוד הזמנה לשליחה לחצי השני
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCodeError(null);
                setView('joiner-code');
              }}
              className="flex min-h-[68px] w-full items-center gap-3.5 rounded-2xl border p-4 text-start transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-primary)',
                }}
              >
                <UserPlus className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold">יש לי קוד הזמנה</span>
                <span
                  className="mt-0.5 block text-xs"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  התחברו מיד עם הקוד שקיבלתם מהחצי השני
                </span>
              </span>
            </button>
          </div>

          {!isDemoMode && !authenticated && (
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setView('signin');
              }}
              className="w-full py-2 text-center text-xs font-semibold underline-offset-4 hover:underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              כבר יש לך חשבון? התחברות
            </button>
          )}

          {!isDemoMode && authenticated && (
            <button
              type="button"
              onClick={() => void signOut()}
              className="w-full py-2 text-center text-xs font-semibold text-rose-500"
            >
              התנתקות מהחשבון הנוכחי
            </button>
          )}

          {isDemoMode && (
            <button
              type="button"
              onClick={() => router.push('/')}
              className="w-full py-1 text-center text-xs underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              חזרה למסך הבית של מצב ההדגמה
            </button>
          )}
        </section>
      )}

      {/* CREATOR — STEP 1: PROFILE DETAILS FIRST */}
      {view === 'creator-details' && (
        <form
          onSubmit={handleCreatorDetailsSubmit}
          className="surface-card space-y-5 rounded-[26px] p-5"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setView('entry')}
              className="flex h-9 items-center gap-1 rounded-full border px-3 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <ChevronRight className="h-4 w-4" />
              <span>חזרה</span>
            </button>
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-primary)',
              }}
            >
              {authenticated || isDemoMode ? 'השלמת פרטים' : 'שלב 1 מתוך 2'}
            </span>
          </div>

          <div className="text-center">
            <h2 className="font-serif text-xl font-bold">פרטים אישיים</h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
              {g(
                creatorRole,
                'בחרי את הסגנון שלך כדי להתחיל את החדר הפרטי של שניכם',
                'בחר את הסגנון שלך כדי להתחיל את החדר הפרטי של שניכם'
              )}
            </p>
          </div>

          {/* Avatar Picker */}
          <div className="flex flex-col items-center">
            <label className="relative cursor-pointer rounded-full focus-within:ring-2 focus-within:ring-[var(--accent-primary)] focus-within:ring-offset-2">
              <div
                className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2"
                style={{
                  borderColor: 'var(--accent-primary)',
                  backgroundColor: 'var(--bg-surface-subtle)',
                }}
              >
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="תמונת פרופיל"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Camera className="h-6 w-6" style={{ color: 'var(--text-muted)' }} />
                )}
              </div>
              <span
                className="absolute bottom-0 end-0 flex h-7 w-7 items-center justify-center rounded-full shadow"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-on-primary)',
                }}
              >
                <Camera className="h-3.5 w-3.5" />
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarSelect}
                className="hidden"
              />
            </label>
            <span className="mt-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
              תמונת פרופיל (אופציונלי)
            </span>
          </div>

          {/* Display Name */}
          <div>
            <label htmlFor="creator-name" className="mb-1.5 block text-xs font-semibold">
              איך קוראים לך?
            </label>
            <input
              id="creator-name"
              name="display_name"
              type="text"
              autoComplete="name"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="השם שלך"
              className="w-full rounded-2xl border px-3.5 py-3 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            />
          </div>

          {/* Gender Role Selector (Creator chooses freely with live theme preview) */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold">
              סגנון עיצוב ופנייה אישית
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              {(['her', 'him'] as const).map((role) => {
                const item = ROLE_META[role];
                const selected = creatorRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => handleSelectCreatorRole(role)}
                    className="rounded-2xl border p-3 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                    style={{
                      backgroundColor: selected
                        ? 'var(--accent-soft)'
                        : 'var(--bg-surface-subtle)',
                      borderColor: selected
                        ? 'var(--accent-primary)'
                        : 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="h-5 w-5 rounded-full border"
                        style={{
                          backgroundColor: item.swatch,
                          borderColor: item.dot,
                        }}
                      />
                      {selected && (
                        <Check
                          className="h-4 w-4"
                          style={{ color: 'var(--accent-primary)' }}
                        />
                      )}
                    </div>
                    <p className="mt-2 text-sm font-bold">{item.title}</p>
                    <p
                      className="text-[11px]"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {item.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Partner Nickname */}
          <div>
            <label
              htmlFor="creator-nickname"
              className="mb-1.5 block text-xs font-semibold"
            >
              {nicknameConfig.label}
            </label>
            <input
              id="creator-nickname"
              name="partner_nickname"
              type="text"
              autoComplete="off"
              required
              value={partnerNickname}
              onChange={(e) => setPartnerNickname(e.target.value)}
              placeholder={`לדוגמה: ${nicknameConfig.placeholder}`}
              className="w-full rounded-2xl border px-3.5 py-3 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {nicknameConfig.suggestions.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setPartnerNickname(chip)}
                  className="rounded-full border px-2.5 py-1 text-[11px]"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Relationship Start Date */}
          <div>
            <label
              htmlFor="creator-start-date"
              className="mb-1.5 block text-xs font-semibold"
            >
              מתי התחלתם לצאת?
            </label>
            <input
              id="creator-start-date"
              name="relationship_start_date"
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-2xl border px-3.5 py-3 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[48px] w-full rounded-2xl text-sm font-bold transition-transform active:scale-[0.98] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-on-primary)',
            }}
          >
            {submitting
              ? 'יוצר את החדר שלכם…'
              : authenticated || isDemoMode
              ? 'יצירת חדר זוגי והמשך 💌'
              : 'המשך ליצירת חשבון ←'}
          </button>
        </form>
      )}

      {/* JOINER — STEP 0: INVITE CODE CHECK FIRST */}
      {view === 'joiner-code' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void validateInviteCode(inviteCode);
          }}
          className="surface-card space-y-4 rounded-[26px] p-5"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setCodeError(null);
                setView('entry');
              }}
              className="flex h-9 items-center gap-1 rounded-full border px-3 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <ChevronRight className="h-4 w-4" />
              <span>חזרה</span>
            </button>
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-primary)',
              }}
            >
              הצטרפות עם קוד
            </span>
          </div>

          <div>
            <h2 className="font-serif text-xl font-bold">הזנת קוד הזמנה</h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
              הזינו את הקוד בן 6 התווים שקיבלתם מהחצי השני כדי להתחבר לחדר הפרטי שלכם.
            </p>
          </div>

          <input
            type="text"
            name="invite_code"
            dir="ltr"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-label="קוד הזמנה בן 6 תווים"
            maxLength={6}
            value={inviteCode}
            onChange={(e) => {
              setCodeError(null);
              setInviteCode(e.target.value.toUpperCase());
            }}
            placeholder="A7K9P2"
            className="w-full rounded-2xl border px-4 py-3.5 text-center font-rounded text-xl font-bold tracking-[0.26em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
          />

          {codeError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600"
            >
              {codeError}
            </p>
          )}

          <button
            type="submit"
            disabled={codeLoading || inviteCode.trim().length !== 6}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold transition-transform active:scale-[0.98] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-on-primary)',
            }}
          >
            {codeLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>בודק קוד…</span>
              </>
            ) : (
              <span>בדיקת קוד הזמנה</span>
            )}
          </button>
        </form>
      )}

      {/* JOINER — STEP 1: DETAILS FIRST (ONLY THE SINGLE COMPLEMENTARY ROLE SHOWN) */}
      {view === 'joiner-details' && joinerRole && inviterRole && (
        <form
          onSubmit={handleJoinerDetailsSubmit}
          className="surface-card space-y-5 rounded-[26px] p-5"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setView('joiner-code')}
              className="flex h-9 items-center gap-1 rounded-full border px-3 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <ChevronRight className="h-4 w-4" />
              <span>שינוי קוד</span>
            </button>
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-primary)',
              }}
            >
              {authenticated || isDemoMode ? 'השלמת פרטים' : 'שלב 1 מתוך 2'}
            </span>
          </div>

          <div className="text-center">
            <h2 className="font-serif text-xl font-bold">כיף שהגעת! 💕</h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
              {g(
                joinerRole,
                'מלאי את הפרטים שלך כדי להצטרף לחדר הפרטי',
                'מלא את הפרטים שלך כדי להצטרף לחדר הפרטי'
              )}
            </p>
          </div>

          {/* Single Locked Complementary Role Card ONLY */}
          <div
            className="rounded-2xl border p-3.5"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent-primary)',
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span
                  className="h-5 w-5 rounded-full border"
                  style={{
                    backgroundColor: ROLE_META[joinerRole].swatch,
                    borderColor: ROLE_META[joinerRole].dot,
                  }}
                />
                <div>
                  <p className="text-sm font-bold">{ROLE_META[joinerRole].title}</p>
                  <p
                    className="text-[11px]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {ROLE_META[joinerRole].subtitle}
                  </p>
                </div>
              </div>
              <Lock
                className="h-4 w-4"
                style={{ color: 'var(--accent-primary)' }}
              />
            </div>
            <p
              className="mt-2.5 text-[11px] leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              {inviterRole === 'him'
                ? 'בן הזוג שלך כבר בחר פרופיל בן זוג — הפרופיל שלך הותאם אוטומטית לבת זוג.'
                : 'בת הזוג שלך כבר בחרה פרופיל בת זוג — הפרופיל שלך הותאם אוטומטית לבן זוג.'}
            </p>
          </div>

          {/* Avatar Picker */}
          <div className="flex flex-col items-center">
            <label className="relative cursor-pointer rounded-full focus-within:ring-2 focus-within:ring-[var(--accent-primary)] focus-within:ring-offset-2">
              <div
                className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2"
                style={{
                  borderColor: 'var(--accent-primary)',
                  backgroundColor: 'var(--bg-surface-subtle)',
                }}
              >
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="תמונת פרופיל"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Camera className="h-6 w-6" style={{ color: 'var(--text-muted)' }} />
                )}
              </div>
              <span
                className="absolute bottom-0 end-0 flex h-7 w-7 items-center justify-center rounded-full shadow"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-on-primary)',
                }}
              >
                <Camera className="h-3.5 w-3.5" />
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarSelect}
                className="hidden"
              />
            </label>
            <span className="mt-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
              תמונת פרופיל (אופציונלי)
            </span>
          </div>

          {/* Display Name */}
          <div>
            <label htmlFor="joiner-name" className="mb-1.5 block text-xs font-semibold">
              איך קוראים לך?
            </label>
            <input
              id="joiner-name"
              name="display_name"
              type="text"
              autoComplete="name"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="השם שלך"
              className="w-full rounded-2xl border px-3.5 py-3 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            />
          </div>

          {/* Dynamic Partner Nickname */}
          <div>
            <label
              htmlFor="joiner-nickname"
              className="mb-1.5 block text-xs font-semibold"
            >
              {nicknameConfig.label}
            </label>
            <input
              id="joiner-nickname"
              name="partner_nickname"
              type="text"
              autoComplete="off"
              required
              value={partnerNickname}
              onChange={(e) => setPartnerNickname(e.target.value)}
              placeholder={`לדוגמה: ${nicknameConfig.placeholder}`}
              className="w-full rounded-2xl border px-3.5 py-3 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {nicknameConfig.suggestions.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setPartnerNickname(chip)}
                  className="rounded-full border px-2.5 py-1 text-[11px]"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[48px] w-full rounded-2xl text-sm font-bold transition-transform active:scale-[0.98] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-on-primary)',
            }}
          >
            {submitting
              ? 'מתחבר לזוגיות…'
              : authenticated || isDemoMode
              ? 'הצטרפות וכניסה ל-Barni ❤️'
              : 'המשך להצטרפות ←'}
          </button>
        </form>
      )}

      {/* CREATOR / JOINER — STEP 2: ACCOUNT CREDENTIALS */}
      {(view === 'creator-auth' || view === 'joiner-auth') && (
        <form
          onSubmit={handleCredentialsSubmit}
          className="surface-card space-y-4 rounded-[26px] p-5"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                setView(view === 'creator-auth' ? 'creator-details' : 'joiner-details')
              }
              className="flex h-9 items-center gap-1 rounded-full border px-3 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <ChevronRight className="h-4 w-4" />
              <span>חזרה</span>
            </button>
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-primary)',
              }}
            >
              שלב 2 מתוך 2
            </span>
          </div>

          <div className="text-center">
            <h2 className="font-serif text-xl font-bold">
              {authSubMode === 'signup' ? 'יצירת חשבון' : 'התחברות לחשבון'}
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
              {view === 'creator-auth'
                ? 'נשמור את כל הפרטים שלך וניצור מיד את קוד ההזמנה הזוגי'
                : 'נשמור את הפרטים שלך ונחבר אותך מיד לחצי השני'}
            </p>
          </div>

          <div
            className="grid grid-cols-2 gap-1 rounded-2xl p-1"
            style={{ backgroundColor: 'var(--bg-surface-subtle)' }}
          >
            {(['signup', 'signin'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setAuthSubMode(mode);
                }}
                className="rounded-xl py-2 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor:
                    authSubMode === mode ? 'var(--bg-surface)' : 'transparent',
                  color:
                    authSubMode === mode
                      ? 'var(--text-primary)'
                      : 'var(--text-secondary)',
                }}
              >
                {mode === 'signup' ? 'חשבון חדש' : 'יש לי חשבון'}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="cred-email" className="mb-1 block text-xs font-medium">
              אימייל
            </label>
            <input
              id="cred-email"
              name="email"
              type="email"
              dir="ltr"
              autoComplete="email"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-2xl border px-3.5 py-3 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            />
          </div>

          <div>
            <label htmlFor="cred-password" className="mb-1 block text-xs font-medium">
              סיסמה
            </label>
            <div className="relative">
              <input
                id="cred-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                autoComplete={
                  authSubMode === 'signup' ? 'new-password' : 'current-password'
                }
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="לפחות 6 תווים"
                className="w-full rounded-2xl border ps-11 pe-3.5 py-3 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  borderColor: 'var(--border-subtle)',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'הסתר סיסמה' : 'הצג סיסמה'}
                className="absolute inset-y-0 start-1.5 flex w-9 items-center justify-center rounded-xl"
                style={{ color: 'var(--text-secondary)' }}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {authError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600"
            >
              {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold transition-transform active:scale-[0.98] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-on-primary)',
            }}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>מסיים הרשמה…</span>
              </>
            ) : view === 'creator-auth' ? (
              <span>סיום ויצירת קוד הזמנה 💌</span>
            ) : (
              <span>סיום והצטרפות ל-Barni ❤️</span>
            )}
          </button>
        </form>
      )}

      {/* RETURNING USER SIGN-IN */}
      {view === 'signin' && (
        <form
          onSubmit={handleSignInOnly}
          className="surface-card space-y-4 rounded-[26px] p-5"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setView('entry')}
              className="flex h-9 items-center gap-1 rounded-full border px-3 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <ChevronRight className="h-4 w-4" />
              <span>חזרה</span>
            </button>
          </div>

          <div className="text-center">
            <h2 className="font-serif text-xl font-bold">התחברות ל-Barni</h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
              הזינו אימייל וסיסמה כדי לחזור למרחב הזוגי שלכם
            </p>
          </div>

          <div>
            <label htmlFor="signin-email" className="mb-1 block text-xs font-medium">
              אימייל
            </label>
            <input
              id="signin-email"
              name="email"
              type="email"
              dir="ltr"
              autoComplete="email"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-2xl border px-3.5 py-3 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            />
          </div>

          <div>
            <label htmlFor="signin-password" className="mb-1 block text-xs font-medium">
              סיסמה
            </label>
            <div className="relative">
              <input
                id="signin-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                autoComplete="current-password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="לפחות 6 תווים"
                className="w-full rounded-2xl border ps-11 pe-3.5 py-3 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  borderColor: 'var(--border-subtle)',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'הסתר סיסמה' : 'הצג סיסמה'}
                className="absolute inset-y-0 start-1.5 flex w-9 items-center justify-center rounded-xl"
                style={{ color: 'var(--text-secondary)' }}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {authError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600"
            >
              {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold transition-transform active:scale-[0.98] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-on-primary)',
            }}
          >
            {submitting ? 'מתחבר…' : 'כניסה'}
          </button>
        </form>
      )}

      {/* EMAIL CONFIRMATION NOTICE (draft persisted in localStorage) */}
      {view === 'email-confirm' && (
        <section className="surface-card space-y-4 rounded-[26px] p-6 text-center">
          <div
            className="mx-auto flex h-14 w-14 items-center justify-center rounded-full"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-primary)',
            }}
          >
            <MailCheck className="h-7 w-7" />
          </div>
          <h2 className="font-serif text-xl font-bold">כמעט שם! בדקו את האימייל</h2>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            שלחנו קישור אימות לכתובת{' '}
            <strong dir="ltr" className="font-rounded">
              {email}
            </strong>
            . כל הפרטים שבחרת נשמרו במכשיר ויחולו אוטומטית בהתחברות הראשונה לאחר האימות.
          </p>
          <button
            type="button"
            onClick={() => {
              setAuthError(null);
              setView('signin');
            }}
            className="min-h-[46px] w-full rounded-2xl text-sm font-bold"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-on-primary)',
            }}
          >
            מעבר להתחברות לאחר האימות
          </button>
        </section>
      )}
    </div>
  );
}
