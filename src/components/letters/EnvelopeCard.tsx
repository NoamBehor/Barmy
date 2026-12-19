'use client';

import React from 'react';
import { CalendarClock, CheckCircle2, Heart, Lock } from 'lucide-react';
import type { GenderRole, OpenWhenLetter } from '@/lib/data/types';
import { formatHebrewDate, isLetterLocked, partnerVerb } from '@/lib/hebrew';

export function EnvelopeCard({
  letter,
  isMine,
  partnerName = 'החצי השני',
  partnerRole = 'him',
  onSelect,
}: {
  letter: OpenWhenLetter;
  isMine: boolean;
  partnerName?: string;
  partnerRole?: GenderRole;
  onSelect: (letter: OpenWhenLetter) => void;
}) {
  const isFutureUnlock = isLetterLocked(letter);
  const isTimeLocked = isFutureUnlock && !letter.is_opened && !isMine;
  const isReadyUnread = !isMine && !letter.is_opened && !isTimeLocked;

  return (
    <button
      type="button"
      onClick={() => onSelect(letter)}
      className="envelope-paper group relative flex w-full flex-col justify-between overflow-hidden rounded-[22px] border p-4 pt-9 text-start shadow-md transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
      style={{
        borderColor: isReadyUnread ? 'var(--accent-primary)' : 'var(--envelope-border)',
        boxShadow: isReadyUnread
          ? '0 0 0 1px var(--accent-soft), var(--shadow-floating)'
          : 'var(--shadow-card)',
      }}
    >
      {/* Envelope Flap SVG */}
      <svg
        viewBox="0 0 320 74"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-14 w-full"
      >
        <path
          d="M0,0 L160,64 L320,0 Z"
          fill="var(--envelope-flap)"
          stroke="var(--envelope-border)"
          strokeWidth="1.5"
        />
      </svg>

      {/* Wax Seal */}
      <div
        className="relative z-10 mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full shadow-md transition-transform group-hover:scale-105"
        style={{
          backgroundColor: letter.is_opened
            ? 'var(--text-muted)'
            : 'var(--wax-seal)',
          color: 'var(--accent-on-primary)',
        }}
      >
        {isTimeLocked ? (
          <Lock className="h-4.5 w-4.5" />
        ) : letter.is_opened ? (
          <CheckCircle2 className="h-5 w-5" />
        ) : (
          <Heart className="h-5 w-5 fill-current" />
        )}
      </div>

      <div className="mt-1 text-center">
        <p
          className="font-serif text-lg font-bold leading-snug"
          style={{ color: 'var(--envelope-ink)' }}
        >
          {letter.title}
        </p>

        <div
          className="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-medium"
          style={{ color: 'var(--text-secondary)' }}
        >
          {isMine ? (
            letter.is_opened ? (
              <span
                className="rounded-full px-2.5 py-0.5"
                style={{
                  backgroundColor: 'var(--envelope-badge-bg)',
                  color: 'var(--envelope-ink)',
                }}
              >
                {partnerName} {partnerVerb(partnerRole, 'פתחה', 'פתח')}
                {letter.opened_at ? ` • ${formatHebrewDate(letter.opened_at)}` : ''}
              </span>
            ) : isFutureUnlock && letter.unlock_at ? (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5"
                style={{
                  backgroundColor: 'var(--envelope-badge-bg)',
                  color: 'var(--accent-deep)',
                }}
              >
                <CalendarClock className="h-3 w-3" />
                ממתין ל-{formatHebrewDate(letter.unlock_at)}
              </span>
            ) : (
              <span
                className="rounded-full px-2.5 py-0.5"
                style={{ backgroundColor: 'var(--envelope-badge-bg)' }}
              >
                עדיין לא נפתח על ידי {partnerName}
              </span>
            )
          ) : isTimeLocked && letter.unlock_at ? (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5"
              style={{
                backgroundColor: 'var(--envelope-badge-bg)',
                color: 'var(--accent-deep)',
              }}
            >
              <CalendarClock className="h-3 w-3" />
              ייפתח ב-{formatHebrewDate(letter.unlock_at)}
            </span>
          ) : letter.is_opened ? (
            <span
              className="rounded-full px-2.5 py-0.5"
              style={{ backgroundColor: 'var(--envelope-badge-bg)' }}
            >
              נפתח{letter.opened_at ? ` • ${formatHebrewDate(letter.opened_at)}` : ''}
            </span>
          ) : (
            <span
              className="rounded-full px-2.5 py-0.5 font-bold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              חדש • לחצו לפתיחה 💌
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
