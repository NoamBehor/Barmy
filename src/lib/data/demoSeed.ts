import { getDailyQuestionForDate } from '@/lib/content/hebrewDecks';
import type { DemoState } from '@/lib/data/types';
import { getTodayIsoDate } from '@/lib/hebrew';

function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const DEMO_HER_AVATAR = svgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
  <defs>
    <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F7D6D0"/>
      <stop offset="100%" stop-color="#C83A32"/>
    </linearGradient>
  </defs>
  <rect width="160" height="160" fill="url(#g1)"/>
  <circle cx="80" cy="64" r="28" fill="#FFF7F5" opacity="0.92"/>
  <path d="M36 146c6-26 24-38 44-38s38 12 44 38" fill="#FFF7F5" opacity="0.92"/>
  <text x="80" y="73" text-anchor="middle" font-size="26" font-family="sans-serif" fill="#7A1D24">נ</text>
</svg>
`);

export const DEMO_HIM_AVATAR = svgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
  <defs>
    <linearGradient id="g2" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#4A1219"/>
      <stop offset="100%" stop-color="#1D1518"/>
    </linearGradient>
  </defs>
  <rect width="160" height="160" fill="url(#g2)"/>
  <circle cx="80" cy="64" r="28" fill="#FAF4F2" opacity="0.9"/>
  <path d="M36 146c6-26 24-38 44-38s38 12 44 38" fill="#FAF4F2" opacity="0.9"/>
  <text x="80" y="73" text-anchor="middle" font-size="26" font-family="sans-serif" fill="#4A1219">ד</text>
</svg>
`);

const DEMO_DRAWING_NOTE = svgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 280">
  <rect width="420" height="280" fill="#FBF5EC"/>
  <path d="M0 40 H420 M0 80 H420 M0 120 H420 M0 160 H420 M0 200 H420 M0 240 H420" stroke="#EFE2D1" stroke-width="1"/>
  <path d="M210 175 C180 148 135 126 135 88 C135 66 153 50 174 50 C190 50 203 60 210 73 C217 60 230 50 246 50 C267 50 285 66 285 88 C285 126 240 148 210 175 Z" fill="none" stroke="#C83A32" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M105 215 Q210 198 315 218" fill="none" stroke="#4A1219" stroke-width="3.5" stroke-linecap="round" opacity="0.75"/>
  <text x="210" y="246" text-anchor="middle" font-size="20" font-family="serif" fill="#4A1219">חושב עלייך כל היום ♥</text>
</svg>
`);

const POLAROID_SUNSET = svgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 420">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3C162F"/>
      <stop offset="52%" stop-color="#B84B4A"/>
      <stop offset="100%" stop-color="#F6B885"/>
    </linearGradient>
  </defs>
  <rect width="400" height="420" fill="url(#sky)"/>
  <circle cx="200" cy="245" r="56" fill="#FFE6B8" opacity="0.9"/>
  <path d="M0 295 Q110 270 220 295 T400 290 L400 420 L0 420 Z" fill="#2A101B" opacity="0.88"/>
  <path d="M0 325 Q130 305 260 330 T400 320 L400 420 L0 420 Z" fill="#18090F"/>
</svg>
`);

const POLAROID_ITALY = svgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 420">
  <defs>
    <linearGradient id="sea" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FCE3D2"/>
      <stop offset="55%" stop-color="#D97A6C"/>
      <stop offset="100%" stop-color="#4A1219"/>
    </linearGradient>
  </defs>
  <rect width="400" height="420" fill="url(#sea)"/>
  <circle cx="110" cy="115" r="38" fill="#FFF3D6" opacity="0.85"/>
  <path d="M40 310 C120 260 280 260 360 310 L400 420 L0 420 Z" fill="#2B0E14" opacity="0.85"/>
  <circle cx="200" cy="220" r="14" fill="#FAF4F2" opacity="0.6"/>
</svg>
`);

const POLAROID_ANNIVERSARY = svgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 420">
  <defs>
    <linearGradient id="wine" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#5E1822"/>
      <stop offset="100%" stop-color="#1E080B"/>
    </linearGradient>
  </defs>
  <rect width="400" height="420" fill="url(#wine)"/>
  <circle cx="200" cy="185" r="78" fill="#E8B8A3" opacity="0.16"/>
  <path d="M200 245 C160 212 120 185 120 144 C120 120 140 102 163 102 C180 102 194 112 200 126 C206 112 220 102 237 102 C260 102 280 120 280 144 C280 185 240 212 200 245 Z" fill="#E87A72"/>
  <text x="200" y="318" text-anchor="middle" font-size="28" font-family="serif" fill="#FAF4F2">365 ימים</text>
</svg>
`);

function daysAgoIso(days: number): string {
  const d = new Date(Date.now() - days * 86400000);
  return d.toISOString().slice(0, 10);
}

function daysFromNowIso(days: number): string {
  const d = new Date(Date.now() + days * 86400000);
  return d.toISOString().slice(0, 10);
}

export function createInitialDemoState(): DemoState {
  const today = getTodayIsoDate();
  const todayQ = getDailyQuestionForDate(today);
  const nowIso = new Date(Date.now() - 18 * 60000).toISOString();

  return {
    activeUserId: 'demo-noa',
    couple: {
      id: 'demo-couple-1',
      invite_code: 'LOVE26',
      relationship_start_date: daysAgoIso(407),
      created_at: daysAgoIso(407),
    },
    profiles: [
      {
        id: 'demo-noa',
        couple_id: 'demo-couple-1',
        display_name: 'נועה',
        avatar_url: DEMO_HER_AVATAR,
        gender_role: 'her',
        theme_mode: 'her',
        partner_nickname: 'אהובי',
        last_lat: 32.0853,
        last_lng: 34.7818,
        last_city: 'תל אביב',
        last_location_at: new Date(Date.now() - 42 * 60000).toISOString(),
        onboarding_completed: true,
      },
      {
        id: 'demo-daniel',
        couple_id: 'demo-couple-1',
        display_name: 'דניאל',
        avatar_url: DEMO_HIM_AVATAR,
        gender_role: 'him',
        theme_mode: 'him',
        partner_nickname: 'יפה שלי',
        last_lat: 32.1624,
        last_lng: 34.8447,
        last_city: 'הרצליה',
        last_location_at: new Date(Date.now() - 25 * 60000).toISOString(),
        onboarding_completed: true,
      },
    ],
    dailyAnswers: [
      {
        id: 'dqa-demo-1',
        couple_id: 'demo-couple-1',
        question_id: todayQ.id,
        question_sort_order: todayQ.sort_order,
        question_date: today,
        user_id: 'demo-daniel',
        answer_text:
          'הרגע שהכנת לנו קפה בבוקר ורקדת במטבח עם השיר האהוב עלינו — לא יכולתי להפסיק לחייך.',
        created_at: new Date(Date.now() - 35 * 60000).toISOString(),
      },
    ],
    notes: [
      {
        id: 'note-demo-1',
        couple_id: 'demo-couple-1',
        author_id: 'demo-daniel',
        note_type: 'drawing',
        image_path: 'demo-drawing-1',
        image_url: DEMO_DRAWING_NOTE,
        caption: 'שיהיה לך יום קסום, אהובה ❤️',
        created_at: nowIso,
      },
    ],
    dailyHeartsByUser: {
      'demo-noa': { date: today, count: 14 },
      'demo-daniel': { date: today, count: 19 },
    },
    letters: [
      {
        id: 'letter-demo-1',
        couple_id: 'demo-couple-1',
        author_id: 'demo-daniel',
        recipient_id: 'demo-noa',
        title: 'למקרה שהיה לך יום קשה',
        body: 'אהובה שלי, אם פתחת את המכתב הזה כנראה שמשהו היום עייף אותך. קחי נשימה עמוקה, תזכרי כמה את חזקה ומדהימה, ותדעי שאני מחכה לך עם חיבוק ארוך, כוס תה חמה וכל הסבלנות שבעולם. תמיד בצד שלך.',
        unlock_at: null,
        is_opened: false,
        opened_at: null,
        created_at: daysAgoIso(12),
      },
      {
        id: 'letter-demo-2',
        couple_id: 'demo-couple-1',
        author_id: 'demo-daniel',
        recipient_id: 'demo-noa',
        title: 'ליום ההולדת הבא שלך 🎂',
        body: 'מזל טוב יפה שלי! תזכרי שזו רק ההתחלה של כל החלומות שלנו יחד.',
        unlock_at: `${daysFromNowIso(14)}T00:00:00.000Z`,
        is_opened: false,
        opened_at: null,
        created_at: daysAgoIso(5),
      },
      {
        id: 'letter-demo-3',
        couple_id: 'demo-couple-1',
        author_id: 'demo-noa',
        recipient_id: 'demo-daniel',
        title: 'למקרה שאתה מתגעגע בדרך לעבודה',
        body: 'אהובי, רק רציתי להזכיר לך שאתה האדם הכי טוב שקרה לי. סופר את הדקות עד שנתראה בערב!',
        unlock_at: null,
        is_opened: true,
        opened_at: daysAgoIso(3),
        created_at: daysAgoIso(20),
      },
    ],
    journal: [
      {
        id: 'journal-demo-3',
        couple_id: 'demo-couple-1',
        author_id: 'demo-noa',
        title: 'יום השנה הראשון שלנו',
        caption: 'שנה שלמה של צחוקים, חיבוקים ואהבה שרק גדלה בכל יום.',
        photo_path: 'demo-anniversary',
        photo_url: POLAROID_ANNIVERSARY,
        memory_date: daysAgoIso(42),
        is_milestone: true,
        milestone_label: 'שנה ביחד',
        rotation_deg: -1.8,
        created_at: daysAgoIso(42),
      },
      {
        id: 'journal-demo-2',
        couple_id: 'demo-couple-1',
        author_id: 'demo-daniel',
        title: 'שקיעה בים בהרצליה',
        caption: 'שני כיסאות חוף, אבטיח קר ושיחה שנמשכה עד הכוכבים.',
        photo_path: 'demo-sunset',
        photo_url: POLAROID_SUNSET,
        memory_date: daysAgoIso(110),
        is_milestone: false,
        milestone_label: null,
        rotation_deg: 1.5,
        created_at: daysAgoIso(110),
      },
      {
        id: 'journal-demo-1',
        couple_id: 'demo-couple-1',
        author_id: 'demo-noa',
        title: 'החופשה הראשונה שלנו',
        caption: 'הבוקר הראשון מול הים כשהחלטנו שזה לתמיד.',
        photo_path: 'demo-italy',
        photo_url: POLAROID_ITALY,
        memory_date: daysAgoIso(260),
        is_milestone: true,
        milestone_label: 'הטיול הראשון',
        rotation_deg: -1.2,
        created_at: daysAgoIso(260),
      },
    ],
    quizQuestions: [
      {
        id: 'quiz-demo-1',
        couple_id: 'demo-couple-1',
        author_id: 'demo-daniel',
        question_text: 'מה ההזמנה הקבועה שלי כשאנחנו יוצאים לדייט של קפה בבוקר?',
        options: ['אספרסו כפול', 'קפוצ׳ינו שיבולת שועל', 'אייס אמריקנו', 'תה ירוק עם נענע'],
        correct_index: 1,
        partner_answer_index: null,
        answered_by: null,
        answered_at: null,
        created_at: daysAgoIso(2),
      },
      {
        id: 'quiz-demo-2',
        couple_id: 'demo-couple-1',
        author_id: 'demo-noa',
        question_text: 'איזה סרט אני יכולה לראות שוב ושוב בלי שיימאס?',
        options: ['יומני הנסיכה', 'על זמן', 'לה לה לנד', 'נוטינג היל'],
        correct_index: 2,
        partner_answer_index: 2,
        answered_by: 'demo-daniel',
        answered_at: daysAgoIso(1),
        created_at: daysAgoIso(4),
      },
    ],
    thisOrThatVotes: [
      {
        id: 'tot-demo-1',
        couple_id: 'demo-couple-1',
        prompt_key: 'morning-coffee-night-wine',
        user_id: 'demo-daniel',
        choice: 'a',
        created_at: daysAgoIso(1),
      },
      {
        id: 'tot-demo-2',
        couple_id: 'demo-couple-1',
        prompt_key: 'cook-together-chef-restaurant',
        user_id: 'demo-daniel',
        choice: 'a',
        created_at: daysAgoIso(1),
      },
    ],
    truthOrDareHistory: [
      {
        id: 'tod-demo-1',
        couple_id: 'demo-couple-1',
        picker_id: 'demo-daniel',
        mode: 'truth',
        prompt_text: 'מתי בדיוק הבנת שאת מתאהבת בי?',
        completed: true,
        created_at: daysAgoIso(2),
      },
    ],
  };
}
