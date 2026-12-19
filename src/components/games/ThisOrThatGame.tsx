'use client';

import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, HeartHandshake } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import {
  CATEGORY_META,
  THIS_OR_THAT_PROMPTS,
} from '@/lib/content/hebrewDecks';
import type { DeckCategory } from '@/lib/data/types';
import { getSafeNickname, partnerVerb, resolvePartnerRole } from '@/lib/hebrew';

export function ThisOrThatGame({
  categoryFilter,
}: {
  categoryFilter: DeckCategory | 'all';
}) {
  const { myProfile, partnerProfile, thisOrThatVotes, voteThisOrThat } = useApp();
  const [index, setIndex] = useState(0);

  const prompts = useMemo(() => {
    const list =
      categoryFilter === 'all'
        ? THIS_OR_THAT_PROMPTS
        : THIS_OR_THAT_PROMPTS.filter((p) => p.category === categoryFilter);
    return list.length > 0 ? list : THIS_OR_THAT_PROMPTS;
  }, [categoryFilter]);

  const safeIndex = index % prompts.length;
  const current = prompts[safeIndex];

  const myVote = thisOrThatVotes.find(
    (v) => v.prompt_key === current.key && v.user_id === myProfile?.id
  );
  const partnerVote = thisOrThatVotes.find(
    (v) => v.prompt_key === current.key && v.user_id !== myProfile?.id
  );

  const partnerRole = resolvePartnerRole(partnerProfile, myProfile);
  const nickname = getSafeNickname(
    myProfile?.partner_nickname,
    partnerProfile?.display_name
  );

  const bothVoted = Boolean(myVote && partnerVote);
  const isMatch = bothVoted && myVote?.choice === partnerVote?.choice;

  // Overall match tally
  const matchStats = useMemo(() => {
    let both = 0;
    let same = 0;
    for (const p of THIS_OR_THAT_PROMPTS) {
      const mv = thisOrThatVotes.find(
        (v) => v.prompt_key === p.key && v.user_id === myProfile?.id
      );
      const pv = thisOrThatVotes.find(
        (v) => v.prompt_key === p.key && v.user_id !== myProfile?.id
      );
      if (mv && pv) {
        both += 1;
        if (mv.choice === pv.choice) same += 1;
      }
    }
    return { both, same };
  }, [myProfile?.id, thisOrThatVotes]);

  return (
    <div className="space-y-4">
      <div className="burgundy-surface rounded-[26px] p-5">
        <div
          className="flex items-center justify-between text-xs"
          style={{ color: 'var(--burgundy-muted)' }}
        >
          <span>
            {CATEGORY_META[current.category].emoji}{' '}
            {CATEGORY_META[current.category].label}
          </span>
          <span className="font-rounded tabular-nums">
            {safeIndex + 1} / {prompts.length}
          </span>
        </div>

        <h3
          className="mt-3 text-center font-serif text-xl font-bold"
          style={{ color: 'var(--burgundy-text)' }}
        >
          זה או זה — מה אתם מעדיפים?
        </h3>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {(
            [
              {
                choice: 'a' as const,
                emoji: current.emojiA,
                label: current.optionA,
              },
              {
                choice: 'b' as const,
                emoji: current.emojiB,
                label: current.optionB,
              },
            ]
          ).map((opt) => {
            const myPicked = myVote?.choice === opt.choice;
            const partnerPicked =
              bothVoted && partnerVote?.choice === opt.choice;

            return (
              <button
                key={opt.choice}
                type="button"
                onClick={() => void voteThisOrThat(current.key, opt.choice)}
                className="relative flex min-h-[138px] flex-col items-center justify-center gap-2 rounded-2xl border p-3.5 text-center transition-colors transition-transform active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF4F2]"
                style={{
                  backgroundColor: myPicked
                    ? 'var(--burgundy-text)'
                    : 'var(--burgundy-glass)',
                  borderColor: myPicked
                    ? 'var(--burgundy-text)'
                    : 'var(--burgundy-glass-border)',
                  color: myPicked ? 'var(--accent-deep)' : 'var(--burgundy-text)',
                }}
              >
                <span className="text-3xl">{opt.emoji}</span>
                <span className="text-sm font-bold leading-snug">
                  {opt.label}
                </span>

                {partnerPicked && (
                  <span
                    className="mt-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    גם {nickname} {partnerVerb(partnerRole, 'בחרה', 'בחר')}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Result Banner */}
        <div className="mt-4 text-center text-xs">
          {bothVoted ? (
            <span
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 font-semibold"
              style={{ color: 'var(--burgundy-text)' }}
            >
              <HeartHandshake
                className="h-4 w-4"
                style={{ color: 'var(--burgundy-highlight)' }}
              />
              {isMatch
                ? 'התאמה מושלמת! בחרתם אותו הדבר 💕'
                : `כל אחד בחר אחרת — וזה מה שיפה בכם ✨`}
            </span>
          ) : myVote ? (
            <span style={{ color: 'var(--burgundy-muted)' }}>
              {partnerVote
                ? `${nickname} כבר ${partnerVerb(partnerRole, 'בחרה', 'בחר')} — טוען התאמה...`
                : `הבחירה שלך נשמרה! מחכים ל${nickname}`}
            </span>
          ) : (
            <span style={{ color: 'var(--burgundy-muted)' }}>
              הקישו על אחת האפשרויות כדי להשוות עם {nickname}
            </span>
          )}
        </div>

        {/* Prev / Next Navigation */}
        <div className="mt-5 flex items-center justify-between">
          <button
            type="button"
            onClick={() =>
              setIndex((i) => (i - 1 + prompts.length) % prompts.length)
            }
            className="flex h-10 items-center gap-1 rounded-full border px-3.5 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--burgundy-glass)',
              borderColor: 'var(--burgundy-glass-border)',
              color: 'var(--burgundy-text)',
            }}
          >
            <ChevronRight className="h-4 w-4" />
            <span>הקודם</span>
          </button>

          <button
            type="button"
            onClick={() => setIndex((i) => (i + 1) % prompts.length)}
            className="flex h-10 items-center gap-1 rounded-full px-4 text-xs font-bold"
            style={{
              backgroundColor: 'var(--burgundy-text)',
              color: 'var(--accent-deep)',
            }}
          >
            <span>הבא</span>
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="surface-card flex items-center justify-between rounded-[22px] px-4 py-3 text-xs">
        <span style={{ color: 'var(--text-secondary)' }}>
          התאמות זוגיות עד כה
        </span>
        <span
          className="font-rounded tabular-nums font-bold"
          style={{ color: 'var(--accent-primary)' }}
        >
          {matchStats.same} מתוך {matchStats.both} זוגות
        </span>
      </div>
    </div>
  );
}
