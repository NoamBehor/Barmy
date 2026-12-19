'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, RefreshCw, Wine } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import {
  CATEGORY_META,
  DARE_CARDS,
  getCardPromptForRole,
  TRUTH_CARDS,
  type GenderedTruthOrDareCard,
} from '@/lib/content/hebrewDecks';
import type { DeckCategory } from '@/lib/data/types';
import { g } from '@/lib/hebrew';

export function TruthOrDareGame({
  categoryFilter,
}: {
  categoryFilter: DeckCategory | 'all';
}) {
  const { myProfile, recordTruthOrDare, truthOrDareHistory, showToast } = useApp();
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [activeCard, setActiveCard] = useState<GenderedTruthOrDareCard | null>(null);
  const [turnLabel, setTurnLabel] = useState<string | null>(null);
  const myRole = myProfile?.gender_role ?? 'her';

  function drawCard(mode: 'truth' | 'dare') {
    const deck = mode === 'truth' ? TRUTH_CARDS : DARE_CARDS;
    const pool =
      categoryFilter === 'all'
        ? deck
        : deck.filter((c) => c.category === categoryFilter);
    const chosen = pool[Math.floor(Math.random() * pool.length)] ?? deck[0];
    setActiveCard(chosen);
  }

  function handleSpinBottle() {
    if (spinning) return;
    setSpinning(true);
    const extraSpins = 720 + Math.floor(Math.random() * 720);
    const nextRot = rotation + extraSpins;
    setRotation(nextRot);

    setTimeout(() => {
      setSpinning(false);
      const normalized = ((nextRot % 360) + 360) % 360;
      const mode: 'truth' | 'dare' = normalized < 180 ? 'truth' : 'dare';
      setTurnLabel(mode === 'truth' ? 'יצא אמת! 💬' : 'יצא חובה! 🔥');
      drawCard(mode);
    }, 1500);
  }

  async function handleMarkDone() {
    if (!activeCard) return;
    await recordTruthOrDare(
      activeCard.mode,
      getCardPromptForRole(activeCard, myRole),
      true
    );
    showToast('כל הכבוד! נשמר בהיסטוריה של המשחק ✨');
    setActiveCard(null);
    setTurnLabel(null);
  }

  return (
    <div className="space-y-4">
      {/* Spinning Bottle Stage */}
      <div className="burgundy-surface rounded-[26px] p-5 text-center">
        <div
          className="flex items-center justify-between text-xs font-semibold"
          style={{ color: 'var(--burgundy-highlight)' }}
        >
          <span>אמת 💬</span>
          <span>סובבו את הבקבוק</span>
          <span>חובה 🔥</span>
        </div>

        <div className="my-5 flex items-center justify-center">
          <button
            type="button"
            onClick={handleSpinBottle}
            aria-label="סובב בקבוק"
            className="relative flex h-36 w-36 items-center justify-center rounded-full border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85"
            style={{
              backgroundColor: 'var(--burgundy-glass)',
              borderColor: 'var(--burgundy-glass-border)',
            }}
          >
            <motion.div
              animate={{ rotate: rotation }}
              transition={{ duration: 1.45, ease: [0.16, 1, 0.3, 1] }}
              className="flex h-24 w-24 items-center justify-center"
            >
              <Wine
                className="h-16 w-16"
                style={{ color: 'var(--burgundy-highlight)' }}
                strokeWidth={1.6}
              />
            </motion.div>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              setTurnLabel('בחרתם אמת 💬');
              drawCard('truth');
            }}
            className="rounded-2xl border py-2.5 text-xs font-bold"
            style={{
              backgroundColor: 'var(--burgundy-glass)',
              borderColor: 'var(--burgundy-glass-border)',
              color: 'var(--burgundy-text)',
            }}
          >
            {g(myRole, 'שלפי אמת', 'שלוף אמת')}
          </button>
          <button
            type="button"
            onClick={handleSpinBottle}
            disabled={spinning}
            className="rounded-2xl py-2.5 text-xs font-bold"
            style={{
              backgroundColor: 'var(--burgundy-text)',
              color: 'var(--accent-deep)',
            }}
          >
            {spinning ? 'מסתובב...' : g(myRole, 'סובבי!', 'סובב!')}
          </button>
          <button
            type="button"
            onClick={() => {
              setTurnLabel('בחרתם חובה 🔥');
              drawCard('dare');
            }}
            className="rounded-2xl border py-2.5 text-xs font-bold"
            style={{
              backgroundColor: 'var(--burgundy-glass)',
              borderColor: 'var(--burgundy-glass-border)',
              color: 'var(--burgundy-text)',
            }}
          >
            {g(myRole, 'שלפי חובה', 'שלוף חובה')}
          </button>
        </div>
      </div>

      {/* Drawn Card */}
      {activeCard && (
        <motion.div
          key={activeCard.id}
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="surface-card rounded-[24px] p-5"
        >
          <div className="flex items-center justify-between">
            <span
              className="rounded-full px-3 py-1 text-xs font-bold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-primary)',
              }}
            >
              {turnLabel || (activeCard.mode === 'truth' ? 'אמת' : 'חובה')}
            </span>
            <span
              className="text-xs font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              {CATEGORY_META[activeCard.category].emoji}{' '}
              {CATEGORY_META[activeCard.category].label}
            </span>
          </div>

          <p className="mt-4 font-serif text-xl font-bold leading-relaxed">
            {getCardPromptForRole(activeCard, myRole)}
          </p>

          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={handleMarkDone}
              className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-2xl text-xs font-bold"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-on-primary)',
              }}
            >
              <Check className="h-4 w-4" />
              <span>בוצע!</span>
            </button>
            <button
              type="button"
              onClick={() => drawCard(activeCard.mode)}
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl border px-4 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>קלף אחר</span>
            </button>
          </div>
        </motion.div>
      )}

      {truthOrDareHistory.length > 0 && (
        <div className="surface-card rounded-[22px] p-4">
          <p className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
            אתגרים אחרונים ששיחקתם ({truthOrDareHistory.length})
          </p>
          <ul className="mt-2 space-y-1.5">
            {truthOrDareHistory.slice(0, 3).map((item) => (
              <li
                key={item.id}
                className="truncate rounded-xl px-3 py-2 text-xs"
                style={{ backgroundColor: 'var(--bg-surface-subtle)' }}
              >
                {item.mode === 'truth' ? '💬' : '🔥'} {item.prompt_text}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
