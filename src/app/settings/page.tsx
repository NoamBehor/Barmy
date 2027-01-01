'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  BellOff,
  BellRing,
  Camera,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  FlaskConical,
  LogOut,
  Palette,
  RefreshCw,
  Share,
  Sparkles,
  Users,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/providers/AppProvider';
import type { GenderRole } from '@/lib/data/types';
import { g } from '@/lib/hebrew';
import { compressImageFile } from '@/lib/image';
import {
  isIosDevice,
  isPushSupported,
  isStandalonePwa,
  registerServiceWorker,
  subscribeToPush,
  unsubscribeFromPush,
} from '@/lib/push';

export default function SettingsPage() {
  const router = useRouter();
  const {
    isDemoMode,
    couple,
    myProfile,
    partnerProfile,
    demoProfiles,
    themeMode,
    setThemeMode,
    switchDemoPartner,
    resetDemo,
    updateProfile,
    updateStartDate,
    signOut,
    showToast,
  } = useApp();

  const [displayName, setDisplayName] = useState(myProfile?.display_name ?? '');
  const [genderRole, setGenderRole] = useState<GenderRole>(
    myProfile?.gender_role ?? 'her'
  );
  const [partnerNickname, setPartnerNickname] = useState(
    myProfile?.partner_nickname ?? ''
  );
  const [startDate, setStartDate] = useState(
    couple?.relationship_start_date ?? '2025-11-01'
  );
  const [saving, setSaving] = useState(false);

  const [pushSupported, setPushSupported] = useState(false);
  const [pushPermission, setPushPermission] =
    useState<NotificationPermission>('default');
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [testingPush, setTestingPush] = useState(false);

  const myRole = myProfile?.gender_role ?? genderRole;

  useEffect(() => {
    setDisplayName(myProfile?.display_name ?? '');
    setGenderRole(myProfile?.gender_role ?? 'her');
    setPartnerNickname(myProfile?.partner_nickname ?? '');
    setStartDate(couple?.relationship_start_date ?? '2025-11-01');
  }, [
    couple?.relationship_start_date,
    myProfile?.display_name,
    myProfile?.gender_role,
    myProfile?.partner_nickname,
  ]);

  useEffect(() => {
    setPushSupported(isPushSupported());
    if (typeof Notification !== 'undefined') {
      setPushPermission(Notification.permission);
    }
    setShowIosGuide(isIosDevice() && !isStandalonePwa());
  }, []);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 512, 0.84);
      await updateProfile({}, compressed.dataUrl);
      showToast('תמונת הפרופיל עודכנה ✨');
    } catch {
      showToast('שגיאה בעדכון התמונה');
    } finally {
      e.target.value = '';
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        display_name: displayName.trim(),
        gender_role: genderRole,
        partner_nickname: partnerNickname.trim(),
      });
      await updateStartDate(startDate);
      showToast('הפרטים נשמרו בהצלחה ❤️');
    } catch {
      showToast('שגיאה בשמירת הפרטים');
    } finally {
      setSaving(false);
    }
  }

  async function handleEnablePush() {
    const result = await subscribeToPush();
    if (result.ok) {
      setPushPermission('granted');
      showToast('התראות הופעלו בהצלחה 🔔');
    } else if (result.reason) {
      showToast(result.reason);
    }
  }

  async function handleTestPush() {
    setTestingPush(true);
    try {
      const res = await fetch('/api/push/test', { method: 'POST' });
      const data = (await res.json()) as {
        ok?: boolean;
        mode?: string;
        error?: string;
      };

      if (res.ok && data.mode === 'local') {
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          const reg = await registerServiceWorker();
          await reg?.showNotification('התראת בדיקה', {
            body: 'בדיקת התראה מקומית הצליחה ✨',
            dir: 'rtl',
            lang: 'he',
            icon: '/icons/icon-192.png',
            badge: '/icons/badge-heart-96.png',
            tag: 'barni-test',
            data: { url: '/settings' },
          });
          showToast('נשלחה התראת בדיקה מקומית 🔔');
        } else {
          showToast('יש ללחוץ קודם על "הפעל התראות במכשיר זה"');
        }
        return;
      }

      if (res.ok && data.ok) {
        showToast('התראת בדיקה נשלחה למכשיר שלך 💌');
        return;
      }

      if (data.error === 'NO_SUBSCRIPTION') {
        showToast('עדיין אין מנוי פעיל במכשיר זה — לחצו על "הפעל התראות"');
      } else {
        showToast('לא הצלחנו לשלוח את התראת הבדיקה');
      }
    } catch {
      showToast('שגיאה בשליחת התראת הבדיקה');
    } finally {
      setTestingPush(false);
    }
  }

  async function handleDisablePush() {
    await unsubscribeFromPush();
    showToast('המנוי להתראות הוסר');
  }

  return (
    <div className="space-y-4 px-4 pt-4 pb-8">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="חזרה"
          className="flex h-9 w-9 items-center justify-center rounded-full border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <div>
          <h1 className="font-serif text-2xl font-bold">הגדרות</h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            עיצוב, כינויים, התראות ופרטי הזוגיות
          </p>
        </div>
      </div>

      {/* Demo Mode Partner Switcher */}
      {isDemoMode && (
        <section className="burgundy-surface space-y-3 rounded-[24px] p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles
                className="h-4 w-4"
                style={{ color: 'var(--burgundy-highlight)' }}
              />
              <h2 className="text-sm font-bold" style={{ color: 'var(--burgundy-text)' }}>
                מצב הדגמה מקומי (ללא Supabase)
              </h2>
            </div>
            <button
              type="button"
              onClick={resetDemo}
              className="flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              style={{
                backgroundColor: 'var(--burgundy-glass)',
                borderColor: 'var(--burgundy-glass-border)',
                color: 'var(--burgundy-muted)',
              }}
            >
              <RefreshCw className="h-3 w-3" />
              <span>איפוס</span>
            </button>
          </div>

          <p className="text-xs" style={{ color: 'var(--burgundy-muted)' }}>
            החליפו בין שני בני הזוג בלחיצה אחת כדי לבדוק מיד את שני העיצובים, הדקדוק והשאלה היומית (או פתחו שתי לשוניות בדפדפן!).
          </p>

          <div className="grid grid-cols-2 gap-2">
            {demoProfiles.map((p) => {
              const active = p.id === myProfile?.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => switchDemoPartner(p.id)}
                  className="flex items-center gap-2.5 rounded-2xl border p-2.5 text-start transition-transform active:scale-95"
                  style={{
                    backgroundColor: active
                      ? 'var(--burgundy-text)'
                      : 'var(--burgundy-glass)',
                    borderColor: active
                      ? 'var(--burgundy-text)'
                      : 'var(--burgundy-glass-border)',
                    color: active ? 'var(--accent-deep)' : 'var(--burgundy-text)',
                  }}
                >
                  {p.avatar_url && (
                    <img
                      src={p.avatar_url}
                      alt={p.display_name}
                      className="h-9 w-9 rounded-full object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold">{p.display_name}</p>
                    <p className="text-[10px] opacity-80">
                      {p.gender_role === 'her' ? 'ורוד בהיר עדין' : 'כחול בהיר עדין'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <Link
            href="/onboarding"
            className="block rounded-xl border py-2 text-center text-xs font-semibold"
            style={{
              backgroundColor: 'var(--burgundy-glass)',
              borderColor: 'var(--burgundy-glass-border)',
              color: 'var(--burgundy-text)',
            }}
          >
            צפייה במסך ההצטרפות והאונבורדינג ←
          </Link>
        </section>
      )}

      {/* Adaptive Theme Switcher */}
      <section className="surface-card space-y-3 rounded-[24px] p-4">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
          <h2 className="text-sm font-bold">סגנון עיצוב אישי</h2>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {(
            [
              {
                mode: 'her',
                title: 'ורוד בהיר עדין (Her)',
                desc: 'ורדרד-קרם רך ורומנטי',
                bg: '#FDF1F5',
                accent: '#C95B84',
              },
              {
                mode: 'him',
                title: 'כחול בהיר עדין (Him)',
                desc: 'תכלת אוורירי ונקי',
                bg: '#EEF6FC',
                accent: '#2F6F9F',
              },
            ] as const
          ).map((item) => {
            const active = themeMode === item.mode;
            return (
              <button
                key={item.mode}
                type="button"
                onClick={() => void setThemeMode(item.mode)}
                className="rounded-2xl border p-3 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                style={{
                  backgroundColor: active
                    ? 'var(--accent-soft)'
                    : 'var(--bg-surface-subtle)',
                  borderColor: active
                    ? 'var(--accent-primary)'
                    : 'var(--border-subtle)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="h-5 w-5 rounded-full border"
                    style={{ backgroundColor: item.bg, borderColor: item.accent }}
                  />
                  {active && (
                    <Check
                      className="h-4 w-4"
                      style={{ color: 'var(--accent-primary)' }}
                    />
                  )}
                </div>
                <p className="mt-2 text-xs font-bold">{item.title}</p>
                <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {item.desc}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Profile & Couple Info */}
      <form
        onSubmit={handleSaveProfile}
        className="surface-card space-y-4 rounded-[24px] p-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
            <h2 className="text-sm font-bold">הפרופיל והקשר שלנו</h2>
          </div>

          <label
            className="flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold focus-within:ring-2 focus-within:ring-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-primary)',
            }}
          >
            <Camera className="h-3.5 w-3.5" />
            <span>{g(myRole, 'שני תמונה', 'שנה תמונה')}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
          </label>
        </div>

        {couple && (
          <div
            className="flex items-center justify-between rounded-2xl border px-3.5 py-2.5"
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div>
              <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                קוד ההזמנה הזוגי שלכם
              </p>
              <p
                dir="ltr"
                translate="no"
                className="font-rounded text-base font-bold tracking-widest"
              >
                {couple.invite_code}
              </p>
            </div>
            <button
              type="button"
              aria-label="העתק קוד הזמנה"
              onClick={() => {
                void navigator.clipboard?.writeText(couple.invite_code);
                showToast('הקוד הועתק! 📋');
              }}
              className="flex h-9 w-9 items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-primary)',
              }}
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>
        )}

        <div>
          <label htmlFor="settings-display-name" className="mb-1 block text-xs font-semibold">
            השם שלך
          </label>
          <input
            id="settings-display-name"
            name="display_name"
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-2xl border px-3.5 py-2.5 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
          />
        </div>

        {/* Grammatical Gender Role Switcher */}
        <div>
          <span className="mb-1.5 block text-xs font-semibold">
            פנייה אישית באפליקציה
          </span>
          <div
            className="grid grid-cols-2 gap-1 rounded-2xl p-1"
            style={{ backgroundColor: 'var(--bg-surface-subtle)' }}
          >
            {(
              [
                { role: 'her' as const, label: 'בת זוג (לשון נקבה)' },
                { role: 'him' as const, label: 'בן זוג (לשון זכר)' },
              ]
            ).map((opt) => {
              const selected = genderRole === opt.role;
              return (
                <button
                  key={opt.role}
                  type="button"
                  onClick={() => setGenderRole(opt.role)}
                  className="rounded-xl py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                  style={{
                    backgroundColor: selected
                      ? 'var(--bg-surface)'
                      : 'transparent',
                    color: selected
                      ? 'var(--text-primary)'
                      : 'var(--text-secondary)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="settings-nickname" className="mb-1 block text-xs font-semibold">
            כינוי חיבה לחצי השני
          </label>
          <input
            id="settings-nickname"
            name="partner_nickname"
            type="text"
            required
            value={partnerNickname}
            onChange={(e) => setPartnerNickname(e.target.value)}
            className="w-full rounded-2xl border px-3.5 py-2.5 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
          />
        </div>

        <div>
          <label htmlFor="settings-start-date" className="mb-1 block text-xs font-semibold">
            תאריך תחילת הזוגיות
          </label>
          <input
            id="settings-start-date"
            name="relationship_start_date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full rounded-2xl border px-3.5 py-2.5 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] w-full rounded-2xl text-sm font-bold transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-on-primary)',
          }}
        >
          {saving ? 'שומר…' : 'שמירת שינויים'}
        </button>
      </form>

      {/* Native Web Push Card */}
      <section className="surface-card space-y-3 rounded-[24px] p-4">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
          <h2 className="text-sm font-bold">התראות Push לטלפון</h2>
        </div>

        {showIosGuide && (
          <div
            className="flex items-start gap-2.5 rounded-2xl border p-3 text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <Share className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
            <span>
              ב-iPhone (Safari 16.4+) יש ללחוץ על <strong>שתף</strong> ←{' '}
              <strong>הוסף למסך הבית</strong> ולפתוח את Barni ממסך הבית כדי להפעיל התראות.
            </span>
          </div>
        )}

        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          {!pushSupported
            ? 'הדפדפן הנוכחי אינו חושף Web Push (התקן למסך הבית בנייד).'
            : pushPermission === 'granted'
            ? 'ההתראות מאושרות במכשיר זה ✓'
            : 'קבלו התראה כשנשלח אליכם לב, פתק מצויר או מכתב חדש.'}
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleEnablePush}
            className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-2xl text-xs font-bold transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-on-primary)',
            }}
          >
            <Bell className="h-3.5 w-3.5" />
            <span>{g(myRole, 'הפעילי התראות במכשיר זה', 'הפעל התראות במכשיר זה')}</span>
          </button>

          {pushPermission === 'granted' && (
            <button
              type="button"
              onClick={handleDisablePush}
              aria-label="בטל התראות"
              className="flex h-[42px] w-[42px] items-center justify-center rounded-2xl border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <BellOff className="h-4 w-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={testingPush}
          onClick={handleTestPush}
          className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-2xl border text-xs font-semibold transition-transform active:scale-95 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          style={{
            backgroundColor: 'var(--bg-surface-subtle)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <BellRing className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
          <span>
            {testingPush
              ? 'שולח בדיקה…'
              : g(myRole, 'שלחי התראת בדיקה למכשיר זה', 'שלח התראת בדיקה למכשיר זה')}
          </span>
        </button>
      </section>

      {/* Solo Testing Helper (when waiting for partner or in dev) */}
      {(!partnerProfile || process.env.NODE_ENV !== 'production') && (
        <section className="surface-card space-y-3 rounded-[24px] p-4">
          <div className="flex items-center gap-2">
            <FlaskConical
              className="h-4 w-4"
              style={{ color: 'var(--accent-primary)' }}
            />
            <h2 className="text-sm font-bold">מצב בדיקה עצמית</h2>
          </div>

          <p
            className="text-xs leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            רוצים לבדוק את כל הפיצ׳רים לבד לפני ההזמנה? פתחו חלון גלישה בסתר (Incognito) או דפדפן נוסף עם קישור ההזמנה, והתחברו כפרטנר השני עם חשבון אימייל נוסף.
          </p>

          {couple?.invite_code && (
            <div
              className="flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="min-w-0">
                <p
                  className="text-[11px]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  קישור ישיר להצטרפות הפרטנר
                </p>
                <p
                  dir="ltr"
                  translate="no"
                  className="truncate font-rounded text-xs font-bold"
                >
                  /onboarding?invite={couple.invite_code}
                </p>
              </div>
              <button
                type="button"
                aria-label="העתק קישור הזמנה"
                onClick={() => {
                  const fullUrl = `${window.location.origin}/onboarding?invite=${couple.invite_code}`;
                  void navigator.clipboard?.writeText(fullUrl);
                  showToast('קישור ההזמנה הועתק! 📋');
                }}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-primary)',
                }}
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                const path = couple?.invite_code
                  ? `/onboarding?invite=${couple.invite_code}`
                  : '/onboarding';
                window.open(path, '_blank', 'noopener,noreferrer');
              }}
              className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-2xl px-3 text-xs font-bold transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-on-primary)',
              }}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{g(myRole, 'פתחי חלון לבדיקת פרטנר', 'פתח חלון לבדיקת פרטנר')}</span>
            </button>

            <button
              type="button"
              disabled={testingPush}
              onClick={handleTestPush}
              className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-2xl border px-3 text-xs font-semibold transition-transform active:scale-95 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <BellRing
                className="h-3.5 w-3.5"
                style={{ color: 'var(--accent-primary)' }}
              />
              <span>
                {testingPush
                  ? 'שולח…'
                  : g(myRole, 'שלחי התראת בדיקה', 'שלח התראת בדיקה')}
              </span>
            </button>
          </div>
        </section>
      )}

      {!isDemoMode && (
        <button
          type="button"
          onClick={() => void signOut()}
          className="surface-card flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[22px] text-xs font-bold text-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
        >
          <LogOut className="h-4 w-4" />
          <span>התנתקות מהחשבון</span>
        </button>
      )}
    </div>
  );
}
