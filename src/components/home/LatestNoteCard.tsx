'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Brush, History, Maximize2, Trash2, X } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { StorageImage } from '@/components/ui/StorageImage';
import {
  formatHebrewTime,
  formatRelativeTimeHe,
  g,
  getSafeNickname,
  partnerVerb,
  resolvePartnerRole,
} from '@/lib/hebrew';

export function LatestNoteCard() {
  const { notes, myProfile, partnerProfile, deleteNote, showToast } = useApp();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [lightboxNoteId, setLightboxNoteId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const latest = notes[0] ?? null;
  const lightboxNote = lightboxNoteId
    ? notes.find((n) => n.id === lightboxNoteId) ?? null
    : null;
  const myRole = myProfile?.gender_role ?? 'her';
  const partnerRole = resolvePartnerRole(partnerProfile, myProfile);
  const nickname = getSafeNickname(
    myProfile?.partner_nickname,
    partnerProfile?.display_name
  );

  const fromPartner = latest ? latest.author_id !== myProfile?.id : false;

  useEffect(() => {
    if (!historyOpen && !lightboxNoteId) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (lightboxNoteId) {
          setLightboxNoteId(null);
          setConfirmDeleteId(null);
        } else {
          setHistoryOpen(false);
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [historyOpen, lightboxNoteId]);

  async function handleDeleteNote(noteId: string) {
    if (confirmDeleteId !== noteId) {
      setConfirmDeleteId(noteId);
      return;
    }
    setDeleting(true);
    try {
      setLightboxNoteId(null);
      setConfirmDeleteId(null);
      await deleteNote(noteId);
      showToast('הפתק נמחק');
    } catch {
      showToast('לא הצלחנו למחוק את הפתק');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <section className="surface-card space-y-3 rounded-[26px] p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3
              className="text-base font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              {latest
                ? fromPartner
                  ? `${nickname} ${partnerVerb(partnerRole, 'השאירה', 'השאיר')} לך פתק 💌`
                  : 'הפתק האחרון ששלחת 💌'
                : 'ציור משותף ופתקים'}
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {latest
                ? `${formatRelativeTimeHe(latest.created_at)} • ${formatHebrewTime(
                    latest.created_at
                  )}`
                : 'ציירו אחד לשנייה על נייר חם או על תמונה'}
            </p>
          </div>
        </div>

        {latest?.image_url ? (
          <button
            type="button"
            onClick={() => {
              setConfirmDeleteId(null);
              setLightboxNoteId(latest.id);
            }}
            className="group relative block w-full overflow-hidden rounded-2xl border text-start transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            style={{
              borderColor: 'var(--paper-frame-border)',
              backgroundColor: 'var(--paper-frame-bg)',
            }}
          >
            <div className="relative aspect-[4/5] max-h-[380px] w-full overflow-hidden">
              <StorageImage
                src={latest.image_url}
                alt={latest.caption || 'פתק מצויר'}
                bucket="drawings"
                storagePath={latest.image_path}
                className="block h-full w-full object-cover"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 end-2.5 flex h-8 w-8 items-center justify-center rounded-full shadow-sm backdrop-blur-md"
                style={{
                  backgroundColor: 'rgba(26, 31, 42, 0.58)',
                  color: '#FFFFFF',
                }}
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </span>
            </div>
            {latest.caption && (
              <div
                className="border-t px-3.5 py-2.5 text-xs font-medium"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                }}
              >
                {latest.caption}
              </div>
            )}
          </button>
        ) : (
          <Link
            href="/draw"
            className="flex h-32 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed text-center"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-surface-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <Brush className="h-6 w-6" style={{ color: 'var(--accent-primary)' }} />
            <span className="text-xs font-medium">
              לחצו כאן כדי לצייר את הפתק הראשון שלכם
            </span>
          </Link>
        )}

        {/* Action Row: Draw New Note + View All Notes History */}
        <div className="grid grid-cols-2 gap-2.5">
          <Link
            href="/draw"
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-bold transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-on-primary)',
            }}
          >
            <Brush className="h-3.5 w-3.5" />
            <span>{g(myRole, 'ציירי פתק חדש', 'צייר פתק חדש')}</span>
          </Link>

          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl border px-3 py-2 text-xs font-bold transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <History className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
            <span>כל הפתקים ({notes.length})</span>
          </button>
        </div>
      </section>

      {/* Notes History Modal / Drawer */}
      <AnimatePresence>
        {historyOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="היסטוריית פתקים וציורים"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setHistoryOpen(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center"
          >
            <motion.div
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 36, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="surface-card flex max-h-[84dvh] w-full max-w-[410px] flex-col overflow-hidden rounded-[28px] overscroll-contain"
            >
              <div
                className="flex items-center justify-between border-b px-5 py-4"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div>
                  <h3 className="font-serif text-xl font-bold">
                    כל הפתקים והציורים ({notes.length})
                  </h3>
                  <p
                    className="text-xs"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    היסטוריית הפתקים של שניכם
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  aria-label="סגור"
                  className="flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                  style={{ backgroundColor: 'var(--bg-surface-subtle)' }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
                {notes.length === 0 ? (
                  <p
                    className="py-10 text-center text-xs"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    עדיין לא נשמרו פתקים. לחצו למטה כדי לצייר את הפתק הראשון!
                  </p>
                ) : (
                  notes.map((note) => {
                    const isMine = note.author_id === myProfile?.id;
                    const senderLabel = isMine
                      ? `ממני (${myProfile?.display_name || 'אני'})`
                      : `מאת ${nickname}`;

                    return (
                      <button
                        key={note.id}
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          setLightboxNoteId(note.id);
                        }}
                        className="w-full overflow-hidden rounded-2xl border text-start transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                        style={{
                          backgroundColor: 'var(--bg-surface-subtle)',
                          borderColor: 'var(--border-subtle)',
                        }}
                      >
                        <div className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                          <span
                            className="rounded-full px-2.5 py-0.5 font-bold"
                            style={{
                              backgroundColor: isMine
                                ? 'var(--accent-soft)'
                                : 'var(--accent-primary)',
                              color: isMine
                                ? 'var(--accent-primary)'
                                : 'var(--accent-on-primary)',
                            }}
                          >
                            {senderLabel}
                          </span>
                          <span
                            className="tabular-nums text-[11px]"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {formatRelativeTimeHe(note.created_at)} •{' '}
                            {formatHebrewTime(note.created_at)}
                          </span>
                        </div>

                        {note.image_url && (
                          <div
                            className="aspect-[4/5] max-h-64 w-full overflow-hidden"
                            style={{ backgroundColor: 'var(--paper-frame-bg)' }}
                          >
                            <StorageImage
                              src={note.image_url}
                              alt={note.caption || 'פתק'}
                              bucket="drawings"
                              storagePath={note.image_path}
                              className="block h-full w-full object-cover"
                            />
                          </div>
                        )}

                        {note.caption && (
                          <p
                            className="border-t px-3.5 py-2 text-xs font-medium"
                            style={{
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            {note.caption}
                          </p>
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              <div
                className="border-t p-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <Link
                  href="/draw"
                  onClick={() => setHistoryOpen(false)}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl text-xs font-bold"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-on-primary)',
                  }}
                >
                  <Brush className="h-4 w-4" />
                  <span>{g(myRole, 'ציירי פתק חדש', 'צייר פתק חדש')}</span>
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fullscreen Lightbox */}
      <AnimatePresence>
        {lightboxNote?.image_url && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="תצוגת פתק"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setLightboxNoteId(null);
              setConfirmDeleteId(null);
            }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[400px] overflow-hidden rounded-3xl shadow-2xl overscroll-contain"
              style={{ backgroundColor: 'var(--paper-frame-bg)' }}
            >
              <button
                type="button"
                onClick={() => {
                  setLightboxNoteId(null);
                  setConfirmDeleteId(null);
                }}
                aria-label="סגור"
                className="absolute top-3 end-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="h-4 w-4" />
              </button>
              <StorageImage
                src={lightboxNote.image_url}
                alt={lightboxNote.caption || 'פתק'}
                bucket="drawings"
                storagePath={lightboxNote.image_path}
                className="max-h-[68dvh] w-full object-contain"
              />
              {(lightboxNote.caption || lightboxNote.author_id === myProfile?.id) && (
                <div
                  className="flex items-center justify-between gap-2 border-t px-4 py-3"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <p className="min-w-0 flex-1 text-sm font-medium">
                    {lightboxNote.caption || ''}
                  </p>
                  {lightboxNote.author_id === myProfile?.id && (
                    <button
                      type="button"
                      disabled={deleting || lightboxNote.id.startsWith('temp-')}
                      onClick={() => void handleDeleteNote(lightboxNote.id)}
                      className="flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>
                        {confirmDeleteId === lightboxNote.id
                          ? 'אישור מחיקה'
                          : g(myRole, 'מחקי', 'מחק')}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
