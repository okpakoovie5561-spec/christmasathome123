import {
  APP_TITLE,
  FAMILY_MEMBERS,
  type FamilyMemberId,
  type QuestionRecord,
  type ResponseRecord,
  type VoteRecord,
  type VotingCategoryRecord,
} from '../types/family';
import { formatResponseValue } from './questionnaire';
import { calculateCategoryTally, type CategoryTally } from './multiplayer';

export type WrappedSlide =
  | {
      id: string;
      type: 'cover';
      title: string;
      members: typeof FAMILY_MEMBERS;
    }
  | {
      id: string;
      type: 'question';
      question: QuestionRecord;
      answers: { memberId: FamilyMemberId; name: string; photoPath: string; value: string }[];
    }
  | {
      id: string;
      type: 'voting';
      category: VotingCategoryRecord;
      tally: CategoryTally;
    }
  | {
      id: string;
      type: 'summary';
      title: string;
      counts: { memberId: FamilyMemberId; name: string; photoPath: string; answered: number; wins: number }[];
    };

export function buildWrappedSlides(params: {
  questions: QuestionRecord[];
  responses: ResponseRecord[];
  categories: VotingCategoryRecord[];
  votes: VoteRecord[];
}): WrappedSlide[] {
  const { questions, responses, categories, votes } = params;
  const slides: WrappedSlide[] = [
    {
      id: 'cover',
      type: 'cover',
      title: APP_TITLE,
      members: FAMILY_MEMBERS,
    },
  ];

  const activeQuestions = questions.filter((q) => q.isActive);
  for (const question of activeQuestions) {
    const answers = FAMILY_MEMBERS.map((member) => {
      const response = responses.find(
        (r) => r.questionId === question.id && r.memberId === member.id,
      );
      return {
        memberId: member.id,
        name: member.name,
        photoPath: member.photoPath,
        value: formatResponseValue(question, response),
      };
    }).filter((entry) => entry.value.length > 0);

    slides.push({
      id: `q_${question.id}`,
      type: 'question',
      question,
      answers,
    });
  }

  for (const category of categories) {
    if (!category.isRevealed) continue;
    const tally = calculateCategoryTally(category.id, votes);
    slides.push({
      id: `v_${category.id}`,
      type: 'voting',
      category,
      tally,
    });
  }

  const winsMap: Record<FamilyMemberId, number> = {
    mummy: 0,
    daddy: 0,
    ovie: 0,
    efe: 0,
    fejiro: 0,
  };
  for (const category of categories) {
    if (!category.isRevealed) continue;
    const tally = calculateCategoryTally(category.id, votes);
    for (const winnerId of tally.winners) {
      winsMap[winnerId] += 1;
    }
  }

  const summaryCounts = FAMILY_MEMBERS.map((member) => {
    const answered = activeQuestions.filter((q) => {
      const resp = responses.find((r) => r.questionId === q.id && r.memberId === member.id);
      return formatResponseValue(q, resp).length > 0;
    }).length;
    return {
      memberId: member.id,
      name: member.name,
      photoPath: member.photoPath,
      answered,
      wins: winsMap[member.id],
    };
  });

  slides.push({
    id: 'summary',
    type: 'summary',
    title: APP_TITLE,
    counts: summaryCounts,
  });

  return slides;
}
