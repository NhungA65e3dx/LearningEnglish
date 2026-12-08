export type ToeicGameMode = 'column' | 'memory';
export type VocabStatusFilter = 'all' | 'mastered' | 'weak' | 'unseen';
export type BannerKind = 'default' | 'success' | 'error';

export interface ToeicTopic {
  key: string;
  label: string;
  icon: string;
}

export interface ToeicWord {
  id: string;
  en: string;
  phonetic: string;
  pos: string;
  vi: string;
  topic: string;
  level: string;
  example: string;
  exampleVi: string;
}

export interface G11Unit {
  key: string;
  label: string;
  short: string;
  viTitle: string;
  icon: string;
  grammarLabel: string;
  formula: string;
  tip: string;
}

export interface G11Vocab {
  id: string;
  unit: string;
  en: string;
  phonetic: string;
  pos: string;
  vi: string;
  level?: string;
  example: string;
  exampleVi: string;
}

export interface G11ScrambleSentence {
  id?: number;
  unit: string;
  level?: string;
  vi: string;
  words: string[];
  explain: string;
}

export interface G11QuizItem {
  id?: number;
  unit: string;
  level?: string;
  sentence: string;
  options: string[];
  answer: string;
  explain: string;
}

export interface ProgressResponse {
  bestScore: number;
  grade11Score: number;
  masteredIds: string[];
  weakIds: string[];
}

export interface SubmitRoundResultPayload {
  gameMode: string;
  score: number;
  accuracyPercent: number;
  maxCombo: number;
  durationSeconds: number;
  masteredWordIds: string[];
  mistakeWordIds: string[];
}

export interface FlipCardData {
  uid: string;
  id: string;
  lang: 'en' | 'vi';
  mainText: string;
  subText?: string;
  backLabel: string;
  flipped: boolean;
  matched: boolean;
  wrong: boolean;
}
