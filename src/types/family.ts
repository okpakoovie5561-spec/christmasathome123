import type { Timestamp } from 'firebase/firestore';

export const APP_TITLE = 'Christmas at the Okpakos';
export const ADMIN_EMAIL = 'okpakoovie5561@gmail.com';

export type FamilyMemberId = 'mummy' | 'daddy' | 'ovie' | 'efe' | 'fejiro';
export type FamilyMemberName = 'Mummy' | 'Daddy' | 'Ovie' | 'Efe' | 'Fejiro';
export type AppView =
  | 'opening'
  | 'landing'
  | 'family'
  | 'questionnaire'
  | 'voting'
  | 'opinion'
  | 'wrapped'
  | 'watch'
  | 'setup';
export type QuestionKind = 'text' | 'single' | 'multi' | 'member';

// Blueprint-synchronized validation boundaries (firebase-blueprint.json)
export const SCHEMA_LIMITS = {
  ID_MAX: 64,
  RESPONSE_ID_MAX: 128,
  UID_MAX: 128,
  EMAIL_MAX: 200,
  DISPLAY_NAME_MAX: 100,
  PHOTO_PATH_MAX: 200,
  PROMPT_MAX: 400,
  CATEGORY_TITLE_MAX: 200,
  TEXT_ANSWER_MAX: 1000,
  OPTIONS_MAX: 10,
  OPTION_ITEM_MAX: 160,
  SORT_ORDER_MAX_QUESTIONS: 200,
  SORT_ORDER_MAX_CATEGORIES: 100,
  SLIDE_INDEX_MAX: 200,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
} as const;

export interface FamilyMemberSeed {
  id: FamilyMemberId;
  name: FamilyMemberName;
  photoPath: string;
  photoPosition: string;
  photoScale: string;
  sortOrder: number;
}

export const FAMILY_MEMBERS: readonly FamilyMemberSeed[] = [
  {
    id: 'mummy',
    name: 'Mummy',
    photoPath: '/assets/aistudio/Mummy_452ca745.jpg',
    photoPosition: '50% 24%',
    photoScale: 'scale-[1.28]',
    sortOrder: 0,
  },
  {
    id: 'daddy',
    name: 'Daddy',
    photoPath: '/assets/aistudio/Daddy_db1eea6d.jpg',
    photoPosition: '46% 18%',
    photoScale: 'scale-[1.2]',
    sortOrder: 1,
  },
  {
    id: 'ovie',
    name: 'Ovie',
    photoPath: '/assets/aistudio/Ovie_6d674d27.jpg',
    photoPosition: '50% 26%',
    photoScale: 'scale-[1.25]',
    sortOrder: 2,
  },
  {
    id: 'efe',
    name: 'Efe',
    photoPath: '/assets/aistudio/Efe_e0a74335.jpg',
    photoPosition: '56% 32%',
    photoScale: 'scale-[1.35]',
    sortOrder: 3,
  },
  {
    id: 'fejiro',
    name: 'Fejiro',
    photoPath: '/assets/aistudio/Fejiro_f019cb8b.jpg',
    photoPosition: '50% 22%',
    photoScale: 'scale-[1.22]',
    sortOrder: 4,
  },
] as const;

export const FAMILY_MEMBER_IDS: readonly FamilyMemberId[] = FAMILY_MEMBERS.map((m) => m.id);

export function isFamilyMemberId(value: string): value is FamilyMemberId {
  return FAMILY_MEMBER_IDS.includes(value as FamilyMemberId);
}

export function getMemberById(id: string): FamilyMemberSeed | undefined {
  return FAMILY_MEMBERS.find((member) => member.id === id);
}

export interface FamilyMemberRecord extends FamilyMemberSeed {
  ownerUid: string;
  updatedAt?: Timestamp | null;
}

export interface UserProfileRecord {
  uid: string;
  email: string;
  displayName: string;
  memberId: FamilyMemberId | '';
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface QuestionRecord {
  id: string;
  prompt: string;
  kind: QuestionKind;
  options: string[];
  sortOrder: number;
  isActive: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ResponseRecord {
  id: string;
  questionId: string;
  memberId: FamilyMemberId;
  ownerUid: string;
  textValue: string;
  selectedOptions: string[];
  selectedMemberId: FamilyMemberId | '';
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface VotingCategoryRecord {
  id: string;
  title: string;
  sortOrder: number;
  isOpen: boolean;
  isRevealed: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface VoteRecord {
  id: string;
  categoryId: string;
  voterMemberId: FamilyMemberId;
  voterUid: string;
  nomineeMemberId: FamilyMemberId;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PresenceRecord {
  memberId: FamilyMemberId;
  ownerUid: string;
  view: AppView;
  isOnline: boolean;
  updatedAt?: Timestamp | null;
}

export interface LiveSessionRecord {
  id: 'live';
  wrappedUnlocked: boolean;
  currentSlideIndex: number;
  isSyncActive: boolean;
  hostUid: string;
  updatedAt?: Timestamp | null;
}

export type OpinionQuestionId =
  | 'q1'
  | 'q2'
  | 'q3'
  | 'q4'
  | 'q5'
  | 'q6'
  | 'q7'
  | 'q8'
  | 'q9'
  | 'q10'
  | 'q11';

export type OpinionQuestionType = 'text' | 'app' | 'ranking' | 'text_and_number';

export interface OpinionRecord {
  id: string;
  respondentMemberId: FamilyMemberId;
  respondentUid: string;
  targetMemberId: FamilyMemberId;
  questionId: OpinionQuestionId;
  textValue: string;
  numberValue: string;
  appId: string;
  rankingOrder: (FamilyMemberId | '')[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export const OPINION_LIMITS = {
  MAX_GRAPHEMES: 50,
  TEXT_BYTES_MAX: 1400,
  NUMBER_MAX_LEN: 12,
  APP_ID_MAX: 40,
  RANKING_SLOTS: 5,
} as const;

export type WatchRoomPhase =
  | 'waiting'
  | 'voting'
  | 'presenting'
  | 'not_ready'
  | 'finished';

export interface WatchRoomRecord {
  id: 'main';
  phase: WatchRoomPhase;
  round: number;
  candidates: FamilyMemberId[];
  selectedMemberId: FamilyMemberId | '';
  slideIndex: number;
  slideOrder: string[];
  revision: number;
  lastActorMemberId: FamilyMemberId | '';
  updatedAt?: Timestamp | null;
}

export interface WatchVoteRecord {
  id: string;
  round: number;
  voterMemberId: FamilyMemberId;
  voterUid: string;
  candidateMemberId: FamilyMemberId;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export const WATCH_ROOM_LIMITS = {
  ROOM_ID: 'main',
  MAX_ROUND: 50,
  MAX_SLIDE_ORDER: 64,
  MAX_SLIDE_INDEX: 200,
  HEARTBEAT_INTERVAL_MS: 15_000,
  STALE_TIMEOUT_MS: 45_000,
} as const;
