'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Plus, Trophy, X, XCircle } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import {
  g,
  getSafeNickname,
  partnerVerb,
  resolvePartnerRole,
} from '@/lib/hebrew';

export function CoupleQuizGame() {
  const {
    quizQuestions,
    myProfile,
    partnerProfile,
    createQuizQuestion,
    answerQuizQuestion,
    showToast,
  } = useApp();

  const [showCreate, setShowCreate] = useState(false);
  const [questionText, setQuestionText] = useState('');
  const [options, setOptions] = useState(['', '', '']);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!showCreate) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setShowCreate(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCreate]);

  const myRole = myProfile?.gender_role ?? 'her';
  const partnerRole = resolvePartnerRole(partnerProfile, myProfile);
  const nickname = getSafeNickname(
    myProfile?.partner_nickname,
    partnerProfile?.display_name
  );

  const forMe = quizQuestions.filter((q) => q.author_id !== myProfile?.id);
  const byMe = quizQuestions.filter((q) => q.author_id === myProfile?.id);
  const answeredCorrect = forMe.filter(
    (q) =>
      q.partner_answer_index !== null && q.partner_answer_index === q.correct_index
  ).length;
  const answeredTotal = forMe.filter((q) => q.partner_answer_index !== null).length;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = options.map((o) => o.trim()).filter(Boolean);
    if (!questionText.trim() || cleaned.length < 2) {
      showToast('נא למלא שאלה ולפחות 2 תשובות');
      return;
    }
    const safeCorrect = Math.min(correctIndex, cleaned.length - 1);
    setSaving(true);
    try {
      await createQuizQuestion({
        questionText,
        options: cleaned,
        correctIndex: safeCorrect,
      });
      setQuestionText('');
      setOptions(['', '', '']);
      setCorrectIndex(0);
      setShowCreate(false);
      showToast(`השאלה נשלחה לחידון של ${nickname} 🎯`);
    } catch {
      showToast('שגיאה ביצירת השאלה');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Score & Create Header */}
      <div className="burgundy-surface flex items-center justify-between rounded-[24px] p-4">
        <div className="flex items-center gap-3">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-2xl"
            style={{ backgroundColor: 'var(--burgundy-glass)' }}
          >
            <Trophy
              className="h-5 w-5"
              style={{ color: 'var(--burgundy-highlight)' }}
            />
          </div>
          <div>
            <p className="text-xs" style={{ color: 'var(--burgundy-muted)' }}>
              הניקוד שלך על {nickname}
            </p>
            <p
              className="font-rounded tabular-nums text-xl font-bold"
              style={{ color: 'var(--burgundy-text)' }}
            >
              {answeredCorrect} / {answeredTotal}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="flex h-10 items-center gap-1 rounded-full px-3.5 text-xs font-bold"
          style={{
            backgroundColor: 'var(--burgundy-text)',
            color: 'var(--accent-deep)',
          }}
        >
          <Plus className="h-4 w-4" />
          <span>{g(myRole, 'חברי שאלה', 'חבר שאלה')}</span>
        </button>
      </div>

      {/* Partner's Questions for Me */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
          שאלות ש{nickname} {partnerVerb(partnerRole, 'כתבה', 'כתב')} {g(myRole, 'עלייך', 'עליך')} ({forMe.length})
        </h3>
        {forMe.length === 0 ? (
          <div className="surface-card rounded-[22px] p-5 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
            עדיין אין שאלות מ{nickname}. לחצו על &quot;{g(myRole, 'חברי שאלה', 'חבר שאלה')}&quot; כדי להתחיל!
          </div>
        ) : (
          forMe.map((q) => {
            const answered = q.partner_answer_index !== null;
            return (
              <div key={q.id} className="surface-card space-y-3 rounded-[22px] p-4">
                <p className="font-serif text-lg font-bold leading-snug">
                  {q.question_text}
                </p>
                <div className="space-y-2">
                  {q.options.map((opt, idx) => {
                    const isPicked = q.partner_answer_index === idx;
                    const isCorrect = q.correct_index === idx;
                    let borderColor = 'var(--border-subtle)';
                    let bgColor = 'var(--bg-surface-subtle)';
                    if (answered) {
                      if (isCorrect) {
                        borderColor = 'var(--success)';
                        bgColor = 'rgba(46, 125, 91, 0.12)';
                      } else if (isPicked) {
                        borderColor = 'var(--danger)';
                        bgColor = 'rgba(198, 40, 40, 0.12)';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={answered}
                        onClick={() => void answerQuizQuestion(q.id, idx)}
                        className="flex min-h-[42px] w-full items-center justify-between rounded-xl border px-3.5 py-2 text-start text-xs font-medium transition-transform active:scale-[0.99]"
                        style={{ backgroundColor: bgColor, borderColor }}
                      >
                        <span>{opt}</span>
                        {answered && isCorrect && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        )}
                        {answered && isPicked && !isCorrect && (
                          <XCircle className="h-4 w-4 text-rose-500" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Questions I wrote */}
      {byMe.length > 0 && (
        <div className="space-y-2.5 pt-1">
          <h3 className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
            שאלות שיצרת עבור {nickname} ({byMe.length})
          </h3>
          {byMe.map((q) => (
            <div key={q.id} className="surface-card rounded-[20px] p-3.5">
              <p className="text-sm font-bold">{q.question_text}</p>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                {q.partner_answer_index === null
                  ? `ממתין לתשובה של ${nickname}...`
                  : q.partner_answer_index === q.correct_index
                  ? `${partnerVerb(partnerRole, 'צדקה! בחרה', 'צדק! בחר')}: "${q.options[q.partner_answer_index]}" 🎉`
                  : `${partnerVerb(partnerRole, 'בחרה', 'בחר')} "${q.options[q.partner_answer_index]}" (התשובה הנכונה: "${q.options[q.correct_index]}")`}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Create Quiz Modal */}
      {showCreate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="יצירת שאלה לחידון הזוגי"
          onClick={() => setShowCreate(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreate}
            className="surface-card max-h-[86dvh] w-full max-w-[410px] space-y-3.5 overflow-y-auto overscroll-contain rounded-[28px] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold">
                שאלה חדשה {g(myRole, 'עלייך', 'עליך')} 🎯
              </h3>
              <button
                type="button"
                aria-label="סגור"
                onClick={() => setShowCreate(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                style={{ backgroundColor: 'var(--bg-surface-subtle)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <input
              type="text"
              name="quiz_question"
              required
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="לדוגמה: מה המאכל שהכי משמח אותי?"
              className="w-full rounded-2xl border px-3.5 py-2.5 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            />

            <div className="space-y-2">
              <p className="text-xs font-semibold">
                אפשרויות ({g(myRole, 'סמני', 'סמן')} את הנכונה):
              </p>
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correct-option"
                    aria-label={`סמן אפשרות ${idx + 1} כנכונה`}
                    checked={correctIndex === idx}
                    onChange={() => setCorrectIndex(idx)}
                    className="h-4 w-4 accent-[var(--accent-primary)]"
                  />
                  <input
                    type="text"
                    name={`quiz_option_${idx + 1}`}
                    required={idx < 2}
                    value={opt}
                    onChange={(e) =>
                      setOptions((prev) =>
                        prev.map((v, i) => (i === idx ? e.target.value : v))
                      )
                    }
                    placeholder={`אפשרות ${idx + 1}`}
                    className="flex-1 rounded-xl border px-3 py-2 text-base sm:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                    style={{
                      backgroundColor: 'var(--bg-surface-subtle)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  />
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] w-full rounded-2xl text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-on-primary)',
              }}
            >
              {saving ? 'שומר…' : 'שליחה לחידון הזוגי'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
