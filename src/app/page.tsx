'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronLeft, Heart } from 'lucide-react';
import { CoupleHeroTimer } from '@/components/home/CoupleHeroTimer';
import { DailyQuestionCard } from '@/components/home/DailyQuestionCard';
import { DistanceCard } from '@/components/home/DistanceCard';
import { LatestNoteCard } from '@/components/home/LatestNoteCard';
import { PartnerInviteBanner } from '@/components/home/PartnerInviteBanner';
import { useApp } from '@/components/providers/AppProvider';
import { g, getSafeNickname } from '@/lib/hebrew';

export default function HomePage() {
  const {
    ready,
    myProfile,
    partnerProfile,
    couple,
    totalHeartsToday,
  } = useApp();

  if (!ready) {
    return (
      <div className="space-y-4 p-4">
        <div className="surface-card h-56 animate-pulse rounded-[26px]" />
        <div className="surface-card h-32 animate-pulse rounded-[24px]" />
        <div className="surface-card h-52 animate-pulse rounded-[26px]" />
      </div>
    );
  }

  const myRole = myProfile?.gender_role ?? 'her';
  const nickname = getSafeNickname(
    myProfile?.partner_nickname,
    partnerProfile?.display_name
  );

  return (
    <div className="space-y-4 px-4 pt-4 pb-6">
      <CoupleHeroTimer
        myProfile={myProfile}
        partnerProfile={partnerProfile}
        couple={couple}
      />

      <PartnerInviteBanner />

      <DistanceCard />

      <LatestNoteCard />

      {/* Live Hearts Shortcut */}
      <Link
        href="/hearts"
        className="surface-card flex items-center justify-between rounded-[22px] px-4 py-3.5 transition-transform active:scale-[0.98]"
      >
        <div className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-primary)',
            }}
          >
            <Heart className="h-5 w-5 fill-current" />
          </span>
          <div>
            <p
              className="text-sm font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              {g(myRole, `שלחי לב ל${nickname}`, `שלח לב ל${nickname}`)}
            </p>
            <p
              className="font-rounded tabular-nums text-xs font-medium"
              style={{ color: 'var(--accent-primary)' }}
            >
              ❤️ {totalHeartsToday} לבבות נשלחו היום
            </p>
          </div>
        </div>
        <ChevronLeft
          className="h-4.5 w-4.5 shrink-0"
          style={{ color: 'var(--text-muted)' }}
        />
      </Link>

      <DailyQuestionCard />
    </div>
  );
}
