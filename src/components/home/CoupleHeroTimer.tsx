'use client';

import React, { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { StorageImage } from '@/components/ui/StorageImage';
import type { Couple, Profile } from '@/lib/data/types';

interface ElapsedTime {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeElapsed(startDateStr: string): ElapsedTime {
  const start = new Date(`${startDateStr}T00:00:00`).getTime();
  const diff = Math.max(0, Date.now() - start);
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

function AvatarCircle({
  profile,
  fallbackInitial,
  className = '',
}: {
  profile: Profile | null;
  fallbackInitial: string;
  className?: string;
}) {
  const initialFallback = (
    <div
      className="flex h-full w-full items-center justify-center font-serif text-2xl font-bold"
      style={{ color: 'var(--accent-primary)' }}
    >
      {(profile?.display_name || fallbackInitial).slice(0, 1)}
    </div>
  );

  return (
    <div
      className={`relative h-[74px] w-[74px] overflow-hidden rounded-full border-[3px] shadow-md ${className}`}
      style={{
        borderColor: 'var(--bg-surface)',
        backgroundColor: 'var(--bg-surface-subtle)',
      }}
    >
      {profile?.avatar_url ? (
        <StorageImage
          src={profile.avatar_url}
          alt={profile.display_name || fallbackInitial}
          bucket="avatars"
          storagePath={profile.avatar_path}
          className="h-full w-full object-cover"
          fallback={initialFallback}
        />
      ) : (
        initialFallback
      )}
    </div>
  );
}

export function CoupleHeroTimer({
  myProfile,
  partnerProfile,
  couple,
}: {
  myProfile: Profile | null;
  partnerProfile: Profile | null;
  couple: Couple | null;
}) {
  const [elapsed, setElapsed] = useState<ElapsedTime | null>(null);
  const startDate = couple?.relationship_start_date ?? '2025-11-01';

  useEffect(() => {
    setElapsed(computeElapsed(startDate));
    const timer = setInterval(() => {
      setElapsed(computeElapsed(startDate));
    }, 1000);
    return () => clearInterval(timer);
  }, [startDate]);

  const myName = myProfile?.display_name || 'אני';
  const partnerName =
    myProfile?.partner_nickname || partnerProfile?.display_name || 'החצי השני';

  const units = [
    { label: 'ימים', value: elapsed ? String(elapsed.days) : '--' },
    {
      label: 'שעות',
      value: elapsed ? String(elapsed.hours).padStart(2, '0') : '--',
    },
    {
      label: 'דקות',
      value: elapsed ? String(elapsed.minutes).padStart(2, '0') : '--',
    },
    {
      label: 'שניות',
      value: elapsed ? String(elapsed.seconds).padStart(2, '0') : '--',
    },
  ];

  return (
    <section className="surface-card rounded-[26px] px-5 pt-6 pb-5 text-center">
      {/* Overlapping Couple Avatars */}
      <div className="relative mx-auto mb-3 flex items-center justify-center">
        <AvatarCircle profile={myProfile} fallbackInitial="א" />
        <div
          className="relative z-10 -mx-2.5 flex h-8 w-8 items-center justify-center rounded-full border-2 shadow-sm"
          style={{
            backgroundColor: 'var(--accent-primary)',
            borderColor: 'var(--bg-surface)',
            color: 'var(--accent-on-primary)',
          }}
        >
          <Heart className="h-3.5 w-3.5 fill-current" />
        </div>
        <AvatarCircle profile={partnerProfile} fallbackInitial="ב" />
      </div>

      <h1
        className="font-serif text-[26px] font-bold leading-snug"
        style={{ color: 'var(--text-primary)' }}
      >
        {myName} &amp; {partnerName}
      </h1>
      <p
        className="mt-0.5 text-xs font-medium"
        style={{ color: 'var(--text-secondary)' }}
      >
        ביחד כבר
      </p>

      {/* Live Relationship Timer */}
      <div
        dir="ltr"
        className="mt-4 grid grid-cols-4 gap-2"
      >
        {units.map((unit) => (
          <div
            key={unit.label}
            className="rounded-2xl border px-2 py-2.5"
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div
              className="font-rounded tabular-nums text-xl font-bold leading-none"
              style={{ color: 'var(--accent-primary)' }}
            >
              {unit.value}
            </div>
            <div
              className="mt-1 text-[11px] font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              {unit.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
