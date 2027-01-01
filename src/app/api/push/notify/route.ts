import { NextRequest, NextResponse } from 'next/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import webpush from 'web-push';
import type { GenderRole, PushNotificationType } from '@/lib/data/types';
import { formatPushMessage } from '@/lib/hebrew';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const ALLOWED_PUSH_TYPES: ReadonlySet<PushNotificationType> = new Set([
  'note',
  'heart',
  'letter',
  'letter_opened',
  'daily_question',
  'quiz',
]);

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY?.trim();
  const vapidSubject = process.env.VAPID_SUBJECT?.trim() || 'mailto:hello@barni.app';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!isSupabaseConfigured() || !vapidPublic || !vapidPrivate || !serviceRoleKey) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await req.json()) as {
      type?: PushNotificationType;
      url?: string;
    };

    const rawType = body.type;
    const type: PushNotificationType =
      rawType && ALLOWED_PUSH_TYPES.has(rawType) ? rawType : 'note';
    const safeUrl =
      typeof body.url === 'string' &&
      body.url.startsWith('/') &&
      !body.url.startsWith('//') &&
      !body.url.startsWith('/\\')
        ? body.url
        : undefined;

    const admin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      serviceRoleKey,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );

    const { data: callerProfile } = await admin
      .from('profiles')
      .select('id, couple_id, display_name, gender_role')
      .eq('id', user.id)
      .maybeSingle();

    if (!callerProfile?.couple_id) {
      return NextResponse.json({ ok: true, sent: 0 });
    }

    const { data: partnerProfile } = await admin
      .from('profiles')
      .select('id, partner_nickname')
      .eq('couple_id', callerProfile.couple_id)
      .neq('id', callerProfile.id)
      .maybeSingle();

    if (!partnerProfile) {
      return NextResponse.json({ ok: true, sent: 0 });
    }

    // Throttle heart pushes to at most once every 60 seconds
    if (type === 'heart') {
      const today = new Date().toISOString().slice(0, 10);
      const { data: heartRow } = await admin
        .from('heart_daily_counts')
        .select('id, last_push_at')
        .eq('couple_id', callerProfile.couple_id)
        .eq('sender_id', callerProfile.id)
        .eq('heart_date', today)
        .maybeSingle();

      if (heartRow?.last_push_at) {
        const elapsed = Date.now() - new Date(heartRow.last_push_at).getTime();
        if (elapsed < 60_000) {
          return NextResponse.json({ ok: true, throttled: true });
        }
      }

      const nowIso = new Date().toISOString();
      if (heartRow?.id) {
        await admin
          .from('heart_daily_counts')
          .update({ last_push_at: nowIso })
          .eq('id', heartRow.id);
      } else {
        await admin.from('heart_daily_counts').upsert(
          {
            couple_id: callerProfile.couple_id,
            sender_id: callerProfile.id,
            heart_date: today,
            count: 0,
            last_push_at: nowIso,
          },
          { onConflict: 'couple_id,sender_id,heart_date' }
        );
      }
    }

    const { data: subs } = await admin
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth')
      .eq('user_id', partnerProfile.id);

    if (!subs || subs.length === 0) {
      return NextResponse.json({ ok: true, sent: 0 });
    }

    webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

    const senderRole = (callerProfile.gender_role as GenderRole) || 'her';
    const senderNicknameForPartner =
      partnerProfile.partner_nickname ||
      callerProfile.display_name ||
      (senderRole === 'her' ? 'אהובתך' : 'אהובך');
    const message = formatPushMessage(
      type,
      senderNicknameForPartner,
      senderRole
    );

    const payload = JSON.stringify({
      title: message.title,
      body: message.body,
      url: safeUrl || message.url,
      tag: `barni-${type}`,
      timestamp: Date.now(),
    });

    let sent = 0;
    const staleIds: string[] = [];

    await Promise.all(
      subs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            payload
          );
          sent += 1;
        } catch (err: unknown) {
          const statusCode =
            typeof err === 'object' && err !== null && 'statusCode' in err
              ? (err as { statusCode?: number }).statusCode
              : undefined;
          if (statusCode === 404 || statusCode === 410) {
            staleIds.push(sub.id);
          }
        }
      })
    );

    if (staleIds.length > 0) {
      await admin.from('push_subscriptions').delete().in('id', staleIds);
    }

    return NextResponse.json({ ok: true, sent });
  } catch {
    return NextResponse.json({ error: 'Push failed' }, { status: 500 });
  }
}
