'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Lock, Trash2, X } from 'lucide-react';
import type { GenderRole, OpenWhenLetter } from '@/lib/data/types';
import { formatHebrewDate, g, isLetterLocked } from '@/lib/hebrew';

export function LetterModal({
  letter,
  isMine,
  myRole = 'her',
  authorName,
  onClose,
  onConfirmOpen,
  onDelete,
}: {
  letter: OpenWhenLetter | null;
  isMine: boolean;
  myRole?: GenderRole;
  authorName: string;
  onClose: () => void;
  onConfirmOpen: (letterId: string) => Promise<void>;
  onDelete?: (letterId: string) => Promise<void>;
}) {
  const [stage, setStage] = useState<'confirm' | 'unfolding' | 'open'>('confirm');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const prevLetterIdRef = useRef<string | null>(null);
  const unfoldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const nextId = letter?.id ?? null;
    if (prevLetterIdRef.current !== nextId) {
      if (unfoldTimerRef.current) {
        clearTimeout(unfoldTimerRef.current);
        unfoldTimerRef.current = null;
      }
      prevLetterIdRef.current = nextId;
      setConfirmDelete(false);
      if (letter) {
        setStage(letter.is_opened || isMine ? 'open' : 'confirm');
      }
    }
  }, [isMine, letter]);

  useEffect(() => {
    return () => {
      if (unfoldTimerRef.current) {
        clearTimeout(unfoldTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!letter) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [letter, onClose]);

  if (!letter) return null;

  const isTimeLocked = isLetterLocked(letter) && !letter.is_opened && !isMine;

  async function handleBreakSeal() {
    if (!letter || isTimeLocked || stage === 'unfolding') return;
    setStage('unfolding');
    try {
      await onConfirmOpen(letter.id);
      unfoldTimerRef.current = setTimeout(() => {
        setStage('open');
        unfoldTimerRef.current = null;
      }, 520);
    } catch {
      setStage('confirm');
    }
  }

  async function handleDelete() {
    if (!letter || !onDelete || letter.id.startsWith('temp-')) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    try {
      await onDelete(letter.id);
      onClose();
    } catch {
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={letter.title}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      >
        <motion.div
          initial={{ scale: 0.9, y: 20, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.9, y: 20, opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="envelope-paper relative max-h-[86dvh] w-full max-w-[390px] overflow-y-auto overscroll-contain rounded-[26px] border p-6 shadow-2xl"
          style={{ borderColor: 'var(--envelope-border)' }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור מכתב"
            className="absolute top-4 end-4 flex h-9 w-9 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--envelope-badge-bg)',
              color: 'var(--accent-deep)',
            }}
          >
            <X className="h-4 w-4" />
          </button>

          {isTimeLocked ? (
            <div className="py-8 text-center">
              <div
                className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full"
                style={{
                  backgroundColor: 'var(--envelope-badge-bg)',
                  color: 'var(--accent-deep)',
                }}
              >
                <Lock className="h-6 w-6" />
              </div>
              <h3
                className="font-serif text-xl font-bold"
                style={{ color: 'var(--envelope-ink)' }}
              >
                {letter.title}
              </h3>
              <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                המכתב הזה שמור לתאריך מיוחד וייפתח ב-
                <span className="font-bold" style={{ color: 'var(--accent-deep)' }}>
                  {' '}
                  {formatHebrewDate(letter.unlock_at!)}
                </span>
              </p>
            </div>
          ) : stage === 'confirm' ? (
            <div className="py-6 text-center">
              <div
                className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full shadow-md"
                style={{
                  backgroundColor: 'var(--wax-seal)',
                  color: 'var(--accent-on-primary)',
                }}
              >
                <Heart className="h-6 w-6 fill-current" />
              </div>
              <h3
                className="font-serif text-2xl font-bold"
                style={{ color: 'var(--envelope-ink)' }}
              >
                {letter.title}
              </h3>
              <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                זה הרגע הנכון לפתוח את המכתב מ{authorName}?
              </p>
              <button
                type="button"
                onClick={() => void handleBreakSeal()}
                className="mt-6 min-h-[46px] w-full rounded-2xl px-5 py-3 text-sm font-bold shadow-md transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                style={{
                  backgroundColor: 'var(--wax-seal)',
                  color: 'var(--accent-on-primary)',
                }}
              >
                {g(myRole, 'פתחי את החותם וקראי 💌', 'פתח את החותם וקרא 💌')}
              </button>
            </div>
          ) : stage === 'unfolding' ? (
            <motion.div
              initial={{ scaleY: 0.35, opacity: 0.3 }}
              animate={{ scaleY: 1, opacity: 1 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="flex min-h-[220px] flex-col items-center justify-center text-center"
            >
              <Heart
                className="h-10 w-10 animate-pulse fill-current"
                style={{ color: 'var(--wax-seal)' }}
              />
              <p
                className="mt-3 font-serif text-lg"
                style={{ color: 'var(--accent-deep)' }}
              >
                {g(myRole, 'פותחת את המעטפה…', 'פותח את המעטפה…')}
              </p>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="pt-2"
            >
              <p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
                מאת {authorName} • {formatHebrewDate(letter.created_at)}
              </p>
              <h3
                className="mt-1.5 font-serif text-2xl font-bold leading-snug"
                style={{ color: 'var(--envelope-ink)' }}
              >
                {letter.title}
              </h3>
              <div
                className="my-4 h-px w-full"
                style={{ backgroundColor: 'var(--envelope-border)' }}
              />
              <p
                className="max-h-[48dvh] overflow-y-auto whitespace-pre-line text-[15px] leading-relaxed"
                style={{ color: 'var(--envelope-ink)' }}
              >
                {letter.body}
              </p>
              <div className="mt-5 flex items-center justify-between gap-2">
                {isMine && !letter.is_opened && onDelete ? (
                  <button
                    type="button"
                    disabled={deleting || letter.id.startsWith('temp-')}
                    onClick={() => void handleDelete()}
                    className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100/70 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>
                      {confirmDelete
                        ? 'אישור מחיקה'
                        : g(myRole, 'מחקי מכתב', 'מחק מכתב')}
                    </span>
                  </button>
                ) : (
                  <span />
                )}

                <div
                  className="flex items-center gap-1.5 text-xs font-semibold"
                  style={{ color: 'var(--wax-seal)' }}
                >
                  <Heart className="h-3.5 w-3.5 fill-current" />
                  <span>באהבה, {authorName}</span>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
