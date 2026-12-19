import type { GenderRole } from '@/lib/data/types';

export interface PendingOnboardingDraft {
  mode: 'creator' | 'joiner';
  email?: string;
  inviteCode?: string;
  displayName: string;
  genderRole: GenderRole;
  partnerNickname: string;
  startDate: string;
  avatarDataUrl?: string | null;
  savedAt: number;
}

const DRAFT_KEY = 'miamor_pending_onboarding_v1';
const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

export function saveOnboardingDraft(
  draft: Omit<PendingOnboardingDraft, 'savedAt'>
): void {
  if (typeof window === 'undefined') return;
  const payload: PendingOnboardingDraft = {
    ...draft,
    savedAt: Date.now(),
  };
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
  } catch {
    // Fallback without avatar if localStorage quota is exceeded
    try {
      const compact: PendingOnboardingDraft = { ...payload, avatarDataUrl: null };
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage errors silently
    }
  }
}

export function loadOnboardingDraft(): PendingOnboardingDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingOnboardingDraft>;
    if (!parsed || (parsed.mode !== 'creator' && parsed.mode !== 'joiner')) {
      window.localStorage.removeItem(DRAFT_KEY);
      return null;
    }
    if (
      typeof parsed.savedAt !== 'number' ||
      Date.now() - parsed.savedAt > DRAFT_TTL_MS
    ) {
      window.localStorage.removeItem(DRAFT_KEY);
      return null;
    }
    if (
      (parsed.genderRole !== 'her' && parsed.genderRole !== 'him') ||
      typeof parsed.displayName !== 'string' ||
      typeof parsed.partnerNickname !== 'string' ||
      typeof parsed.startDate !== 'string'
    ) {
      window.localStorage.removeItem(DRAFT_KEY);
      return null;
    }
    return parsed as PendingOnboardingDraft;
  } catch {
    return null;
  }
}

export function clearOnboardingDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Ignore
  }
}
