'use client';

import React, { useState } from 'react';
import { Flame, HelpCircle, Split } from 'lucide-react';
import { CoupleQuizGame } from '@/components/games/CoupleQuizGame';
import { ThisOrThatGame } from '@/components/games/ThisOrThatGame';
import { TruthOrDareGame } from '@/components/games/TruthOrDareGame';
import { CATEGORY_META } from '@/lib/content/hebrewDecks';
import type { DeckCategory } from '@/lib/data/types';

type ActiveGame = 'tod' | 'quiz' | 'tot';

export default function GamesPage() {
  const [activeGame, setActiveGame] = useState<ActiveGame>('tod');
  const [categoryFilter, setCategoryFilter] = useState<DeckCategory | 'all'>('all');

  const games = [
    { id: 'tod' as const, label: 'אמת או חובה', icon: Flame },
    { id: 'quiz' as const, label: 'כמה מכירים?', icon: HelpCircle },
    { id: 'tot' as const, label: 'זה או זה', icon: Split },
  ];

  return (
    <div className="space-y-4 px-4 pt-4 pb-8">
      <div>
        <h1 className="font-serif text-2xl font-bold">משחקים וחידונים</h1>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          בחרו משחק וסגנון לשעות ערב זוגיות
        </p>
      </div>

      {/* Game Selector */}
      <div className="grid grid-cols-3 gap-2">
        {games.map((game) => {
          const active = activeGame === game.id;
          const Icon = game.icon;
          return (
            <button
              key={game.id}
              type="button"
              onClick={() => setActiveGame(game.id)}
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border p-3 text-xs font-bold transition-colors transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: active
                  ? 'var(--accent-deep)'
                  : 'var(--bg-surface)',
                borderColor: active
                  ? 'var(--accent-primary)'
                  : 'var(--border-subtle)',
                color: active ? 'var(--burgundy-text)' : 'var(--text-primary)',
                boxShadow: active
                  ? '0 0 0 1px var(--accent-primary), var(--shadow-card)'
                  : 'var(--shadow-card)',
              }}
            >
              <Icon className="h-4.5 w-4.5" />
              <span>{game.label}</span>
            </button>
          );
        })}
      </div>

      {/* Shared Mixed Category Filter (for Truth or Dare & This or That) */}
      {activeGame !== 'quiz' && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(['all', 'romantic', 'deep', 'playful'] as const).map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className="shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: active
                    ? 'var(--accent-primary)'
                    : 'var(--bg-surface)',
                  borderColor: active
                    ? 'var(--accent-primary)'
                    : 'var(--border-subtle)',
                  color: active
                    ? 'var(--accent-on-primary)'
                    : 'var(--text-secondary)',
                }}
              >
                {cat === 'all'
                  ? '✨ הכל (מעורב)'
                  : `${CATEGORY_META[cat].emoji} ${CATEGORY_META[cat].label}`}
              </button>
            );
          })}
        </div>
      )}

      {activeGame === 'tod' && <TruthOrDareGame categoryFilter={categoryFilter} />}
      {activeGame === 'quiz' && <CoupleQuizGame />}
      {activeGame === 'tot' && <ThisOrThatGame categoryFilter={categoryFilter} />}
    </div>
  );
}
