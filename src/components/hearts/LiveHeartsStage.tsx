'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, Heart } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { g, getSafeNickname } from '@/lib/hebrew';

interface FloatingLocalHeart {
  id: string;
  x: number;
  y: number;
  drift: number;
  scale: number;
  rotate: number;
}

export function LiveHeartsStage() {
  const router = useRouter();
  const {
    myProfile,
    partnerProfile,
    totalHeartsToday,
    myHeartsToday,
    sendHeartTap,
  } = useApp();

  const [localHearts, setLocalHearts] = useState<FloatingLocalHeart[]>([]);
  const [pulseKey, setPulseKey] = useState(0);

  const myRole = myProfile?.gender_role ?? 'her';
  const nickname = getSafeNickname(
    myProfile?.partner_nickname,
    partnerProfile?.display_name
  );

  function handleTap(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const xRatio = Math.min(0.9, Math.max(0.1, x / rect.width));

    const newHeart: FloatingLocalHeart = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      x,
      y,
      drift: (Math.random() - 0.5) * 80,
      scale: 0.9 + Math.random() * 0.65,
      rotate: (Math.random() - 0.5) * 32,
    };

    setLocalHearts((prev) => [...prev.slice(-30), newHeart]);
    setPulseKey((k) => k + 1);
    sendHeartTap(xRatio);

    setTimeout(() => {
      setLocalHearts((prev) => prev.filter((h) => h.id !== newHeart.id));
    }, 2000);
  }

  return (
    <div
      onPointerDown={handleTap}
      className="burgundy-surface relative flex min-h-[100dvh] select-none flex-col justify-between overflow-hidden px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-10"
      style={{ touchAction: 'manipulation' }}
    >
      {/* Top HUD */}
      <div
        className="relative z-20 flex items-center justify-between"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => router.back()}
          className="flex h-10 items-center gap-1 rounded-full border px-3.5 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--burgundy-glass)',
            borderColor: 'var(--burgundy-glass-border)',
            color: 'var(--burgundy-text)',
          }}
        >
          <ChevronRight className="h-4 w-4" />
          <span>חזרה</span>
        </button>

        <div
          className="rounded-full border px-3.5 py-1.5 font-rounded tabular-nums text-xs font-semibold"
          style={{
            backgroundColor: 'var(--burgundy-glass)',
            borderColor: 'var(--burgundy-glass-border)',
            color: 'var(--burgundy-text)',
          }}
        >
          ❤️ {totalHeartsToday} לבבות היום ({myHeartsToday} ממך)
        </div>
      </div>

      {/* Central Pulsing Heart */}
      <div className="pointer-events-none relative z-10 flex flex-col items-center text-center">
        <motion.div
          key={pulseKey}
          initial={{ scale: 1 }}
          animate={{ scale: [1, 1.18, 1] }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="relative flex h-36 w-36 items-center justify-center rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(217,74,67,0.34) 0%, rgba(217,74,67,0.04) 70%)',
          }}
        >
          <Heart className="h-20 w-20 fill-[#E55C55] text-[#FAF4F2] drop-shadow-[0_0_24px_rgba(229,92,85,0.65)]" />
        </motion.div>

        <h1
          className="mt-5 font-serif text-3xl font-bold"
          style={{ color: 'var(--burgundy-text)' }}
        >
          {g(myRole, `שלחי לב ל${nickname}`, `שלח לב ל${nickname}`)}
        </h1>
        <p className="mt-2 max-w-[260px] text-sm" style={{ color: 'var(--burgundy-muted)' }}>
          {g(
            myRole,
            'הקישי בכל מקום על המסך — הלבבות ירחפו אצלו בזמן אמת ❤️',
            'הקש בכל מקום על המסך — הלבבות ירחפו אצלה בזמן אמת ❤️'
          )}
        </p>
      </div>

      <p
        className="pointer-events-none relative z-10 text-center text-xs opacity-80"
        style={{ color: 'var(--burgundy-muted)' }}
      >
        התראה שקטה תישלח אוטומטית (עד פעם בדקה) כדי לא להציף
      </p>

      {/* Local Floating Hearts */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <AnimatePresence>
          {localHearts.map((h) => (
            <motion.div
              key={h.id}
              initial={{
                opacity: 0.95,
                x: h.x - 20,
                y: h.y - 20,
                scale: 0.45,
                rotate: h.rotate,
              }}
              animate={{
                opacity: 0,
                x: h.x - 20 + h.drift,
                y: h.y - 340,
                scale: h.scale,
                rotate: h.rotate * 1.6,
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.7, ease: 'easeOut' }}
              className="absolute top-0 left-0"
            >
              <Heart className="h-10 w-10 fill-[#F27972] text-[#FAF4F2] drop-shadow-md" />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
