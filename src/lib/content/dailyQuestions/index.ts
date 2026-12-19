import type {
  DailyQuestionCategory,
  DeckCategory,
  GenderRole,
} from '@/lib/data/types';
import { DEEP_NEW_QUESTIONS } from './deep';
import { MIXED_NEW_QUESTIONS } from './mixed';
import { PLAYFUL_NEW_QUESTIONS } from './playful';
import { ROMANTIC_NEW_QUESTIONS } from './romantic';

export interface GenderedDailyQuestion {
  id: string;
  sort_order: number;
  category: DailyQuestionCategory;
  question_he: string;
  question_her: string;
  question_him: string;
}

/**
 * Original 21 seeded questions (sort_order 1..21) preserved verbatim so any
 * existing daily_question_answers rows in Supabase stay properly linked.
 */
const EXISTING_DAILY_QUESTIONS: GenderedDailyQuestion[] = [
  {
    id: 'dq-01',
    sort_order: 1,
    category: 'romantic',
    question_he: 'מה הרגע הקטן מהשבוע האחרון שהכי גרם לך לחייך בגללי?',
    question_her: 'מה הרגע הקטן מהשבוע האחרון שהכי גרם לך לחייך בגללי?',
    question_him: 'מה הרגע הקטן מהשבוע האחרון שהכי גרם לך לחייך בגללי?',
  },
  {
    id: 'dq-02',
    sort_order: 2,
    category: 'romantic',
    question_he: 'איזה דייט חלומי עוד לא עשינו ביחד והיית רוצה שנתכנן החודש?',
    question_her: 'איזה דייט חלומי עוד לא עשינו ביחד והיית רוצה שנתכנן החודש?',
    question_him: 'איזה דייט חלומי עוד לא עשינו ביחד והיית רוצה שנתכנן החודש?',
  },
  {
    id: 'dq-03',
    sort_order: 3,
    category: 'romantic',
    question_he: 'איזה שיר תמיד יזכיר לך אותנו?',
    question_her: 'איזה שיר תמיד יזכיר לך אותנו?',
    question_him: 'איזה שיר תמיד יזכיר לך אותנו?',
  },
  {
    id: 'dq-04',
    sort_order: 4,
    category: 'romantic',
    question_he: 'אם היית יכול להקפיא רגע אחד שלנו מהשנה האחרונה, איזה רגע זה היה?',
    question_her: 'אם היית יכולה להקפיא רגע אחד שלנו מהשנה האחרונה, איזה רגע זה היה?',
    question_him: 'אם היית יכול להקפיא רגע אחד שלנו מהשנה האחרונה, איזה רגע זה היה?',
  },
  {
    id: 'dq-05',
    sort_order: 5,
    category: 'romantic',
    question_he: 'מה הדבר הכי רומנטי בעינייך שאפשר לעשות ביום רגיל לגמרי?',
    question_her: 'מה הדבר הכי רומנטי בעינייך שאפשר לעשות ביום רגיל לגמרי?',
    question_him: 'מה הדבר הכי רומנטי בעיניך שאפשר לעשות ביום רגיל לגמרי?',
  },
  {
    id: 'dq-06',
    sort_order: 6,
    category: 'romantic',
    question_he: 'איפה בעולם היית רוצה שנתעורר ביחד ביום השנה הבא שלנו?',
    question_her: 'איפה בעולם היית רוצה שנתעורר ביחד ביום השנה הבא שלנו?',
    question_him: 'איפה בעולם היית רוצה שנתעורר ביחד ביום השנה הבא שלנו?',
  },
  {
    id: 'dq-07',
    sort_order: 7,
    category: 'romantic',
    question_he: 'מה הריח או הטעם שהכי מזכיר לך את תחילת הקשר שלנו?',
    question_her: 'מה הריח או הטעם שהכי מזכיר לך את תחילת הקשר שלנו?',
    question_him: 'מה הריח או הטעם שהכי מזכיר לך את תחילת הקשר שלנו?',
  },
  {
    id: 'dq-08',
    sort_order: 8,
    category: 'deep',
    question_he: 'מה הדבר שהכי מרגיע אותך כשאנחנו מתחבקים בסוף יום ארוך?',
    question_her: 'מה הדבר שהכי מרגיע אותך כשאנחנו מתחבקים בסוף יום ארוך?',
    question_him: 'מה הדבר שהכי מרגיע אותך כשאנחנו מתחבקים בסוף יום ארוך?',
  },
  {
    id: 'dq-09',
    sort_order: 9,
    category: 'deep',
    question_he: 'מה המחמאה הכי טובה שקיבלת ממני אי פעם?',
    question_her: 'מה המחמאה הכי טובה שקיבלת ממני אי פעם?',
    question_him: 'מה המחמאה הכי טובה שקיבלת ממני אי פעם?',
  },
  {
    id: 'dq-10',
    sort_order: 10,
    category: 'deep',
    question_he: 'איזו תכונה שלי הכי מפתיעה אותך לטובה גם היום?',
    question_her: 'איזו תכונה שלי הכי מפתיעה אותך לטובה גם היום?',
    question_him: 'איזו תכונה שלי הכי מפתיעה אותך לטובה גם היום?',
  },
  {
    id: 'dq-11',
    sort_order: 11,
    category: 'deep',
    question_he: 'מתי בפעם האחרונה הרגשת שאני ממש מבינה אותך בלי מילים?',
    question_her: 'מתי בפעם האחרונה הרגשת שאני ממש מבין אותך בלי מילים?',
    question_him: 'מתי בפעם האחרונה הרגשת שאני ממש מבינה אותך בלי מילים?',
  },
  {
    id: 'dq-12',
    sort_order: 12,
    category: 'deep',
    question_he: 'מה החלום המשותף שלנו שהכי מרגש אותך לחשוב עליו?',
    question_her: 'מה החלום המשותף שלנו שהכי מרגש אותך לחשוב עליו?',
    question_him: 'מה החלום המשותף שלנו שהכי מרגש אותך לחשוב עליו?',
  },
  {
    id: 'dq-13',
    sort_order: 13,
    category: 'deep',
    question_he: 'במה את מרגישה שצמחתי או השתניתי לטובה מאז שאנחנו יחד?',
    question_her: 'במה את מרגישה שצמחתי או השתניתי לטובה מאז שאנחנו יחד?',
    question_him: 'במה אתה מרגיש שצמחתי או השתניתי לטובה מאז שאנחנו יחד?',
  },
  {
    id: 'dq-14',
    sort_order: 14,
    category: 'deep',
    question_he: 'מה עוזר לך להרגיש הכי בטוחה ואהובה כשאנחנו מתווכחים?',
    question_her: 'מה עוזר לך להרגיש הכי בטוחה ואהובה כשאנחנו מתווכחים?',
    question_him: 'מה עוזר לך להרגיש הכי בטוח ואהוב כשאנחנו מתווכחים?',
  },
  {
    id: 'dq-15',
    sort_order: 15,
    category: 'playful',
    question_he: 'אם היינו יכולים לטוס מחר בבוקר ל-48 שעות, לאן היינו ממריאים?',
    question_her: 'אם היינו יכולים לטוס מחר בבוקר ל-48 שעות, לאן היינו ממריאים?',
    question_him: 'אם היינו יכולים לטוס מחר בבוקר ל-48 שעות, לאן היינו ממריאים?',
  },
  {
    id: 'dq-16',
    sort_order: 16,
    category: 'playful',
    question_he: 'מה ההרגל הכי מצחיק או חמוד שלי שרק את מכירה?',
    question_her: 'מה ההרגל הכי מצחיק או חמוד שלי שרק את מכירה?',
    question_him: 'מה ההרגל הכי מצחיק או חמוד שלי שרק אתה מכיר?',
  },
  {
    id: 'dq-17',
    sort_order: 17,
    category: 'playful',
    question_he: 'איזו סדרה, אוכל או פינוק היית מזמינה לערב מושלם במיטה?',
    question_her: 'איזו סדרה, אוכל או פינוק היית מזמינה לערב מושלם במיטה?',
    question_him: 'איזו סדרה, אוכל או פינוק היית מזמין לערב מושלם במיטה?',
  },
  {
    id: 'dq-18',
    sort_order: 18,
    category: 'playful',
    question_he: 'מה הדבר הכי ספונטני שבא לך שנעשה כבר בסופ"ש הקרוב?',
    question_her: 'מה הדבר הכי ספונטני שבא לך שנעשה כבר בסופ"ש הקרוב?',
    question_him: 'מה הדבר הכי ספונטני שבא לך שנעשה כבר בסופ"ש הקרוב?',
  },
  {
    id: 'dq-19',
    sort_order: 19,
    category: 'playful',
    question_he: 'אם היו עושים סרט על הזוגיות שלנו, איזה שיר היה מתנגן בכתוביות?',
    question_her: 'אם היו עושים סרט על הזוגיות שלנו, איזה שיר היה מתנגן בכתוביות?',
    question_him: 'אם היו עושים סרט על הזוגיות שלנו, איזה שיר היה מתנגן בכתוביות?',
  },
  {
    id: 'dq-20',
    sort_order: 20,
    category: 'playful',
    question_he: 'מה המבט או המשפט שלי שתמיד גורם לך להסמיק או לצחוק?',
    question_her: 'מה המבט או המשפט שלי שתמיד גורם לך להסמיק או לצחוק?',
    question_him: 'מה המבט או המשפט שלי שתמיד גורם לך להסמיק או לצחוק?',
  },
  {
    id: 'dq-21',
    sort_order: 21,
    category: 'playful',
    question_he: 'מה את הכי אוהבת כשאנחנו עושים כשאף אחד לא מסתכל?',
    question_her: 'מה את הכי אוהבת כשאנחנו עושים כשאף אחד לא מסתכל?',
    question_him: 'מה אתה הכי אוהב כשאנחנו עושים כשאף אחד לא מסתכל?',
  },
];

function wrapNewQuestions(
  texts: string[],
  category: DailyQuestionCategory,
  startSortOrder: number
): GenderedDailyQuestion[] {
  return texts.map((text, idx) => {
    const sortOrder = startSortOrder + idx;
    return {
      id: `dq-${String(sortOrder).padStart(4, '0')}`,
      sort_order: sortOrder,
      category,
      question_he: text,
      question_her: text,
      question_him: text,
    };
  });
}

// Non-conflicting sort_order ranges:
//   1..7     : existing romantic (7)     |  22..379   : new romantic (358) -> 365 total
//   8..14    : existing deep (7)         |  380..737  : new deep (358)     -> 365 total
//   15..21   : existing playful (7)      |  738..1095 : new playful (358)  -> 365 total
//   1096..1460 : new mixed (365)                                          -> 365 total
const ROMANTIC_QUESTIONS: GenderedDailyQuestion[] = [
  ...EXISTING_DAILY_QUESTIONS.filter((q) => q.category === 'romantic'),
  ...wrapNewQuestions(ROMANTIC_NEW_QUESTIONS, 'romantic', 22),
];

const DEEP_QUESTIONS: GenderedDailyQuestion[] = [
  ...EXISTING_DAILY_QUESTIONS.filter((q) => q.category === 'deep'),
  ...wrapNewQuestions(DEEP_NEW_QUESTIONS, 'deep', 380),
];

const PLAYFUL_QUESTIONS: GenderedDailyQuestion[] = [
  ...EXISTING_DAILY_QUESTIONS.filter((q) => q.category === 'playful'),
  ...wrapNewQuestions(PLAYFUL_NEW_QUESTIONS, 'playful', 738),
];

const MIXED_QUESTIONS: GenderedDailyQuestion[] = wrapNewQuestions(
  MIXED_NEW_QUESTIONS,
  'mixed',
  1096
);

export const DAILY_QUESTIONS_BY_CATEGORY: Record<
  DailyQuestionCategory,
  GenderedDailyQuestion[]
> = {
  romantic: ROMANTIC_QUESTIONS,
  deep: DEEP_QUESTIONS,
  playful: PLAYFUL_QUESTIONS,
  mixed: MIXED_QUESTIONS,
};

export const DAILY_QUESTIONS: GenderedDailyQuestion[] = [
  ...EXISTING_DAILY_QUESTIONS,
  ...ROMANTIC_QUESTIONS.slice(7),
  ...DEEP_QUESTIONS.slice(7),
  ...PLAYFUL_QUESTIONS.slice(7),
  ...MIXED_QUESTIONS,
];

/**
 * Returns a unique question for the given YYYY-MM-DD date and category tab.
 * Uses exact UTC epoch day count modulo pool length (365) so consecutive days
 * step cleanly through all 365 unique questions in each category with zero
 * repeats and zero cross-tab collisions.
 */
export function getDailyQuestionForDate(
  dateStr: string,
  categoryFilter?: DeckCategory | 'all' | 'mixed'
): GenderedDailyQuestion {
  const categoryKey: DailyQuestionCategory =
    !categoryFilter || categoryFilter === 'all' || categoryFilter === 'mixed'
      ? 'mixed'
      : categoryFilter;
  const pool = DAILY_QUESTIONS_BY_CATEGORY[categoryKey];
  const [y, m, d] = dateStr.split('-').map(Number);
  const dayNumber = Math.floor(Date.UTC(y || 2026, (m || 1) - 1, d || 1) / 86400000);
  const idx = ((dayNumber % pool.length) + pool.length) % pool.length;
  return pool[idx];
}

export function getQuestionTextForRole(
  q: GenderedDailyQuestion,
  myRole: GenderRole
): string {
  return myRole === 'her' ? q.question_her : q.question_him;
}
