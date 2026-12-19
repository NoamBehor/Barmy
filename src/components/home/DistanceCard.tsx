'use client';

import React, { useMemo, useState } from 'react';
import { Loader2, MapPin, Navigation } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { calculateDistanceKm, formatDistanceHe } from '@/lib/distance';
import {
  formatHebrewTime,
  g,
  getSafeNickname,
} from '@/lib/hebrew';

interface MapPoint {
  x: number;
  y: number;
}

/**
 * Projects two lat/lng points into a 360x156 SVG viewport while preserving
 * compass direction (east/west & north/south) and keeping pins cleanly separated.
 */
function projectCouplePins(
  myLat: number | null | undefined,
  myLng: number | null | undefined,
  partnerLat: number | null | undefined,
  partnerLng: number | null | undefined
): { myPoint: MapPoint; partnerPoint: MapPoint } {
  if (
    myLat == null ||
    myLng == null ||
    partnerLat == null ||
    partnerLng == null
  ) {
    return {
      myPoint: { x: 256, y: 98 },
      partnerPoint: { x: 104, y: 58 },
    };
  }

  const dLat = partnerLat - myLat;
  const dLng = partnerLng - myLng;
  const mag = Math.hypot(dLat, dLng);

  if (mag < 0.0002) {
    // Almost same spot — show pins cozily side by side
    return {
      myPoint: { x: 196, y: 80 },
      partnerPoint: { x: 164, y: 74 },
    };
  }

  // Normalize vector to fit comfortably within map bounds (x: 68..292, y: 42..116)
  const ux = dLng / mag;
  const uy = -dLat / mag; // SVG y increases downward (north = negative y)
  const spreadX = 90;
  const spreadY = 34;

  return {
    myPoint: {
      x: Math.round(180 - ux * spreadX),
      y: Math.round(78 - uy * spreadY),
    },
    partnerPoint: {
      x: Math.round(180 + ux * spreadX),
      y: Math.round(78 + uy * spreadY),
    },
  };
}

export function DistanceCard() {
  const { myProfile, partnerProfile, checkInLocation, showToast } = useApp();
  const [locating, setLocating] = useState(false);

  const myRole = myProfile?.gender_role ?? 'her';
  const nickname = getSafeNickname(
    myProfile?.partner_nickname,
    partnerProfile?.display_name
  );

  const hasBothCoords =
    myProfile?.last_lat != null &&
    myProfile?.last_lng != null &&
    partnerProfile?.last_lat != null &&
    partnerProfile?.last_lng != null;

  const distanceKm = hasBothCoords
    ? calculateDistanceKm(
        myProfile!.last_lat!,
        myProfile!.last_lng!,
        partnerProfile!.last_lat!,
        partnerProfile!.last_lng!
      )
    : null;

  const { myPoint, partnerPoint } = useMemo(
    () =>
      projectCouplePins(
        myProfile?.last_lat,
        myProfile?.last_lng,
        partnerProfile?.last_lat,
        partnerProfile?.last_lng
      ),
    [
      myProfile?.last_lat,
      myProfile?.last_lng,
      partnerProfile?.last_lat,
      partnerProfile?.last_lng,
    ]
  );

  const midX = Math.round((myPoint.x + partnerPoint.x) / 2);
  const midY = Math.round((myPoint.y + partnerPoint.y) / 2 - 22);

  async function handleOneTimeCheckIn() {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      showToast('הדפדפן אינו תומך בשירותי מיקום');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          let city: string | null = null;
          try {
            const res = await fetch(
              `/api/geocode/reverse?lat=${lat}&lng=${lng}`
            );
            if (res.ok) {
              const json = (await res.json()) as { city?: string | null };
              city = json.city ?? null;
            }
          } catch {
            // Keep null city if reverse geocode fails
          }

          await checkInLocation(lat, lng, city);
          showToast(
            city ? `המיקום עודכן: ${city} 📍` : 'המיקום עודכן בהצלחה 📍'
          );
        } catch {
          showToast('לא הצלחנו לשמור את המיקום כרגע');
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        showToast('לא ניתנה הרשאה למיקום חד-פעמי בדפדפן');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }

  const myInitial = (myProfile?.display_name || 'א').slice(0, 1);
  const partnerInitial = (
    partnerProfile?.display_name ||
    nickname ||
    'ב'
  ).slice(0, 1);

  return (
    <section className="surface-card space-y-3 rounded-[26px] p-4">
      {/* Header + Prominent CTA */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-primary)',
            }}
          >
            <Navigation className="h-4.5 w-4.5" />
          </div>
          <div>
            <p
              className="text-xs font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              המרחק בינינו עכשיו
            </p>
            <p
              className="font-rounded text-lg font-bold leading-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              {formatDistanceHe(distanceKm)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOneTimeCheckIn}
          disabled={locating}
          className="flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold shadow-sm transition-transform active:scale-95 disabled:opacity-60"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-on-primary)',
          }}
        >
          {locating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <MapPin className="h-3.5 w-3.5" />
          )}
          <span>{g(myRole, 'עדכני מיקום עכשיו', 'עדכן מיקום עכשיו')}</span>
        </button>
      </div>

      {/* Zero-API-Key Styled Mini Pin Map */}
      <div
        className="relative overflow-hidden rounded-[20px] border"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface-subtle)',
        }}
      >
        <svg
          viewBox="0 0 360 156"
          className="block h-[156px] w-full"
          role="img"
          aria-label="מפת מיקום זוגית"
        >
          {/* Subtle cartographic grid */}
          <g stroke="var(--border-subtle)" strokeWidth="1" opacity="0.75">
            <line x1="0" y1="39" x2="360" y2="39" />
            <line x1="0" y1="78" x2="360" y2="78" />
            <line x1="0" y1="117" x2="360" y2="117" />
            <line x1="72" y1="0" x2="72" y2="156" />
            <line x1="144" y1="0" x2="144" y2="156" />
            <line x1="216" y1="0" x2="216" y2="156" />
            <line x1="288" y1="0" x2="288" y2="156" />
          </g>

          {/* Soft topographic contour curves */}
          <path
            d="M-10,126 Q95,94 185,116 T370,88"
            fill="none"
            stroke="var(--border-strong)"
            strokeWidth="1.2"
            opacity="0.45"
          />
          <path
            d="M-10,48 Q125,22 230,44 T370,28"
            fill="none"
            stroke="var(--border-strong)"
            strokeWidth="1.2"
            opacity="0.35"
          />

          {/* Connecting route arc */}
          <path
            d={`M ${myPoint.x} ${myPoint.y} Q ${midX} ${midY} ${partnerPoint.x} ${partnerPoint.y}`}
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth="2.2"
            strokeDasharray="5 5"
            strokeLinecap="round"
            opacity="0.85"
          />

          {/* Distance badge along arc */}
          <g transform={`translate(${midX}, ${Math.max(22, midY + 4)})`}>
            <rect
              x="-38"
              y="-11"
              width="76"
              height="22"
              rx="11"
              fill="var(--bg-surface)"
              stroke="var(--border-subtle)"
              strokeWidth="1"
            />
            <text
              x="0"
              y="4"
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="700"
              fill="var(--accent-primary)"
            >
              {distanceKm !== null
                ? distanceKm < 0.8
                  ? 'קרובים 💕'
                  : `${distanceKm.toFixed(1)} ק"מ`
                : 'ללא מרחק'}
            </text>
          </g>

          {/* Partner Pin */}
          <g transform={`translate(${partnerPoint.x}, ${partnerPoint.y})`}>
            <circle
              r="20"
              fill="var(--accent-deep)"
              opacity="0.18"
            />
            <circle
              r="13"
              fill="var(--accent-deep)"
              stroke="var(--bg-surface)"
              strokeWidth="2.5"
            />
            <text
              x="0"
              y="4.5"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#FAF4F2"
            >
              {partnerInitial}
            </text>
          </g>

          {/* My Pin */}
          <g transform={`translate(${myPoint.x}, ${myPoint.y})`}>
            <circle
              r="20"
              fill="var(--accent-primary)"
              opacity="0.20"
            />
            <circle
              r="13"
              fill="var(--accent-primary)"
              stroke="var(--bg-surface)"
              strokeWidth="2.5"
            />
            <text
              x="0"
              y="4.5"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#FFFFFF"
            >
              {myInitial}
            </text>
          </g>
        </svg>

        {/* Compass tag */}
        <span
          className="pointer-events-none absolute top-2 start-2.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          N ↑
        </span>
      </div>

      {/* Both Partners' Cities & Exact HH:MM Timestamps */}
      <div className="grid grid-cols-2 gap-2.5">
        <div
          className="rounded-2xl border px-3 py-2.5"
          style={{
            backgroundColor: 'var(--bg-surface-subtle)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            />
            <span className="truncate text-xs font-bold">
              {myProfile?.display_name || 'אני'}
            </span>
          </div>
          <p
            className="mt-1 truncate text-xs font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {myProfile?.last_city || 'טרם עודכן'}
          </p>
          <p
            className="mt-0.5 tabular-nums text-[11px]"
            style={{ color: 'var(--text-secondary)' }}
          >
            {myProfile?.last_location_at
              ? `עודכן ב-${formatHebrewTime(myProfile.last_location_at)}`
              : 'ממתין ללחיצה'}
          </p>
        </div>

        <div
          className="rounded-2xl border px-3 py-2.5"
          style={{
            backgroundColor: 'var(--bg-surface-subtle)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: 'var(--accent-deep)' }}
            />
            <span className="truncate text-xs font-bold">{nickname}</span>
          </div>
          <p
            className="mt-1 truncate text-xs font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {partnerProfile?.last_city || 'טרם עודכן'}
          </p>
          <p
            className="mt-0.5 tabular-nums text-[11px]"
            style={{ color: 'var(--text-secondary)' }}
          >
            {partnerProfile?.last_location_at
              ? `עודכן ב-${formatHebrewTime(partnerProfile.last_location_at)}`
              : 'ממתין לצ׳ק-אין'}
          </p>
        </div>
      </div>

      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
        צ׳ק-אין חד-פעמי בלחיצה בלבד — ללא מעקב GPS ברקע.
      </p>
    </section>
  );
}
