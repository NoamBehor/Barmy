import { NextRequest, NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    } catch {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  const latStr = req.nextUrl.searchParams.get('lat');
  const lngStr = req.nextUrl.searchParams.get('lng');

  const lat = Number(latStr);
  const lng = Number(lngStr);

  if (
    !latStr ||
    !lngStr ||
    Number.isNaN(lat) ||
    Number.isNaN(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return NextResponse.json({ error: 'Invalid coordinates' }, { status: 400 });
  }

  try {
    const nominatimUrl = new URL('https://nominatim.openstreetmap.org/reverse');
    nominatimUrl.searchParams.set('format', 'jsonv2');
    nominatimUrl.searchParams.set('lat', lat.toFixed(6));
    nominatimUrl.searchParams.set('lon', lng.toFixed(6));
    nominatimUrl.searchParams.set('accept-language', 'he');
    nominatimUrl.searchParams.set('zoom', '12');

    const res = await fetch(nominatimUrl.toString(), {
      headers: {
        'User-Agent': 'MiAmorCouplesPWA/1.0 (https://miamor.app)',
      },
      signal: AbortSignal.timeout(6000),
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      return NextResponse.json({ city: null });
    }

    const data = (await res.json()) as {
      address?: {
        city?: string;
        town?: string;
        village?: string;
        municipality?: string;
        suburb?: string;
        state?: string;
      };
    };

    const addr = data.address;
    const city =
      addr?.city ||
      addr?.town ||
      addr?.village ||
      addr?.municipality ||
      addr?.suburb ||
      addr?.state ||
      null;

    return NextResponse.json({ city });
  } catch {
    return NextResponse.json({ city: null });
  }
}
