import type {
  GenderRole,
  OpenWhenLetter,
  Profile,
  PushNotificationType,
} from '@/lib/data/types';

/**
 * Picks second-person phrasing addressed to the current user based on their gender_role.
 */
export function g(role: GenderRole, herText: string, himText: string): string {
  return role === 'her' ? herText : himText;
}

/**
 * Resolves the partner's grammatical gender cleanly from partnerProfile
 * (theme_mode / gender_role), or infers the opposite of myProfile if partner hasn't joined yet.
 */
export function resolvePartnerRole(
  partnerProfile?: Pick<Profile, 'gender_role' | 'theme_mode'> | null,
  myProfile?: Pick<Profile, 'gender_role' | 'theme_mode'> | null
): GenderRole {
  if (partnerProfile?.gender_role) return partnerProfile.gender_role;
  if (partnerProfile?.theme_mode) return partnerProfile.theme_mode;
  const myRole = myProfile?.gender_role ?? myProfile?.theme_mode ?? 'her';
  return myRole === 'her' ? 'him' : 'her';
}

/**
 * Picks exact third-person verb phrasing for the partner based on their GenderRole.
 */
export function partnerVerb(
  partnerRole: GenderRole,
  herForm: string,
  himForm: string
): string {
  return partnerRole === 'her' ? herForm : himForm;
}

export function getSafeNickname(
  nickname: string | null | undefined,
  partnerName?: string | null
): string {
  const trimmed = nickname?.trim();
  if (trimmed) return trimmed;
  if (partnerName?.trim()) return partnerName.trim();
  return 'החצי השני';
}

export function getNicknamePromptConfig(partnerRole: GenderRole): {
  label: string;
  placeholder: string;
  suggestions: string[];
} {
  if (partnerRole === 'him') {
    return {
      label: 'איך תקראי לו?',
      placeholder: 'אהובי',
      suggestions: ['אהובי', 'מאמי', 'חיים שלי', 'נסיך שלי'],
    };
  }
  return {
    label: 'איך תקרא לה?',
    placeholder: 'אהובתי',
    suggestions: ['אהובתי', 'מאמי', 'יפה שלי', 'חיים שלי'],
  };
}

export function formatPushMessage(
  type: PushNotificationType,
  senderNicknameForPartner: string,
  senderRole: GenderRole
): { title: string; body: string; url: string } {
  const isHer = senderRole === 'her';
  const nick = senderNicknameForPartner.trim() || (isHer ? 'אהובתך' : 'אהובך');

  switch (type) {
    case 'note':
      return {
        title: 'מיאמור 💌',
        body: `${nick} ${isHer ? 'השאירה' : 'השאיר'} לך פתק 💌`,
        url: '/',
      };
    case 'heart':
      return {
        title: 'מיאמור ❤️',
        body: `${nick} ${isHer ? 'שלחה' : 'שלח'} לך לב ❤️`,
        url: '/hearts',
      };
    case 'letter':
      return {
        title: 'מיאמור ✉️',
        body: `${nick} ${isHer ? 'כתבה' : 'כתב'} לך מכתב לרגע הנכון ✉️`,
        url: '/letters',
      };
    case 'letter_opened':
      return {
        title: 'מיאמור 💌',
        body: `${nick} ${isHer ? 'פתחה' : 'פתח'} את המכתב שלך 💌`,
        url: '/letters',
      };
    case 'daily_question':
      return {
        title: 'השאלה היומית 🔒',
        body: `${nick} כבר ${isHer ? 'ענתה' : 'ענה'} לשאלה היומית — התור שלך!`,
        url: '/',
      };
    case 'quiz':
      return {
        title: 'חידון זוגי 🎯',
        body: `${nick} ${isHer ? 'יצרה' : 'יצר'} עבורך שאלה חדשה בחידון!`,
        url: '/games',
      };
  }
}

export function isLetterLocked(
  letter: Pick<OpenWhenLetter, 'unlock_at'>
): boolean {
  if (!letter.unlock_at) return false;
  const ts = new Date(letter.unlock_at).getTime();
  return !Number.isNaN(ts) && ts > Date.now();
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatHebrewTime(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return '--:--';
  return new Intl.DateTimeFormat('he-IL', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function formatHebrewDate(dateStr: string): string {
  const date = dateStr.length === 10 ? new Date(`${dateStr}T12:00:00`) : new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat('he-IL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatRelativeTimeHe(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMin < 1) return 'ממש עכשיו';
  if (diffMin < 60) return `לפני ${diffMin} דק׳`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `לפני ${diffHrs} שע׳`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays === 1) return 'אתמול';
  return `לפני ${diffDays} ימים`;
}

export function translateAuthErrorHe(err: unknown): string {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
      ? err
      : '';
  const msg = raw.toLowerCase();

  if (msg.includes('invalid login credentials')) {
    return 'האימייל או הסיסמה אינם נכונים.';
  }
  if (msg.includes('email not confirmed')) {
    return 'יש לאשר את כתובת האימייל דרך הקישור שנשלח לתיבת המייל לפני הכניסה.';
  }
  if (msg.includes('user already registered')) {
    return 'כתובת האימייל הזו כבר רשומה — אפשר לעבור ללשונית התחברות.';
  }
  if (msg.includes('password should be at least')) {
    return 'הסיסמה חייבת להכיל לפחות 6 תווים.';
  }
  if (msg.includes('invalid email') || msg.includes('unable to validate email')) {
    return 'כתובת האימייל אינה תקינה.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'בוצעו יותר מדי ניסיונות כרגע — המתינו דקה ונסו שוב.';
  }
  if (msg.includes('invalid_invite_code')) {
    return 'קוד ההזמנה לא נמצא — בדקו שהוא בן 6 תווים בדיוק.';
  }
  if (msg.includes('couple_full')) {
    return 'הקוד הזה כבר משויך לזוג פעיל (מקסימום 2 בני זוג).';
  }
  if (msg.includes('creator_not_ready')) {
    return 'החצי השני עדיין מסיים את ההרשמה — נסו שוב בעוד רגע.';
  }
  return raw || 'אירעה שגיאה בלתי צפויה, נסו שוב.';
}
