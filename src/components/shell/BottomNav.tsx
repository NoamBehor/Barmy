'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { BookHeart, Home, Mail, Sparkles } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { isLetterLocked } from '@/lib/hebrew';

const TABS = [
  { href: '/', label: 'היום', icon: Home },
  { href: '/letters', label: 'מכתבים', icon: Mail },
  { href: '/journal', label: 'אנחנו', icon: BookHeart },
  { href: '/games', label: 'משחקים', icon: Sparkles },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const { letters, myProfile } = useApp();

  const unopenedLettersCount = letters.filter(
    (l) => !l.is_opened && l.author_id !== myProfile?.id && !isLetterLocked(l)
  ).length;

  return (
    <nav
      aria-label="ניווט ראשי"
      className="fixed bottom-0 inset-x-0 z-40 mx-auto max-w-[430px] border-t px-2.5 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] backdrop-blur-xl"
      style={{
        backgroundColor: 'var(--nav-bg)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="grid grid-cols-4 gap-1">
        {TABS.map((tab) => {
          const isActive =
            tab.href === '/'
              ? pathname === '/'
              : pathname.startsWith(tab.href);
          const Icon = tab.icon;
          const showBadge =
            tab.href === '/letters' && unopenedLettersCount > 0;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className="relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl transition-colors"
              style={{
                color: isActive ? 'var(--nav-active)' : 'var(--nav-inactive)',
              }}
            >
              {isActive && (
                <motion.span
                  layoutId="bottom-nav-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  className="absolute inset-x-1.5 inset-y-0.5 rounded-2xl"
                  style={{ backgroundColor: 'var(--accent-soft)' }}
                />
              )}
              <span className="relative z-10 inline-flex">
                <Icon
                  className="h-5 w-5"
                  strokeWidth={isActive ? 2.3 : 1.9}
                />
                {showBadge && (
                  <span
                    aria-label={`${unopenedLettersCount} מכתבים שלא נפתחו`}
                    className="absolute -top-1.5 -end-2.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full px-1 font-rounded tabular-nums text-[10px] font-bold leading-none shadow-sm"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-on-primary)',
                    }}
                  >
                    {unopenedLettersCount > 9 ? '9+' : unopenedLettersCount}
                  </span>
                )}
              </span>
              <span className="relative z-10 text-[11px] font-semibold">
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
