'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Brush,
  ChevronRight,
  Eraser,
  ImagePlus,
  Send,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { g, getSafeNickname } from '@/lib/hebrew';
import { compressImageFile } from '@/lib/image';

const INK_COLORS = [
  { hex: '#2D1619', label: 'דיו כהה' },
  { hex: '#C83A32', label: 'אדום רומנטי' },
  { hex: '#FAF4F2', label: 'שמנת' },
  { hex: '#D4896A', label: 'אפרסק' },
  { hex: '#3E5C76', label: 'כחול עמוק' },
  { hex: '#3A6B4C', label: 'ירוק יער' },
];

const BRUSH_SIZES = [
  { label: 'דק', size: 3 },
  { label: 'בינוני', size: 7 },
  { label: 'עבה', size: 14 },
];

export function DrawingStudio() {
  const router = useRouter();
  const { myProfile, partnerProfile, saveDrawingNote, showToast } = useApp();

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const dprRef = useRef<number>(1);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const [mode, setMode] = useState<'paper' | 'photo'>('paper');
  const [photoBgUrl, setPhotoBgUrl] = useState<string | null>(null);
  const [color, setColor] = useState('#C83A32');
  const [brushSize, setBrushSize] = useState(7);
  const [isEraser, setIsEraser] = useState(false);
  const [caption, setCaption] = useState('');
  const [saving, setSaving] = useState(false);

  const myRole = myProfile?.gender_role ?? 'her';
  const nickname = getSafeNickname(
    myProfile?.partner_nickname,
    partnerProfile?.display_name
  );

  const syncCanvasResolution = useCallback(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.max(1, Math.round(rect.width * dpr));
    const targetH = Math.max(1, Math.round(rect.height * dpr));

    if (
      canvas.width === targetW &&
      canvas.height === targetH &&
      dprRef.current === dpr
    ) {
      return;
    }

    let snapshot: HTMLCanvasElement | null = null;
    if (canvas.width > 0 && canvas.height > 0 && historyRef.current.length > 0) {
      snapshot = document.createElement('canvas');
      snapshot.width = canvas.width;
      snapshot.height = canvas.height;
      const snapCtx = snapshot.getContext('2d');
      snapCtx?.drawImage(canvas, 0, 0);
    }

    canvas.width = targetW;
    canvas.height = targetH;
    dprRef.current = dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (snapshot) {
      ctx.drawImage(snapshot, 0, 0, rect.width, rect.height);
    }

    historyRef.current = [ctx.getImageData(0, 0, targetW, targetH)];
  }, []);

  // Sync internal pixel buffer with rendered stage bounding box
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    syncCanvasResolution();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      syncCanvasResolution();
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [syncCanvasResolution]);

  function getRelativePoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    canvas.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const pt = getRelativePoint(e);
    lastPointRef.current = pt;

    ctx.save();
    ctx.setTransform(dprRef.current, 0, 0, dprRef.current, 0, 0);
    ctx.globalCompositeOperation = isEraser ? 'destination-out' : 'source-over';
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, (isEraser ? brushSize * 2 : brushSize) / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const last = lastPointRef.current;
    if (!canvas || !ctx || !last) return;

    const pt = getRelativePoint(e);
    ctx.save();
    ctx.setTransform(dprRef.current, 0, 0, dprRef.current, 0, 0);
    ctx.globalCompositeOperation = isEraser ? 'destination-out' : 'source-over';
    ctx.strokeStyle = color;
    ctx.lineWidth = isEraser ? brushSize * 2 : brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();
    lastPointRef.current = pt;
  }

  function handlePointerUp() {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      historyRef.current = [
        ...historyRef.current.slice(-19),
        ctx.getImageData(0, 0, canvas.width, canvas.height),
      ];
    }
  }

  function handleUndo() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || historyRef.current.length <= 1) return;
    historyRef.current.pop();
    const prev = historyRef.current[historyRef.current.length - 1];
    ctx.putImageData(prev, 0, 0);
  }

  function handleClear() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    historyRef.current = [
      ...historyRef.current.slice(-19),
      ctx.getImageData(0, 0, canvas.width, canvas.height),
    ];
    showToast('הלוח נוקה — ניתן ללחוץ על ביטול כדי לשחזר');
  }

  async function handlePhotoPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 1080, 0.84);
      setPhotoBgUrl(compressed.dataUrl);
      setMode('photo');
    } catch {
      showToast('לא ניתן היה לטעון את התמונה');
    } finally {
      e.target.value = '';
    }
  }

  async function handleSave() {
    const strokeCanvas = canvasRef.current;
    if (!strokeCanvas) return;
    setSaving(true);
    try {
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = strokeCanvas.width;
      exportCanvas.height = strokeCanvas.height;
      const ctx = exportCanvas.getContext('2d')!;

      if (mode === 'photo' && photoBgUrl) {
        const bgImg = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = photoBgUrl;
        });
        ctx.fillStyle = '#161214';
        ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

        const ratio = Math.min(
          exportCanvas.width / bgImg.width,
          exportCanvas.height / bgImg.height
        );
        const w = bgImg.width * ratio;
        const h = bgImg.height * ratio;
        const x = (exportCanvas.width - w) / 2;
        const y = (exportCanvas.height - h) / 2;
        ctx.drawImage(bgImg, x, y, w, h);
      } else {
        // Warm cream lined paper matching the visual aspect-[4/5] stage
        ctx.fillStyle = '#FBF5EC';
        ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
        ctx.strokeStyle = '#EFE2D1';
        const lineStep = Math.round(32 * dprRef.current);
        ctx.lineWidth = Math.max(1, dprRef.current);
        for (let y = lineStep; y < exportCanvas.height; y += lineStep) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(exportCanvas.width, y);
          ctx.stroke();
        }
      }

      ctx.drawImage(strokeCanvas, 0, 0);
      let finalDataUrl = exportCanvas.toDataURL('image/webp', 0.88);
      if (!finalDataUrl.startsWith('data:image/webp')) {
        finalDataUrl = exportCanvas.toDataURL(
          mode === 'photo' ? 'image/jpeg' : 'image/png',
          0.88
        );
      }
      await saveDrawingNote(
        finalDataUrl,
        mode === 'photo' && photoBgUrl ? 'photo_drawing' : 'drawing',
        caption
      );
      showToast(`הפתק נשלח ל${nickname} 💌`);
      router.push('/');
    } catch {
      showToast('שגיאה בשמירת הציור');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 px-4 pt-3 pb-6">
      {/* Top Studio Controls */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => router.back()}
          className="flex h-10 items-center gap-1 rounded-full border px-3 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <ChevronRight className="h-4 w-4" />
          <span>חזרה</span>
        </button>

        <div
          className="flex items-center gap-1 rounded-full border p-1"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={() => setMode('paper')}
            className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors"
            style={{
              backgroundColor:
                mode === 'paper' ? 'var(--accent-primary)' : 'transparent',
              color:
                mode === 'paper'
                  ? 'var(--accent-on-primary)'
                  : 'var(--text-secondary)',
            }}
          >
            <Brush className="h-3.5 w-3.5" />
            <span>נייר חם</span>
          </button>

          <label
            className="flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors focus-within:ring-2 focus-within:ring-[var(--accent-primary)]"
            style={{
              backgroundColor:
                mode === 'photo' ? 'var(--accent-primary)' : 'transparent',
              color:
                mode === 'photo'
                  ? 'var(--accent-on-primary)'
                  : 'var(--text-secondary)',
            }}
          >
            <ImagePlus className="h-3.5 w-3.5" />
            <span>על תמונה</span>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoPick}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Fixed-Aspect Drawable Stage (100% drawable edge-to-edge) */}
      <div
        ref={stageRef}
        className="relative w-full aspect-[4/5] overflow-hidden rounded-[26px] border shadow-md"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: mode === 'photo' && photoBgUrl ? '#161214' : '#FBF5EC',
          backgroundImage:
            mode === 'paper'
              ? 'repeating-linear-gradient(to bottom, transparent, transparent 31px, #EFE2D1 32px)'
              : undefined,
        }}
      >
        {mode === 'photo' && photoBgUrl && (
          <img
            src={photoBgUrl}
            alt="רקע תמונה"
            className="pointer-events-none absolute inset-0 h-full w-full object-contain"
          />
        )}

        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ touchAction: 'none' }}
          className="absolute inset-0 z-10 block h-full w-full cursor-crosshair"
        />
      </div>

      {/* Drawing Tools Dock */}
      <div className="surface-card space-y-3 rounded-[24px] p-3.5">
        <div className="flex items-center justify-between gap-2">
          {/* Ink Swatches */}
          <div className="flex items-center gap-2">
            {INK_COLORS.map((swatch) => {
              const active = !isEraser && color === swatch.hex;
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  onClick={() => {
                    setIsEraser(false);
                    setColor(swatch.hex);
                  }}
                  aria-label={`צבע ${swatch.label}`}
                  className="h-7 w-7 rounded-full border-2 transition-transform"
                  style={{
                    backgroundColor: swatch.hex,
                    borderColor: active
                      ? 'var(--accent-primary)'
                      : 'var(--border-strong)',
                    transform: active ? 'scale(1.18)' : 'scale(1)',
                  }}
                />
              );
            })}
          </div>

          {/* Undo / Eraser / Clear */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsEraser((v) => !v)}
              aria-label="מחק"
              className="flex h-9 w-9 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: isEraser
                  ? 'var(--accent-primary)'
                  : 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
                color: isEraser
                  ? 'var(--accent-on-primary)'
                  : 'var(--text-primary)',
              }}
            >
              <Eraser className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleUndo}
              aria-label="בטל פעולה"
              className="flex h-9 w-9 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleClear}
              aria-label="נקה הכל"
              className="flex h-9 w-9 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Brush Sizes */}
        <div className="flex items-center gap-2">
          <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            עובי:
          </span>
          {BRUSH_SIZES.map((b) => (
            <button
              key={b.size}
              type="button"
              onClick={() => setBrushSize(b.size)}
              className="rounded-full px-3 py-1 text-xs font-medium"
              style={{
                backgroundColor:
                  brushSize === b.size
                    ? 'var(--accent-soft)'
                    : 'var(--bg-surface-subtle)',
                color:
                  brushSize === b.size
                    ? 'var(--accent-primary)'
                    : 'var(--text-secondary)',
              }}
            >
              {b.label}
            </button>
          ))}
        </div>

        {/* Caption & Send */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            name="note_caption"
            autoComplete="off"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="כיתוב קצר (אופציונלי)…"
            className="min-w-0 flex-1 rounded-2xl border px-3.5 py-2.5 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
          />
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-bold transition-transform active:scale-95 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-on-primary)',
            }}
          >
            <Send className="h-4 w-4" />
            <span>
              {saving
                ? 'שומר…'
                : g(myRole, `שלחי ל${nickname}`, `שלח ל${nickname}`)}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
