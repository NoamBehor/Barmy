'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Settings, Sparkles } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { BottomNav } from '@/components/shell/BottomNav';

const HIDE_CHROME_ROUTES = ['/onboarding', '/waiting', '/hearts'];
const HIDE_BOTTOM_NAV_ROUTES = ['/onboarding', '/waiting', '/hearts', '/draw'];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    ready,
    isDemoMode,
    authenticated,
    myProfile,
    partnerProfile,
    demoProfiles,
    switchDemoPartner,
    incomingHearts,
    toasts,
  } = useApp();

  // Redirect unauthenticated / incomplete / waiting users in live Supabase mode
  useEffect(() => {
    if (!ready || isDemoMode) return;
    const isOnboarding = pathname === '/onboarding';
    const isWaiting = pathname === '/waiting';

    if (!authenticated || !myProfile?.onboarding_completed || !myProfile?.couple_id) {
      if (!isOnboarding) router.replace('/onboarding');
      return;
    }

    const partnerReady = Boolean(partnerProfile && partnerProfile.onboarding_completed);
    if (!partnerReady) {
      if (!isWaiting) router.replace('/waiting');
      return;
    }

    if (isOnboarding || isWaiting) {
      router.replace('/');
    }
  }, [authenticated, isDemoMode, myProfile, partnerProfile, pathname, ready, router]);

  const hideTopBar = HIDE_CHROME_ROUTES.some((r) => pathname.startsWith(r));
  const hideBottomNav = HIDE_BOTTOM_NAV_ROUTES.some((r) => pathname.startsWith(r));

  return (
    <div className="app-canvas relative mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col shadow-2xl">
      {/* Top Bar */}
      {!hideTopBar && (
        <header
          className="sticky top-0 z-30 flex items-center justify-between border-b px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur-lg"
          style={{
            backgroundColor: 'var(--nav-bg)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-2">
            <Link
              href="/"
              dir="ltr"
              className="font-serif text-2xl font-bold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              Barni
            </Link>
            {isDemoMode && partnerProfile && (
              <button
                type="button"
                onClick={() => switchDemoPartner(partnerProfile.id)}
                title="החלף תצוגת פרופיל במצב הדגמה"
                className="flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-transform active:scale-95"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--accent-primary)',
                }}
              >
                <Sparkles className="h-3 w-3" />
                <span>
                  דמו: {myProfile?.display_name} ⇄{' '}
                  {demoProfiles.find((p) => p.id !== myProfile?.id)?.display_name}
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <Link
              href="/hearts"
              aria-label="שליחת לבבות"
              className="flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-primary)',
              }}
            >
              <Heart className="h-4 w-4 fill-current" />
            </Link>
            <Link
              href="/settings"
              aria-label="הגדרות"
              className="flex h-10 w-10 items-center justify-center rounded-full border transition-transform active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <Settings className="h-4 w-4" />
            </Link>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main
        className={`flex-1 ${
          hideBottomNav ? '' : 'pb-[calc(5.5rem+env(safe-area-inset-bottom))]'
        }`}
      >
        {children}
      </main>

      {/* Bottom Tab Navigation */}
      {!hideBottomNav && <BottomNav />}

      {/* Live Incoming Heart Overlay (cross-tab / Realtime) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 mx-auto max-w-[430px] overflow-hidden"
      >
        <AnimatePresence>
          {incomingHearts.map((heart) => (
            <motion.div
              key={heart.id}
              initial={{ opacity: 0, y: 24, scale: 0.5 }}
              animate={{ opacity: [0, 1, 1, 0], y: -420, scale: [0.6, 1.15, 1, 0.9] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2.3, ease: 'easeOut' }}
              className="absolute bottom-24"
              style={{ left: `${Math.min(85, Math.max(15, heart.xRatio * 100))}%` }}
            >
              <Heart
                className="h-9 w-9 drop-shadow-md"
                style={{
                  color: 'var(--accent-primary)',
                  fill: 'var(--accent-primary)',
                }}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Toast Stack */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed top-16 inset-x-0 z-50 mx-auto flex max-w-[430px] flex-col items-center gap-2 px-4"
      >
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="rounded-full px-4 py-2 text-xs font-medium shadow-lg backdrop-blur-md"
              style={{
                backgroundColor: 'var(--accent-deep)',
                color: '#FAF4F2',
              }}
            >
              {toast.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
