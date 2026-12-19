'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, PenLine, X } from 'lucide-react';
import { EnvelopeCard } from '@/components/letters/EnvelopeCard';
import { LetterModal } from '@/components/letters/LetterModal';
import { useApp } from '@/components/providers/AppProvider';
import {
  g,
  getSafeNickname,
  getTodayIsoDate,
  isLetterLocked,
  partnerVerb,
  resolvePartnerRole,
} from '@/lib/hebrew';

const PROMPT_SUGGESTIONS = [
  'למקרה שהיה לך יום קשה',
  'למקרה שמתגעגעים אליי',
  'למקרה שאי אפשר להירדם בלילה',
  'לרגע של חגיגה והצלחה',
];

export default function LettersPage() {
  const {
    letters,
    myProfile,
    partnerProfile,
    createOpenWhenLetter,
    openLetter,
    deleteLetter,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'received' | 'sent'>('received');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCompose, setShowCompose] = useState(false);

  const selected = selectedId
    ? letters.find((l) => l.id === selectedId) ?? null
    : null;

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [hasUnlockDate, setHasUnlockDate] = useState(false);
  const [unlockDate, setUnlockDate] = useState('');
  const [saving, setSaving] = useState(false);

  const myRole = myProfile?.gender_role ?? 'her';
  const partnerRole = resolvePartnerRole(partnerProfile, myProfile);
  const nickname = getSafeNickname(
    myProfile?.partner_nickname,
    partnerProfile?.display_name
  );

  useEffect(() => {
    if (!showCompose) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setShowCompose(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCompose]);

  const receivedLetters = useMemo(() => {
    const list = letters.filter((l) => l.author_id !== myProfile?.id);
    // Ready-to-open unread first, then future time-locked, then already opened
    const rank = (l: (typeof list)[number]) =>
      l.is_opened ? 2 : isLetterLocked(l) ? 1 : 0;
    return [...list].sort((a, b) => rank(a) - rank(b));
  }, [letters, myProfile?.id]);

  const sentLetters = useMemo(
    () => letters.filter((l) => l.author_id === myProfile?.id),
    [letters, myProfile?.id]
  );

  const unopenedCount = receivedLetters.filter(
    (l) => !l.is_opened && !isLetterLocked(l)
  ).length;
  const displayedLetters =
    activeTab === 'received' ? receivedLetters : sentLetters;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSaving(true);
    try {
      await createOpenWhenLetter({
        title,
        body,
        unlockAt:
          hasUnlockDate && unlockDate
            ? new Date(`${unlockDate}T00:00:00`).toISOString()
            : null,
      });
      setTitle('');
      setBody('');
      setHasUnlockDate(false);
      setUnlockDate('');
      setShowCompose(false);
      setActiveTab('sent');
      showToast(`המכתב נחתם ונשלח ל${nickname} 💌`);
    } catch {
      showToast('לא הצלחנו לשמור את המכתב');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 px-4 pt-4 pb-8">
      {/* Header + Prominent Compose CTA */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold">מכתבים לרגע הנכון</h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            מעטפות חתומות שמחכות לרגע המדויק
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCompose(true)}
          className="flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold shadow-sm transition-transform active:scale-95"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-on-primary)',
          }}
        >
          <PenLine className="h-3.5 w-3.5" />
          <span>{g(myRole, 'כתבי מכתב חדש', 'כתוב מכתב חדש')}</span>
        </button>
      </div>

      {/* Clear 2-Tab Switcher: Received vs. Sent */}
      <div
        className="grid grid-cols-2 gap-1 rounded-2xl p-1"
        style={{ backgroundColor: 'var(--bg-surface-subtle)' }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('received')}
          className="flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-colors"
          style={{
            backgroundColor:
              activeTab === 'received' ? 'var(--bg-surface)' : 'transparent',
            color:
              activeTab === 'received'
                ? 'var(--text-primary)'
                : 'var(--text-secondary)',
          }}
        >
          <span>מכתבים בשבילי</span>
          {unopenedCount > 0 && (
            <span
              className="rounded-full px-1.5 py-0.5 font-rounded tabular-nums text-[10px] font-bold leading-none"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-on-primary)',
              }}
            >
              {unopenedCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sent')}
          className="flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-colors"
          style={{
            backgroundColor:
              activeTab === 'sent' ? 'var(--bg-surface)' : 'transparent',
            color:
              activeTab === 'sent'
                ? 'var(--text-primary)'
                : 'var(--text-secondary)',
          }}
        >
          <span>מכתבים שכתבתי</span>
          <span
            className="font-rounded tabular-nums text-[11px]"
            style={{ color: 'var(--text-muted)' }}
          >
            ({sentLetters.length})
          </span>
        </button>
      </div>

      {/* Envelopes List */}
      {displayedLetters.length === 0 ? (
        <div className="surface-card space-y-3 rounded-[24px] p-8 text-center">
          <p className="font-serif text-lg font-bold">
            {activeTab === 'received'
              ? g(
                  myRole,
                  `עדיין לא נשלחו אלייך מכתבים מ${nickname}`,
                  `עדיין לא נשלחו אליך מכתבים מ${nickname}`
                )
              : 'עדיין לא כתבת מכתבים'}
          </p>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            {activeTab === 'received'
              ? g(
                  myRole,
                  'כשיישלח אלייך מכתב עם חותם שעווה, הוא יופיע כאן מיד.',
                  'כשיישלח אליך מכתב עם חותם שעווה, הוא יופיע כאן מיד.'
                )
              : g(
                  myRole,
                  `כתבי מכתב מיוחד ל${nickname} לרגע שירגש אותו בעתיד`,
                  `כתוב מכתב מיוחד ל${nickname} לרגע שירגש אותה בעתיד`
                )}
          </p>
          {activeTab === 'sent' && (
            <button
              type="button"
              onClick={() => setShowCompose(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-on-primary)',
              }}
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>{g(myRole, 'כתבי מכתב ראשון', 'כתוב מכתב ראשון')}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {displayedLetters.map((letter) => (
            <EnvelopeCard
              key={letter.id}
              letter={letter}
              isMine={letter.author_id === myProfile?.id}
              partnerName={nickname}
              partnerRole={partnerRole}
              onSelect={(item) => setSelectedId(item.id)}
            />
          ))}
        </div>
      )}

      {/* Open Letter Modal */}
      <LetterModal
        letter={selected}
        isMine={selected?.author_id === myProfile?.id}
        myRole={myRole}
        authorName={
          selected?.author_id === myProfile?.id
            ? myProfile?.display_name || 'אני'
            : nickname
        }
        onClose={() => setSelectedId(null)}
        onConfirmOpen={openLetter}
        onDelete={async (id) => {
          try {
            await deleteLetter(id);
            showToast('המכתב נמחק');
          } catch (err) {
            showToast('לא הצלחנו למחוק את המכתב');
            throw err;
          }
        }}
      />

      {/* Compose Modal */}
      {showCompose && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="כתיבת מכתב חדש"
          onClick={() => setShowCompose(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreate}
            className="surface-card max-h-[88dvh] w-full max-w-[410px] space-y-4 overflow-y-auto overscroll-contain rounded-[28px] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold">
                מכתב חדש ל{nickname} ✉️
              </h2>
              <button
                type="button"
                aria-label="סגור"
                onClick={() => setShowCompose(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                style={{ backgroundColor: 'var(--bg-surface-subtle)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label htmlFor="letter-title" className="mb-1 block text-xs font-semibold">
                כותרת המעטפה (&quot;{partnerVerb(partnerRole, 'פתחי', 'פתח')} כש…&quot;)
              </label>
              <input
                id="letter-title"
                name="letter_title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="למקרה שהיה לך יום קשה…"
                className="w-full rounded-2xl border px-3.5 py-2.5 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  borderColor: 'var(--border-subtle)',
                }}
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PROMPT_SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setTitle(s)}
                    className="rounded-full border px-2.5 py-1 text-[11px]"
                    style={{
                      backgroundColor: 'var(--bg-surface-subtle)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="letter-body" className="mb-1 block text-xs font-semibold">
                תוכן המכתב
              </label>
              <textarea
                id="letter-body"
                name="letter_body"
                required
                rows={5}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={g(myRole, 'כתבי מהלב…', 'כתוב מהלב…')}
                className="w-full resize-none rounded-2xl border px-3.5 py-3 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  borderColor: 'var(--border-subtle)',
                }}
              />
            </div>

            {/* Optional Unlock Date */}
            <div
              className="rounded-2xl border p-3"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold">
                <span className="flex items-center gap-1.5">
                  <CalendarClock className="h-4 w-4" />
                  <span>נעילה עד תאריך מסוים (אופציונלי)</span>
                </span>
                <input
                  type="checkbox"
                  checked={hasUnlockDate}
                  onChange={(e) => setHasUnlockDate(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent-primary)]"
                />
              </label>

              {hasUnlockDate && (
                <input
                  type="date"
                  name="unlock_date"
                  min={getTodayIsoDate()}
                  required
                  value={unlockDate}
                  onChange={(e) => setUnlockDate(e.target.value)}
                  className="mt-2.5 w-full rounded-xl border px-3 py-2 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[46px] w-full rounded-2xl text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-on-primary)',
              }}
            >
              {saving
                ? 'חותם מעטפה…'
                : g(myRole, 'חתמי ושלחי עם חותם שעווה 💌', 'חתום ושלח עם חותם שעווה 💌')}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
