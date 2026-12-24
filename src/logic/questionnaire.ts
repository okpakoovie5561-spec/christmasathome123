import {
  FAMILY_MEMBERS,
  type FamilyMemberId,
  type QuestionRecord,
  type ResponseRecord,
} from '../types/family';

export function isResponseAnswered(
  question: QuestionRecord,
  response: ResponseRecord | undefined,
): boolean {
  if (!response) return false;
  switch (question.kind) {
    case 'text':
      return response.textValue.trim().length > 0;
    case 'single':
    case 'multi':
      return response.selectedOptions.length > 0;
    case 'member':
      return response.selectedMemberId !== '';
    default:
      return false;
  }
}

export function getMemberCompletion(
  memberId: FamilyMemberId,
  questions: QuestionRecord[],
  responses: ResponseRecord[],
): { answered: number; total: number; percent: number } {
  const activeQuestions = questions.filter((q) => q.isActive);
  const total = activeQuestions.length;
  if (total === 0) return { answered: 0, total: 0, percent: 0 };

  const memberResponseMap = new Map<string, ResponseRecord>();
  for (const response of responses) {
    if (response.memberId === memberId) {
      memberResponseMap.set(response.questionId, response);
    }
  }

  let answered = 0;
  for (const question of activeQuestions) {
    if (isResponseAnswered(question, memberResponseMap.get(question.id))) {
      answered += 1;
    }
  }

  return {
    answered,
    total,
    percent: Math.round((answered / total) * 100),
  };
}

export function getAllMembersCompletion(
  questions: QuestionRecord[],
  responses: ResponseRecord[],
): Record<FamilyMemberId, { answered: number; total: number; percent: number }> {
  return FAMILY_MEMBERS.reduce(
    (acc, member) => {
      acc[member.id] = getMemberCompletion(member.id, questions, responses);
      return acc;
    },
    {} as Record<FamilyMemberId, { answered: number; total: number; percent: number }>,
  );
}

export function formatResponseValue(
  question: QuestionRecord,
  response: ResponseRecord | undefined,
): string {
  if (!response) return '';
  switch (question.kind) {
    case 'text':
      return response.textValue.trim();
    case 'single':
    case 'multi':
      return response.selectedOptions.join(', ');
    case 'member': {
      const target = FAMILY_MEMBERS.find((m) => m.id === response.selectedMemberId);
      return target ? target.name : '';
    }
    default:
      return '';
  }
}
