export type ThemeMode = 'her' | 'him';
export type GenderRole = 'her' | 'him';
export type DeckCategory = 'romantic' | 'deep' | 'playful';
export type DailyQuestionCategory = DeckCategory | 'mixed';

export interface Couple {
  id: string;
  invite_code: string;
  relationship_start_date: string; // YYYY-MM-DD
  created_by?: string | null;
  created_at: string;
}

export interface InvitePreviewResult {
  valid: boolean;
  is_full: boolean;
  inviter_role: GenderRole | null;
}

export interface Profile {
  id: string;
  couple_id: string | null;
  display_name: string;
  avatar_url: string | null;
  avatar_path?: string | null;
  gender_role: GenderRole;
  theme_mode: ThemeMode;
  partner_nickname: string;
  last_lat: number | null;
  last_lng: number | null;
  last_city: string | null;
  last_location_at: string | null;
  onboarding_completed: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface DailyQuestion {
  id: string;
  question_he: string;
  category: DailyQuestionCategory;
  sort_order: number;
}

export interface DailyQuestionAnswer {
  id: string;
  couple_id: string;
  question_id: string;
  question_sort_order?: number;
  question_date: string; // YYYY-MM-DD
  user_id: string;
  answer_text: string;
  created_at: string;
}

export interface DailyQuestionStatus {
  my_answered: boolean;
  partner_answered: boolean;
}

export type DailyQuestionStatusMap = Record<number, DailyQuestionStatus>;

export interface NoteItem {
  id: string;
  couple_id: string;
  author_id: string;
  note_type: 'drawing' | 'photo_drawing' | 'text';
  image_path: string | null;
  image_url?: string | null;
  caption: string | null;
  created_at: string;
}

export interface OpenWhenLetter {
  id: string;
  couple_id: string;
  author_id: string;
  recipient_id: string | null;
  title: string;
  body: string;
  unlock_at: string | null;
  is_opened: boolean;
  opened_at: string | null;
  created_at: string;
}

export interface JournalEntry {
  id: string;
  couple_id: string;
  author_id: string;
  title: string;
  caption: string;
  photo_path: string;
  photo_url?: string;
  memory_date: string; // YYYY-MM-DD
  is_milestone: boolean;
  milestone_label: string | null;
  rotation_deg: number;
  created_at: string;
}

export interface QuizQuestion {
  id: string;
  couple_id: string;
  author_id: string;
  question_text: string;
  options: string[];
  correct_index: number;
  partner_answer_index: number | null;
  answered_by: string | null;
  answered_at: string | null;
  created_at: string;
}

export interface ThisOrThatPrompt {
  key: string;
  category: DeckCategory;
  optionA: string;
  emojiA: string;
  optionB: string;
  emojiB: string;
}

export interface ThisOrThatVote {
  id: string;
  couple_id: string;
  prompt_key: string;
  user_id: string;
  choice: 'a' | 'b';
  created_at: string;
}

export interface TruthOrDareCard {
  id: string;
  mode: 'truth' | 'dare';
  category: DeckCategory;
  prompt_he: string;
}

export interface TruthOrDareHistory {
  id: string;
  couple_id: string;
  picker_id: string;
  mode: 'truth' | 'dare';
  prompt_text: string;
  completed: boolean;
  created_at: string;
}

export interface HeartTapBroadcast {
  id: string;
  senderId: string;
  senderNickname: string;
  xRatio: number;
  hueOffset: number;
  sentAt: number;
}

export type PushNotificationType =
  | 'note'
  | 'heart'
  | 'letter'
  | 'letter_opened'
  | 'daily_question'
  | 'quiz';

export interface DemoState {
  activeUserId: string;
  couple: Couple;
  profiles: Profile[];
  dailyAnswers: DailyQuestionAnswer[];
  notes: NoteItem[];
  dailyHeartsByUser: Record<string, { date: string; count: number }>;
  letters: OpenWhenLetter[];
  journal: JournalEntry[];
  quizQuestions: QuizQuestion[];
  thisOrThatVotes: ThisOrThatVote[];
  truthOrDareHistory: TruthOrDareHistory[];
}
