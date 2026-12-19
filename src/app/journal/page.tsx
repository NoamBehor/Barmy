'use client';

import React, { useEffect, useState } from 'react';
import { Award, Camera, Plus, Trash2, X } from 'lucide-react';
import { PolaroidCard } from '@/components/journal/PolaroidCard';
import { useApp } from '@/components/providers/AppProvider';
import { StorageImage } from '@/components/ui/StorageImage';
import { formatHebrewDate, g, getTodayIsoDate } from '@/lib/hebrew';
import { compressImageFile } from '@/lib/image';

const MILESTONE_PRESETS = ['שנה ביחד', '100 ימים', 'הטיול הראשון', 'עברנו לגור יחד'];

export default function JournalPage() {
  const { journal, myProfile, addJournalEntry, deleteJournalEntry, showToast } = useApp();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  const selected = selectedId ? journal.find((j) => j.id === selectedId) ?? null : null;

  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [memoryDate, setMemoryDate] = useState(getTodayIsoDate());
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [isMilestone, setIsMilestone] = useState(false);
  const [milestoneLabel, setMilestoneLabel] = useState('');
  const [saving, setSaving] = useState(false);

  const myRole = myProfile?.gender_role ?? 'her';

  useEffect(() => {
    if (!selectedId && !showAdd) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setSelectedId(null);
        setConfirmDelete(false);
        setShowAdd(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, showAdd]);

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 1080, 0.82);
      setPhotoDataUrl(compressed.dataUrl);
    } catch {
      showToast('לא ניתן היה לטעון את התמונה');
    } finally {
      e.target.value = '';
    }
  }

  async function handleCreateMemory(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !photoDataUrl) {
      showToast('נא לבחור תמונה ולכתוב כותרת');
      return;
    }
    setSaving(true);
    try {
      await addJournalEntry({
        title,
        caption,
        photoDataUrl,
        memoryDate,
        isMilestone,
        milestoneLabel: isMilestone ? milestoneLabel : null,
      });
      setTitle('');
      setCaption('');
      setPhotoDataUrl(null);
      setIsMilestone(false);
      setMilestoneLabel('');
      setShowAdd(false);
      showToast('הזיכרון נוסף ליומן שלנו 📸');
    } catch {
      showToast('שגיאה בשמירת הזיכרון');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteMemory() {
    if (!selected) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    try {
      await deleteJournalEntry(selected.id);
      setSelectedId(null);
      setConfirmDelete(false);
      showToast('הזיכרון נמחק מהיומן');
    } catch {
      showToast('לא הצלחנו למחוק את הזיכרון');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5 px-4 pt-4 pb-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold">היומן שלנו</h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            רגעים קטנים וגדולים בפולארויד
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold shadow-sm transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-on-primary)',
          }}
        >
          <Plus className="h-4 w-4" />
          <span>{g(myRole, 'הוסיפי זיכרון', 'הוסף זיכרון')}</span>
        </button>
      </div>

      {/* Polaroid Timeline */}
      {journal.length === 0 ? (
        <div className="surface-card rounded-[24px] p-8 text-center">
          <p className="font-serif text-lg font-bold">היומן מחכה לתמונה הראשונה</p>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
            העלו את התמונה האהובה עליכם והוסיפו תאריך ואבן דרך
          </p>
        </div>
      ) : (
        <div
          className="relative space-y-6 border-s-2 border-dashed ps-5"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          {journal.map((entry) => (
            <div key={entry.id} className="relative">
              <span
                className="absolute top-6 -start-[27px] h-3.5 w-3.5 rounded-full border-2"
                style={{
                  backgroundColor: entry.is_milestone
                    ? 'var(--accent-primary)'
                    : 'var(--bg-surface)',
                  borderColor: 'var(--accent-primary)',
                }}
              />
              <PolaroidCard
                entry={entry}
                onSelect={(item) => {
                  setConfirmDelete(false);
                  setSelectedId(item.id);
                }}
              />
            </div>
          ))}
        </div>
      )}

      {/* Enlarged Polaroid Lightbox */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          onClick={() => {
            setSelectedId(null);
            setConfirmDelete(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[380px] rounded-[8px] p-4 pb-6 shadow-2xl overscroll-contain"
            style={{
              backgroundColor: 'var(--polaroid-bg)',
              color: 'var(--polaroid-ink)',
            }}
          >
            <button
              type="button"
              aria-label="סגור"
              onClick={() => {
                setSelectedId(null);
                setConfirmDelete(false);
              }}
              className="absolute top-6 end-6 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="h-4 w-4" />
            </button>
            <div
              className="overflow-hidden rounded-[4px]"
              style={{ backgroundColor: 'var(--bg-surface-subtle)' }}
            >
              {selected.photo_url && (
                <StorageImage
                  src={selected.photo_url}
                  alt={selected.title}
                  bucket="journal"
                  storagePath={selected.photo_path}
                  className="max-h-[54dvh] w-full object-cover"
                />
              )}
            </div>
            <div className="mt-4">
              {selected.is_milestone && selected.milestone_label && (
                <span
                  className="mb-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-on-primary)',
                  }}
                >
                  <Award className="h-3 w-3" />
                  {selected.milestone_label}
                </span>
              )}
              <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                {formatHebrewDate(selected.memory_date)}
              </p>
              <h2
                className="mt-0.5 font-serif text-2xl font-bold"
                style={{ color: 'var(--polaroid-ink)' }}
              >
                {selected.title}
              </h2>
              {selected.caption && (
                <p
                  className="mt-1.5 text-sm leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {selected.caption}
                </p>
              )}

              {selected.author_id === myProfile?.id && (
                <div
                  className="mt-4 flex justify-end border-t pt-3"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <button
                    type="button"
                    disabled={deleting || selected.id.startsWith('temp-')}
                    onClick={() => void handleDeleteMemory()}
                    className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>
                      {confirmDelete
                        ? 'אישור מחיקת זיכרון'
                        : g(myRole, 'מחקי זיכרון', 'מחק זיכרון')}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Memory Modal */}
      {showAdd && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="זיכרון חדש בפולארויד"
          onClick={() => setShowAdd(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateMemory}
            className="surface-card max-h-[88dvh] w-full max-w-[410px] space-y-4 overflow-y-auto overscroll-contain rounded-[28px] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold">זיכרון חדש בפולארויד 📸</h2>
              <button
                type="button"
                aria-label="סגור"
                onClick={() => setShowAdd(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                style={{ backgroundColor: 'var(--bg-surface-subtle)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label
              className="flex h-44 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed focus-within:ring-2 focus-within:ring-[var(--accent-primary)]"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-surface-subtle)',
              }}
            >
              {photoDataUrl ? (
                <img
                  src={photoDataUrl}
                  alt="תצוגה מקדימה"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                  <Camera className="h-7 w-7" style={{ color: 'var(--accent-primary)' }} />
                  <span>{g(myRole, 'בחרי תמונה מהגלריה', 'בחר תמונה מהגלריה')}</span>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>

            <div>
              <label htmlFor="journal-title" className="mb-1 block text-xs font-semibold">
                כותרת
              </label>
              <input
                id="journal-title"
                name="memory_title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="לדוגמה: דייט שקיעה בים"
                className="w-full rounded-2xl border px-3.5 py-2.5 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  borderColor: 'var(--border-subtle)',
                }}
              />
            </div>

            <div>
              <label htmlFor="journal-caption" className="mb-1 block text-xs font-semibold">
                סיפור קצר
              </label>
              <textarea
                id="journal-caption"
                name="memory_caption"
                rows={2}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="כמה מילים שכיף להיזכר בהן…"
                className="w-full resize-none rounded-2xl border px-3.5 py-2.5 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  borderColor: 'var(--border-subtle)',
                }}
              />
            </div>

            <div>
              <label htmlFor="journal-date" className="mb-1 block text-xs font-semibold">
                תאריך
              </label>
              <input
                id="journal-date"
                name="memory_date"
                type="date"
                value={memoryDate}
                onChange={(e) => setMemoryDate(e.target.value)}
                className="w-full rounded-2xl border px-3.5 py-2.5 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  borderColor: 'var(--border-subtle)',
                }}
              />
            </div>

            <div
              className="rounded-2xl border p-3"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <label className="flex cursor-pointer items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-1.5">
                  <Award className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                  <span>{g(myRole, 'סמני כאבן דרך זוגית', 'סמן כאבן דרך זוגית')}</span>
                </span>
                <input
                  type="checkbox"
                  checked={isMilestone}
                  onChange={(e) => setIsMilestone(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent-primary)]"
                />
              </label>

              {isMilestone && (
                <div className="mt-2.5 space-y-2">
                  <input
                    type="text"
                    name="milestone_label"
                    value={milestoneLabel}
                    onChange={(e) => setMilestoneLabel(e.target.value)}
                    placeholder="למשל: שנה ביחד"
                    className="w-full rounded-xl border px-3 py-2 text-base sm:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {MILESTONE_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setMilestoneLabel(preset)}
                        className="rounded-full border px-2.5 py-0.5 text-[11px]"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                        }}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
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
              {saving ? 'שומר ביומן…' : 'שמירת פולארויד ✨'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
