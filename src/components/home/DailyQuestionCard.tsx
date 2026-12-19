'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Lock, Send, Sparkles, Unlock } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import {
  CATEGORY_META,
  getDailyQuestionForDate,
  getQuestionTextForRole,
} from '@/lib/content/hebrewDecks';
import type { DeckCategory } from '@/lib/data/types';
import {
  g,
  getSafeNickname,
  getTodayIsoDate,
  partnerVerb,
  resolvePartnerRole,
} from '@/lib/hebrew';

export function DailyQuestionCard() {
  const {
    myProfile,
    partnerProfile,
    dailyStatusByQuestion,
    dailyAnswers,
    submitDailyAnswer,
    showToast,
  } = useApp();

  const [categoryFilter, setCategoryFilter] = useState<DeckCategory | 'all'>('all');
  const [draftsBySortOrder, setDraftsBySortOrder] = useState<Record<number, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const today = getTodayIsoDate();
  const question = getDailyQuestionForDate(today, categoryFilter);
  const myRole = myProfile?.gender_role ?? 'her';
  const partnerRole = resolvePartnerRole(partnerProfile, myProfile);
  const questionText = getQuestionTextForRole(question, myRole);
  const nickname = getSafeNickname(
    myProfile?.partner_nickname,
    partnerProfile?.display_name
  );

  const draft = draftsBySortOrder[question.sort_order] ?? '';

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(Math.max(el.scrollHeight, 76), 180);
    el.style.height = `${nextHeight}px`;
    el.style.overflowY = el.scrollHeight > 180 ? 'auto' : 'hidden';
  }, [draft, question.sort_order]);

  const questionStatus = dailyStatusByQuestion[question.sort_order] ?? {
    my_answered: false,
    partner_answered: false,
  };
  const questionAnswers = dailyAnswers.filter(
    (a) =>
      a.question_sort_order === question.sort_order ||
      a.question_id === question.id
  );
  const myAnswer = questionAnswers.find((a) => a.user_id === myProfile?.id);
  const partnerAnswer = questionAnswers.find((a) => a.user_id !== myProfile?.id);
  const bothAnswered =
    questionStatus.my_answered && questionStatus.partner_answered;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || !draft.trim()) return;
    setSubmitting(true);
    try {
      await submitDailyAnswer(
        question.id,
        questionText,
        question.category,
        question.sort_order,
        draft
      );
      setDraftsBySortOrder((prev) => ({
        ...prev,
        [question.sort_order]: '',
      }));
      showToast(
        questionStatus.partner_answered
          ? 'שניכם עניתם — התשובות נחשפו! 💕'
          : 'התשובה שלך נשמרה בפרטיות 🔒'
      );
    } catch (err: unknown) {
      console.error('[MiAmor] DailyQuestion submit error:', err);
      const pgErr = err as { code?: string; message?: string };
      const code = pgErr?.code ?? '';
      const msg = pgErr?.message ?? '';
      if (
        code === '42P10' ||
        code === '23505' ||
        msg.toLowerCase().includes('on conflict') ||
        msg.toLowerCase().includes('unique constraint')
      ) {
        showToast('נדרש לעדכן את סכמת השאלות ב-Supabase (קוד SQL מצורף)');
      } else {
        showToast('שגיאה בשמירת התשובה');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="burgundy-surface relative overflow-hidden rounded-[26px] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold"
          style={{
            backgroundColor: 'var(--burgundy-glass)',
            borderColor: 'var(--burgundy-glass-border)',
            color: 'var(--burgundy-highlight)',
          }}
        >
          <Sparkles className="h-3 w-3" />
          השאלה היומית
        </span>

        {/* Category Vibe Selector with Per-Category Completion Dots */}
        <div className="flex items-center gap-1">
          {(['all', 'romantic', 'deep', 'playful'] as const).map((cat) => {
            const active = categoryFilter === cat;
            const label = cat === 'all' ? 'מעורב' : CATEGORY_META[cat].label;
            const tabQuestion = getDailyQuestionForDate(today, cat);
            const tabStatus = dailyStatusByQuestion[tabQuestion.sort_order];
            const isUnlocked = Boolean(
              tabStatus?.my_answered && tabStatus?.partner_answered
            );
            const isWaiting =
              !isUnlocked &&
              Boolean(tabStatus?.my_answered || tabStatus?.partner_answered);

            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium transition-colors"
                style={{
                  backgroundColor: active
                    ? 'rgba(255,255,255,0.22)'
                    : 'rgba(255,255,255,0.06)',
                  color: active ? 'var(--burgundy-text)' : 'var(--burgundy-muted)',
                }}
              >
                <span>{label}</span>
                {isUnlocked ? (
                  <Check
                    aria-label="נחשף"
                    className="h-2.5 w-2.5 shrink-0"
                    style={{ color: 'var(--burgundy-highlight)' }}
                    strokeWidth={3}
                  />
                ) : isWaiting ? (
                  <span
                    aria-label="ממתין לתשובה"
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: tabStatus?.partner_answered
                        ? 'var(--burgundy-highlight)'
                        : 'var(--burgundy-muted)',
                    }}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <h2
        className="mt-4 font-serif text-[21px] font-bold leading-relaxed"
        style={{ color: 'var(--burgundy-text)' }}
      >
        {questionText}
      </h2>

      {/* Partner Status Banner */}
      {!bothAnswered && (
        <div
          className="mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            color: 'var(--burgundy-highlight)',
          }}
        >
          <Lock className="h-3.5 w-3.5" />
          {questionStatus.partner_answered ? (
            <span>
              {nickname}{' '}
              {partnerVerb(partnerRole, 'כבר ענתה', 'כבר ענה')} —{' '}
              {g(myRole, 'עני כדי לחשוף', 'ענה כדי לחשוף')}
            </span>
          ) : (
            <span>
              {questionStatus.my_answered
                ? `מחכים ש${nickname} ${partnerVerb(partnerRole, 'תענה', 'יענה')}...`
                : 'התשובות נשארות נעולות עד ששניכם עונים'}
            </span>
          )}
        </div>
      )}

      {/* State 1: Current User hasn't answered this question */}
      {!questionStatus.my_answered && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {questionStatus.partner_answered && (
            <div
              aria-hidden="true"
              className="select-none rounded-2xl border p-3"
              style={{
                backgroundColor: 'var(--burgundy-glass)',
                borderColor: 'var(--burgundy-glass-border)',
              }}
            >
              <p
                className="mb-1 text-[11px] font-medium"
                style={{ color: 'var(--burgundy-muted)' }}
              >
                התשובה של {nickname} (נעולה):
              </p>
              <p className="blur-[6px] text-sm text-white/80">
                זה הטקסט הסודי שנחשף רק ברגע ששנינו משיבים יחד לשאלה של היום.
              </p>
            </div>
          )}

          <textarea
            ref={textareaRef}
            aria-label="תשובה לשאלה היומית"
            name="daily_answer"
            value={draft}
            onChange={(e) =>
              setDraftsBySortOrder((prev) => ({
                ...prev,
                [question.sort_order]: e.target.value,
              }))
            }
            rows={2}
            placeholder={g(
              myRole,
              'כתבי את התשובה שלך מהלב…',
              'כתוב את התשובה שלך מהלב…'
            )}
            className="min-h-[76px] w-full resize-none overflow-hidden rounded-2xl border px-3.5 py-3 text-base sm:text-sm text-[var(--burgundy-text)] placeholder:text-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            style={{
              backgroundColor: 'var(--burgundy-glass)',
              borderColor: 'var(--burgundy-glass-border)',
            }}
          />

          <button
            type="submit"
            disabled={submitting || !draft.trim()}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition-transform active:scale-[0.98] disabled:opacity-50"
            style={{
              backgroundColor: 'var(--burgundy-text)',
              color: 'var(--accent-deep)',
            }}
          >
            <Send className="h-4 w-4" />
            <span>{g(myRole, 'שלחי תשובה', 'שלח תשובה')}</span>
          </button>
        </form>
      )}

      {/* State 2: Waiting on Partner for this question */}
      {questionStatus.my_answered && !bothAnswered && (
        <div className="mt-4 space-y-2.5">
          <div
            className="rounded-2xl border p-3.5"
            style={{
              backgroundColor: 'var(--burgundy-glass)',
              borderColor: 'var(--burgundy-glass-border)',
            }}
          >
            <p
              className="text-[11px] font-semibold"
              style={{ color: 'var(--burgundy-highlight)' }}
            >
              התשובה שלך:
            </p>
            <p
              className="mt-1 text-sm leading-relaxed"
              style={{ color: 'var(--burgundy-text)' }}
            >
              {myAnswer?.answer_text}
            </p>
          </div>

          <div
            className="rounded-2xl border border-dashed p-3.5 text-center"
            style={{ borderColor: 'var(--burgundy-glass-border)' }}
          >
            <p className="text-xs" style={{ color: 'var(--burgundy-muted)' }}>
              התשובה של {nickname} תיפתח ברגע ש{partnerVerb(partnerRole, 'היא תענה', 'הוא יענה')} ✨
            </p>
          </div>
        </div>
      )}

      {/* State 3: Both Revealed for this question */}
      {bothAnswered && (
        <motion.div
          key={question.sort_order}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 space-y-2.5"
        >
          <div
            className="flex items-center gap-1.5 text-xs font-semibold"
            style={{ color: 'var(--burgundy-highlight)' }}
          >
            <Unlock className="h-3.5 w-3.5" />
            <span>שניכם עניתם — הנה מה שכתבתם:</span>
          </div>

          <div
            className="rounded-2xl border p-3.5"
            style={{
              backgroundColor: 'var(--burgundy-glass)',
              borderColor: 'var(--burgundy-glass-border)',
            }}
          >
            <p
              className="text-[11px] font-semibold"
              style={{ color: 'var(--burgundy-highlight)' }}
            >
              {myProfile?.display_name || 'אני'}:
            </p>
            <p
              className="mt-1 text-sm leading-relaxed"
              style={{ color: 'var(--burgundy-text)' }}
            >
              {myAnswer?.answer_text}
            </p>
          </div>

          <div
            className="rounded-2xl border p-3.5"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.13)',
              borderColor: 'var(--burgundy-glass-border)',
            }}
          >
            <p
              className="text-[11px] font-semibold"
              style={{ color: 'var(--burgundy-highlight)' }}
            >
              {nickname}:
            </p>
            <p
              className="mt-1 text-sm leading-relaxed"
              style={{ color: 'var(--burgundy-text)' }}
            >
              {partnerAnswer?.answer_text}
            </p>
          </div>
        </motion.div>
      )}
    </section>
  );
}
