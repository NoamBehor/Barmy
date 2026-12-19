'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Check,
  Copy,
  Heart,
  Link2,
  LogOut,
  RefreshCw,
  Share2,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { StorageImage } from '@/components/ui/StorageImage';
import { g } from '@/lib/hebrew';

export default function WaitingRoomPage() {
  const router = useRouter();
  const {
    ready,
    isDemoMode,
    authenticated,
    couple,
    myProfile,
    partnerProfile,
    refreshProfiles,
    refreshData,
    signOut,
    showToast,
  } = useApp();

  const [checking, setChecking] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const myRole = myProfile?.gender_role ?? 'her';
  const inviteCode = couple?.invite_code ?? '';
  const partnerReady = Boolean(partnerProfile && partnerProfile.onboarding_completed);

  // Redirect automatically once partner joins and completes onboarding
  useEffect(() => {
    if (!ready || isDemoMode) return;
    if (!authenticated || !myProfile?.couple_id || !myProfile?.onboarding_completed) {
      router.replace('/onboarding');
      return;
    }
    if (partnerReady) {
      void refreshData().finally(() => {
        router.replace('/');
      });
    }
  }, [
    authenticated,
    isDemoMode,
    myProfile?.couple_id,
    myProfile?.onboarding_completed,
    partnerReady,
    ready,
    refreshData,
    router,
  ]);

  // Gentle polling fallback alongside AppProvider's live Realtime subscription
  useEffect(() => {
    if (!ready || isDemoMode || !authenticated || !couple?.id || partnerReady) {
      return;
    }
    const timer = setInterval(() => {
      void refreshProfiles().catch(() => undefined);
    }, 5000);
    return () => clearInterval(timer);
  }, [authenticated, couple?.id, isDemoMode, partnerReady, ready, refreshProfiles]);

  async function handleManualCheck() {
    setChecking(true);
    try {
      await refreshProfiles();
    } catch {
      showToast('לא הצלחנו לבדוק כרגע — נסו שוב בעוד רגע');
    } finally {
      setChecking(false);
    }
  }

  async function handleCopyCode() {
    if (!inviteCode) return;
    try {
      await navigator.clipboard?.writeText(inviteCode);
      setCopiedCode(true);
      showToast('קוד ההזמנה הועתק! 📋');
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      showToast('לא ניתן היה להעתיק את הקוד');
    }
  }

  function getInviteUrl() {
    if (typeof window === 'undefined' || !inviteCode) return '';
    return `${window.location.origin}/onboarding?invite=${inviteCode}`;
  }

  async function handleCopyLink() {
    const url = getInviteUrl();
    if (!url) return;
    try {
      await navigator.clipboard?.writeText(url);
      setCopiedLink(true);
      showToast('קישור ההצטרפות הועתק! 🔗');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      showToast('לא ניתן היה להעתיק את הקישור');
    }
  }

  async function handleShare() {
    const url = getInviteUrl();
    if (!url) return;
    const shareText = g(
      myRole,
      `בוא נתחבר ב-Barni ❤️ קוד ההזמנה שלנו: ${inviteCode}`,
      `בואי נתחבר ב-Barni ❤️ קוד ההזמנה שלנו: ${inviteCode}`
    );
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Barni ❤️',
          text: shareText,
          url,
        });
        return;
      } catch {
        // User cancelled or share unsupported — fall back to copy
      }
    }
    await handleCopyLink();
  }

  return (
    <div className="flex min-h-[100dvh] flex-col justify-between px-4 py-8">
      <div className="space-y-5">
        {/* Header Brand */}
        <div className="text-center">
          <p
            dir="ltr"
            className="font-serif text-xl font-bold"
            style={{ color: 'var(--accent-primary)' }}
          >
            Barni
          </p>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
            חדר המתנה פרטי
          </p>
        </div>

        {/* Hero Waiting Card */}
        <section className="surface-card space-y-5 rounded-[28px] p-6 text-center">
          <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
            <motion.span
              aria-hidden="true"
              animate={{ scale: [1, 1.28, 1], opacity: [0.45, 0.08, 0.45] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 rounded-full"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            />
            <div
              className="relative h-20 w-20 overflow-hidden rounded-full border-[3px] shadow-md"
              style={{
                borderColor: 'var(--bg-surface)',
                backgroundColor: 'var(--accent-soft)',
              }}
            >
              <StorageImage
                src={myProfile?.avatar_url}
                alt={myProfile?.display_name || 'אני'}
                bucket="avatars"
                storagePath={myProfile?.avatar_path}
                className="h-full w-full object-cover"
                fallback={
                  <div
                    className="flex h-full w-full items-center justify-center font-serif text-2xl font-bold"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    {(myProfile?.display_name || 'א').slice(0, 1)}
                  </div>
                }
              />
            </div>
            <span
              className="absolute -bottom-0.5 -end-0.5 flex h-8 w-8 items-center justify-center rounded-full border-2 shadow-sm"
              style={{
                backgroundColor: 'var(--accent-primary)',
                borderColor: 'var(--bg-surface)',
                color: 'var(--accent-on-primary)',
              }}
            >
              <Heart className="h-3.5 w-3.5 fill-current" />
            </span>
          </div>

          <div>
            <h1 className="font-serif text-2xl font-bold leading-snug">
              מחכים לחצי השני שלך 💕
            </h1>
            <p
              className="mt-2 text-sm leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              {g(
                myRole,
                'שלחי לו את קוד ההזמנה או הקישור הישיר — ברגע שהוא יצטרף, המרחב הזוגי שלכם ייפתח אוטומטית.',
                'שלח לה את קוד ההזמנה או הקישור הישיר — ברגע שהיא תצטרף, המרחב הזוגי שלכם ייפתח אוטומטית.'
              )}
            </p>
          </div>

          {/* 6-char Invite Code Box */}
          {inviteCode && (
            <div
              className="space-y-3 rounded-[22px] border p-4"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <p className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                קוד ההזמנה הזוגי שלכם
              </p>
              <p
                dir="ltr"
                translate="no"
                className="font-rounded text-3xl font-bold tracking-[0.28em]"
                style={{ color: 'var(--accent-deep)' }}
              >
                {inviteCode}
              </p>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl border px-3 text-xs font-bold transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {copiedCode ? (
                    <Check className="h-3.5 w-3.5" style={{ color: 'var(--success)' }} />
                  ) : (
                    <Copy className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
                  )}
                  <span>{copiedCode ? 'הועתק!' : g(myRole, 'העתיקי קוד', 'העתק קוד')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl px-3 text-xs font-bold transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-on-primary)',
                  }}
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>{g(myRole, 'שתפי הזמנה', 'שתף הזמנה')}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border px-3 text-[11px] font-semibold transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                {copiedLink ? (
                  <Check className="h-3.5 w-3.5" style={{ color: 'var(--success)' }} />
                ) : (
                  <Link2 className="h-3.5 w-3.5" />
                )}
                <span>{copiedLink ? 'הקישור הועתק!' : 'העתקת קישור ישיר להצטרפות'}</span>
              </button>
            </div>
          )}

          {/* Live status pill */}
          <div className="flex flex-col items-center gap-3">
            <div
              className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent-deep)',
              }}
            >
              <span
                className="h-2 w-2 animate-pulse rounded-full"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              />
              <span>מאזין להצטרפות בזמן אמת...</span>
            </div>

            <button
              type="button"
              disabled={checking}
              onClick={() => void handleManualCheck()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-opacity disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
              <span>{g(myRole, 'בדקי עכשיו', 'בדוק עכשיו')}</span>
            </button>
          </div>
        </section>

        {isDemoMode && (
          <button
            type="button"
            onClick={() => router.replace('/')}
            className="w-full py-2 text-center text-xs underline"
            style={{ color: 'var(--text-secondary)' }}
          >
            חזרה למסך הבית של מצב ההדגמה
          </button>
        )}
      </div>

      {/* Sign Out Option */}
      {!isDemoMode && (
        <button
          type="button"
          onClick={() => void signOut()}
          className="surface-card mt-6 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[22px] text-xs font-bold text-rose-500 transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
        >
          <LogOut className="h-4 w-4" />
          <span>התנתקות מהחשבון</span>
        </button>
      )}
    </div>
  );
}
