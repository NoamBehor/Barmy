'use client';

import React from 'react';
import { Copy, Share2, UserPlus } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { g } from '@/lib/hebrew';

export function PartnerInviteBanner() {
  const { couple, partnerProfile, myProfile, showToast } = useApp();

  if (!couple?.invite_code || partnerProfile) {
    return null;
  }

  const myRole = myProfile?.gender_role ?? 'her';
  const inviteCode = couple.invite_code;

  async function handleCopy() {
    try {
      await navigator.clipboard?.writeText(inviteCode);
      showToast('קוד ההזמנה הועתק 📋');
    } catch {
      showToast('לא ניתן היה להעתיק את הקוד');
    }
  }

  async function handleShare() {
    const shareText = g(
      myRole,
      `בוא נתחבר במיאמור ❤️ קוד ההזמנה שלנו: ${inviteCode}`,
      `בואי נתחבר במיאמור ❤️ קוד ההזמנה שלנו: ${inviteCode}`
    );
    const inviteUrl = `${window.location.origin}/onboarding?invite=${inviteCode}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'מיאמור ❤️',
          text: shareText,
          url: inviteUrl,
        });
        return;
      } catch {
        // User cancelled or share unsupported — fall back to copy
      }
    }
    await handleCopy();
  }

  return (
    <section className="burgundy-surface space-y-3 rounded-[24px] p-4">
      <div className="flex items-start gap-2.5">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
          style={{
            backgroundColor: 'var(--burgundy-glass)',
            color: 'var(--burgundy-highlight)',
          }}
        >
          <UserPlus className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-sm font-bold" style={{ color: 'var(--burgundy-text)' }}>
            מחכים לחצי השני שלך 💕
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--burgundy-muted)' }}>
            {g(
              myRole,
              'שלחי לו את קוד ההזמנה כדי שיתחבר לחדר הפרטי של שניכם:',
              'שלח לה את קוד ההזמנה כדי שתתחבר לחדר הפרטי של שניכם:'
            )}
          </p>
        </div>
      </div>

      <div
        className="flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5"
        style={{
          backgroundColor: 'var(--burgundy-glass)',
          borderColor: 'var(--burgundy-glass-border)',
        }}
      >
        <span
          dir="ltr"
          translate="no"
          className="font-rounded text-lg font-bold tracking-[0.22em]"
          style={{ color: 'var(--burgundy-text)' }}
        >
          {inviteCode}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label="העתק קוד הזמנה"
            className="flex h-9 items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            style={{
              backgroundColor: 'rgba(255,255,255,0.10)',
              borderColor: 'var(--burgundy-glass-border)',
              color: 'var(--burgundy-text)',
            }}
          >
            <Copy className="h-3.5 w-3.5" />
            <span>העתקה</span>
          </button>
          <button
            type="button"
            onClick={() => void handleShare()}
            aria-label="שתף קוד הזמנה"
            className="flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-bold transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            style={{
              backgroundColor: 'var(--burgundy-text)',
              color: 'var(--accent-deep)',
            }}
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>שיתוף</span>
          </button>
        </div>
      </div>
    </section>
  );
}
