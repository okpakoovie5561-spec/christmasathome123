import {
  FAMILY_MEMBER_IDS,
  getMemberById,
  type FamilyMemberId,
  type FamilyMemberName,
  type OpinionQuestionId,
  type OpinionRecord,
} from '../types/family';
import {
  APP_CHOICES,
  OPINION_QUESTIONS,
  isOpinionAnswered,
  normalizeRanking,
  type OpinionQuestionDef,
} from './opinions';

export const WRAPPED_INTRO_TEXT = 'here\u2019s how your 2026 wrapped looks like.';
export const WRAPPED_NOT_READY_TEXT = 'Not enough people have answered for you, come back later';

export interface WrappedAnswerItem {
  id: string;
  respondentId: FamilyMemberId;
  respondentName: FamilyMemberName;
  respondentPhotoPath: string;
  questionId: OpinionQuestionId;
  questionNumber: number;
  questionTitle: string;
  questionType: OpinionQuestionDef['type'];
  /** Formatted answer text displayed right after "Person name said: " */
  displayText: string;
  /** Optional app metadata for q5 logo display */
  appId?: string;
  appBg?: string;
  /** Optional 1-based ordinal rank position for q8–q10 */
  rankPosition?: number;
  /** Optional count for q11 */
  phraseCount?: string;
}

export interface WrappedCategoryGroup {
  question: OpinionQuestionDef;
  answers: WrappedAnswerItem[];
}

export interface PersonalWrappedReadiness {
  isReady: boolean;
  missingQuestionIds: OpinionQuestionId[];
  categories: WrappedCategoryGroup[];
}

export type PersonalWrappedSlide =
  | { id: string; kind: 'category'; question: OpinionQuestionDef; categoryIndex: number }
  | {
      id: string;
      kind: 'answer';
      question: OpinionQuestionDef;
      categoryIndex: number;
      answerIndexInCategory: number;
      answerCountInCategory: number;
      answer: WrappedAnswerItem;
    }
  | { id: string; kind: 'finale' };

function formatOrdinal(position: number): string {
  if (position === 1) return '1st';
  if (position === 2) return '2nd';
  if (position === 3) return '3rd';
  return `${position}th`;
}

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatOpinionAnswer(
  question: OpinionQuestionDef,
  record: OpinionRecord,
  targetMemberId: FamilyMemberId,
): Omit<
  WrappedAnswerItem,
  | 'id'
  | 'respondentId'
  | 'respondentName'
  | 'respondentPhotoPath'
  | 'questionId'
  | 'questionNumber'
  | 'questionTitle'
  | 'questionType'
> | null {
  switch (question.type) {
    case 'text': {
      const text = record.textValue.trim();
      if (!text) return null;
      return { displayText: text };
    }
    case 'app': {
      const appId = record.appId.trim();
      if (!appId) return null;
      const choice = APP_CHOICES.find((item) => item.id === appId);
      return {
        displayText: choice?.label ?? appId,
        appId: choice?.id ?? appId,
        appBg: choice?.bg ?? '#24080e',
      };
    }
    case 'ranking': {
      const normalized = normalizeRanking(record.rankingOrder);
      const targetIndex = normalized.indexOf(targetMemberId);
      if (targetIndex === -1) return null;
      const position = targetIndex + 1;
      return {
        displayText: formatOrdinal(position),
        rankPosition: position,
      };
    }
    case 'text_and_number': {
      const phrase = record.textValue.trim();
      const count = record.numberValue.trim();
      if (!phrase || !count) return null;
      return {
        displayText: `${phrase} (${count})`,
        phraseCount: count,
      };
    }
    default:
      return null;
  }
}

/**
 * Checks all 11 opinion categories for the selected family member using live Firestore records.
 * Every valid respondent answer appears at most once per category (deduplicated by respondent ID).
 */
export function evaluateWrappedReadiness(
  opinions: readonly OpinionRecord[],
  targetMemberId: FamilyMemberId,
  options?: { shuffle?: boolean },
): PersonalWrappedReadiness {
  const shouldShuffle = options?.shuffle ?? false;
  const missingQuestionIds: OpinionQuestionId[] = [];
  const categories: WrappedCategoryGroup[] = [];

  for (const question of OPINION_QUESTIONS) {
    const seenRespondents = new Set<FamilyMemberId>();
    const validItems: WrappedAnswerItem[] = [];

    for (const record of opinions) {
      if (record.targetMemberId !== targetMemberId) continue;
      if (record.questionId !== question.id) continue;
      if (record.respondentMemberId === targetMemberId) continue;
      if (!FAMILY_MEMBER_IDS.includes(record.respondentMemberId)) continue;
      if (seenRespondents.has(record.respondentMemberId)) continue;
      if (!isOpinionAnswered(question, record)) continue;

      const respondent = getMemberById(record.respondentMemberId);
      if (!respondent) continue;

      const formatted = formatOpinionAnswer(question, record, targetMemberId);
      if (!formatted) continue;

      seenRespondents.add(record.respondentMemberId);
      validItems.push({
        id: record.id,
        respondentId: respondent.id,
        respondentName: respondent.name,
        respondentPhotoPath: respondent.photoPath,
        questionId: question.id,
        questionNumber: question.number,
        questionTitle: question.title,
        questionType: question.type,
        ...formatted,
      });
    }

    if (validItems.length === 0) {
      missingQuestionIds.push(question.id);
    }

    categories.push({
      question,
      answers: shouldShuffle ? shuffleArray(validItems) : validItems,
    });
  }

  return {
    isReady: missingQuestionIds.length === 0 && categories.length === OPINION_QUESTIONS.length,
    missingQuestionIds,
    categories,
  };
}

/**
 * Builds the exact ordered slide sequence from ready categories.
 * Every valid answer is included exactly once — zero repetition.
 */
export function buildPersonalWrappedSlides(
  categories: readonly WrappedCategoryGroup[],
): PersonalWrappedSlide[] {
  const slides: PersonalWrappedSlide[] = [];

  categories.forEach((group, categoryIndex) => {
    slides.push({
      id: `cat_${group.question.id}`,
      kind: 'category',
      question: group.question,
      categoryIndex,
    });

    group.answers.forEach((answer, answerIndexInCategory) => {
      slides.push({
        id: `ans_${group.question.id}_${answer.respondentId}`,
        kind: 'answer',
        question: group.question,
        categoryIndex,
        answerIndexInCategory,
        answerCountInCategory: group.answers.length,
        answer,
      });
    });
  });

  slides.push({ id: 'finale', kind: 'finale' });
  return slides;
}
