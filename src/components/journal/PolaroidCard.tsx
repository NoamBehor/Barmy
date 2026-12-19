'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Award } from 'lucide-react';
import { StorageImage } from '@/components/ui/StorageImage';
import type { JournalEntry } from '@/lib/data/types';
import { formatHebrewDate } from '@/lib/hebrew';

export function PolaroidCard({
  entry,
  onSelect,
}: {
  entry: JournalEntry;
  onSelect: (entry: JournalEntry) => void;
}) {
  return (
    <motion.button
      type="button"
      onClick={() => onSelect(entry)}
      initial={{ rotate: entry.rotation_deg }}
      whileHover={{ rotate: 0, scale: 1.015 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      className="relative w-full rounded-[6px] p-3 pb-5 text-start shadow-lg"
      style={{
        backgroundColor: 'var(--polaroid-bg)',
        color: 'var(--polaroid-ink)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {entry.is_milestone && entry.milestone_label && (
        <span
          className="absolute -top-2.5 start-3 z-10 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold shadow-md"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-on-primary)',
          }}
        >
          <Award className="h-3.5 w-3.5" />
          {entry.milestone_label}
        </span>
      )}

      <div
        className="aspect-[4/3] w-full overflow-hidden rounded-[3px]"
        style={{ backgroundColor: 'var(--bg-surface-subtle)' }}
      >
        {entry.photo_url && (
          <StorageImage
            src={entry.photo_url}
            alt={entry.title}
            bucket="journal"
            storagePath={entry.photo_path}
            className="h-full w-full object-cover"
          />
        )}
      </div>

      <div className="mt-3 px-1">
        <p className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
          {formatHebrewDate(entry.memory_date)}
        </p>
        <h3
          className="mt-0.5 font-serif text-xl font-bold leading-snug"
          style={{ color: 'var(--polaroid-ink)' }}
        >
          {entry.title}
        </h3>
        {entry.caption && (
          <p
            className="mt-1 line-clamp-2 text-xs leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            {entry.caption}
          </p>
        )}
      </div>
    </motion.button>
  );
}
