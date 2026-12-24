import {
  FAMILY_MEMBER_IDS,
  OPINION_LIMITS,
  type FamilyMemberId,
  type OpinionQuestionId,
  type OpinionQuestionType,
  type OpinionRecord,
} from '../types/family';

export interface OpinionQuestionDef {
  id: OpinionQuestionId;
  number: number;
  title: string;
  prompt: string;
  type: OpinionQuestionType;
}

export const OPINION_QUESTIONS: readonly OpinionQuestionDef[] = [
  {
    id: 'q1',
    number: 1,
    title: 'Their Biggest impact',
    prompt: 'Describe what you think was their biggest impact to you was. E.g they annoyed you the most.',
    type: 'text',
  },
  {
    id: 'q2',
    number: 2,
    title: 'Most annoying trait',
    prompt: 'Describe what most annoys you about them e.g they sleep a lot.',
    type: 'text',
  },
  {
    id: 'q3',
    number: 3,
    title: 'What are you thankful for?',
    prompt: 'Describe what you are most thankful for from them over the year.',
    type: 'text',
  },
  {
    id: 'q4',
    number: 4,
    title: 'Most eaten food this year',
    prompt: 'What do you think their most eaten food this year is?',
    type: 'text',
  },
  {
    id: 'q5',
    number: 5,
    title: 'Most used app this year',
    prompt: 'What is their most used app this year?',
    type: 'app',
  },
  {
    id: 'q6',
    number: 6,
    title: 'Biggest Achievement this year',
    prompt: 'What do you think their biggest achievements are this year?',
    type: 'text',
  },
  {
    id: 'q7',
    number: 7,
    title: 'Song of the year',
    prompt: 'What do you think their song of the year was?',
    type: 'text',
  },
  {
    id: 'q8',
    number: 8,
    title: 'How they call?',
    prompt: 'Who calls the most? (and who calls the least?)',
    type: 'ranking',
  },
  {
    id: 'q9',
    number: 9,
    title: 'FOOD!!!',
    prompt: 'Who eats the most? (and who refuses to eat no matter how you beg them?)',
    type: 'ranking',
  },
  {
    id: 'q10',
    number: 10,
    title: 'SLEEP!!!',
    prompt: 'Who sleeps the most? (and who sleeps the least?)',
    type: 'ranking',
  },
  {
    id: 'q11',
    number: 11,
    title: 'Most mentioned phrase',
    prompt: 'What do you think they said the most? And how many times did they say it?',
    type: 'text_and_number',
  },
] as const;

export interface AppChoiceDef {
  id: string;
  label: string;
  bg: string;
}

export const APP_CHOICES: readonly AppChoiceDef[] = [
  { id: 'facebook', label: 'Facebook', bg: '#1877F2' },
  { id: 'instagram', label: 'Instagram', bg: 'linear-gradient(135deg,#F58529,#DD2A7B,#8134AF,#515BD4)' },
  { id: 'tiktok', label: 'TikTok', bg: '#010101' },
  { id: 'youtube', label: 'YouTube', bg: '#FF0000' },
  { id: 'whatsapp', label: 'WhatsApp', bg: '#25D366' },
  { id: 'snapchat', label: 'Snapchat', bg: '#FFFC00' },
  { id: 'spotify', label: 'Spotify', bg: '#1DB954' },
  { id: 'x', label: 'X', bg: '#000000' },
  { id: 'telegram', label: 'Telegram', bg: '#26A5E4' },
  { id: 'netflix', label: 'Netflix', bg: '#141414' },
  { id: 'pinterest', label: 'Pinterest', bg: '#E60023' },
  { id: 'gmail', label: 'Gmail', bg: '#FFFFFF' },
] as const;

// Properly count visible grapheme clusters including complex emojis
type SegmenterCtor = new (
  locales?: string | string[],
  options?: { granularity: 'grapheme' },
) => { segment: (input: string) => Iterable<{ segment: string }> };

function splitGraphemes(input: string): string[] {
  const intlWithSegmenter = Intl as unknown as { Segmenter?: SegmenterCtor };
  if (typeof intlWithSegmenter.Segmenter === 'function') {
    const segmenter = new intlWithSegmenter.Segmenter(undefined, { granularity: 'grapheme' });
    return Array.from(segmenter.segment(input), (entry) => entry.segment);
  }
  return Array.from(input);
}

export function countGraphemes(input: string): number {
  return splitGraphemes(input).length;
}

export function clampGraphemes(input: string, max = OPINION_LIMITS.MAX_GRAPHEMES): string {
  const clusters = splitGraphemes(input);
  const bounded = clusters.length > max ? clusters.slice(0, max) : clusters;
  let result = bounded.join('');
  // Never slice mid-surrogate or mid-ZWJ emoji; drop whole grapheme clusters if needed
  while (bounded.length > 0 && result.length > OPINION_LIMITS.TEXT_BYTES_MAX) {
    bounded.pop();
    result = bounded.join('');
  }
  return result;
}

export function sanitizeDigitsOnly(input: string): string {
  return input.replace(/\D/g, '').slice(0, OPINION_LIMITS.NUMBER_MAX_LEN);
}

export function createEmptyRanking(): (FamilyMemberId | '')[] {
  return ['', '', '', '', ''];
}

export function normalizeRanking(raw: (FamilyMemberId | '')[] | undefined): (FamilyMemberId | '')[] {
  const result = createEmptyRanking();
  if (!Array.isArray(raw)) return result;
  const seen = new Set<FamilyMemberId>();
  for (let i = 0; i < OPINION_LIMITS.RANKING_SLOTS; i += 1) {
    const value = raw[i];
    if (value && FAMILY_MEMBER_IDS.includes(value) && !seen.has(value)) {
      result[i] = value;
      seen.add(value);
    }
  }
  return result;
}

export function isRankingValidAndComplete(ranking: (FamilyMemberId | '')[]): boolean {
  if (ranking.length !== OPINION_LIMITS.RANKING_SLOTS) return false;
  const seen = new Set<FamilyMemberId>();
  for (const item of ranking) {
    if (!item || !FAMILY_MEMBER_IDS.includes(item) || seen.has(item)) {
      return false;
    }
    seen.add(item);
  }
  return seen.size === OPINION_LIMITS.RANKING_SLOTS;
}

export function assignMemberToRank(
  current: (FamilyMemberId | '')[],
  memberId: FamilyMemberId,
  targetRankIndex: number,
): (FamilyMemberId | '')[] {
  const next = normalizeRanking(current);
  // Prevent taking a rank occupied by another family member
  const occupant = next[targetRankIndex];
  if (occupant && occupant !== memberId) {
    return next;
  }
  // Remove member from any previous rank slot
  for (let i = 0; i < next.length; i += 1) {
    if (next[i] === memberId) {
      next[i] = '';
    }
  }
  // Toggle off if tapping the exact same rank slot
  if (occupant === memberId) {
    return next;
  }
  next[targetRankIndex] = memberId;
  return next;
}

export function removeMemberFromRanking(
  current: (FamilyMemberId | '')[],
  memberId: FamilyMemberId,
): (FamilyMemberId | '')[] {
  const next = normalizeRanking(current);
  for (let i = 0; i < next.length; i += 1) {
    if (next[i] === memberId) {
      next[i] = '';
    }
  }
  return next;
}

export interface OpinionDraft {
  textValue: string;
  numberValue: string;
  appId: string;
  rankingOrder: (FamilyMemberId | '')[];
}

export function isOpinionAnswered(
  question: OpinionQuestionDef,
  draft: OpinionDraft | OpinionRecord | undefined,
): boolean {
  if (!draft) return false;
  switch (question.type) {
    case 'text':
      return draft.textValue.trim().length > 0;
    case 'app': {
      const cleaned = draft.appId.trim();
      return cleaned.length > 0 && APP_CHOICES.some((choice) => choice.id === cleaned);
    }
    case 'ranking':
      return isRankingValidAndComplete(normalizeRanking(draft.rankingOrder));
    case 'text_and_number':
      return draft.textValue.trim().length > 0 && draft.numberValue.trim().length > 0;
    default:
      return false;
  }
}

export function makeOpinionDocId(
  respondentMemberId: FamilyMemberId,
  targetMemberId: FamilyMemberId,
  questionId: OpinionQuestionId,
): string {
  return `${respondentMemberId}_${targetMemberId}_${questionId}`;
}

function getDraftStorageKey(
  respondentMemberId: FamilyMemberId,
  targetMemberId: FamilyMemberId,
  questionId: OpinionQuestionId,
): string {
  return `okpakos_opinion_draft_${respondentMemberId}_${targetMemberId}_${questionId}`;
}

export function loadOpinionDraft(
  respondentMemberId: FamilyMemberId,
  targetMemberId: FamilyMemberId,
  questionId: OpinionQuestionId,
): OpinionDraft | null {
  try {
    const raw = window.localStorage.getItem(
      getDraftStorageKey(respondentMemberId, targetMemberId, questionId),
    );
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OpinionDraft>;
    return {
      textValue: typeof parsed.textValue === 'string' ? clampGraphemes(parsed.textValue) : '',
      numberValue: typeof parsed.numberValue === 'string' ? sanitizeDigitsOnly(parsed.numberValue) : '',
      appId: typeof parsed.appId === 'string' ? parsed.appId.slice(0, OPINION_LIMITS.APP_ID_MAX) : '',
      rankingOrder: normalizeRanking(parsed.rankingOrder),
    };
  } catch {
    return null;
  }
}

export function saveOpinionDraft(
  respondentMemberId: FamilyMemberId,
  targetMemberId: FamilyMemberId,
  questionId: OpinionQuestionId,
  draft: OpinionDraft,
): void {
  try {
    window.localStorage.setItem(
      getDraftStorageKey(respondentMemberId, targetMemberId, questionId),
      JSON.stringify({
        textValue: clampGraphemes(draft.textValue),
        numberValue: sanitizeDigitsOnly(draft.numberValue),
        appId: draft.appId.slice(0, OPINION_LIMITS.APP_ID_MAX),
        rankingOrder: normalizeRanking(draft.rankingOrder),
      }),
    );
  } catch {
    // ignore quota errors in private browsing
  }
}

export function clearOpinionDraft(
  respondentMemberId: FamilyMemberId,
  targetMemberId: FamilyMemberId,
  questionId: OpinionQuestionId,
): void {
  try {
    window.localStorage.removeItem(
      getDraftStorageKey(respondentMemberId, targetMemberId, questionId),
    );
  } catch {
    // ignore
  }
}
