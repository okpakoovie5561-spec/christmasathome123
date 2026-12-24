import {
  FAMILY_MEMBERS,
  type FamilyMemberId,
  type PresenceRecord,
  type VoteRecord,
  type VotingCategoryRecord,
} from '../types/family';

export interface CategoryTally {
  categoryId: string;
  counts: Record<FamilyMemberId, number>;
  totalVotes: number;
  winners: FamilyMemberId[];
  topCount: number;
}

export function calculateCategoryTally(
  categoryId: string,
  votes: VoteRecord[],
): CategoryTally {
  const counts: Record<FamilyMemberId, number> = {
    mummy: 0,
    daddy: 0,
    ovie: 0,
    efe: 0,
    fejiro: 0,
  };

  let totalVotes = 0;
  for (const vote of votes) {
    if (vote.categoryId !== categoryId) continue;
    counts[vote.nomineeMemberId] = (counts[vote.nomineeMemberId] ?? 0) + 1;
    totalVotes += 1;
  }

  let topCount = 0;
  for (const member of FAMILY_MEMBERS) {
    if (counts[member.id] > topCount) {
      topCount = counts[member.id];
    }
  }

  const winners: FamilyMemberId[] =
    topCount > 0
      ? FAMILY_MEMBERS.filter((m) => counts[m.id] === topCount).map((m) => m.id)
      : [];

  return {
    categoryId,
    counts,
    totalVotes,
    winners,
    topCount,
  };
}

export function calculateAllTallies(
  categories: VotingCategoryRecord[],
  votes: VoteRecord[],
): Map<string, CategoryTally> {
  const map = new Map<string, CategoryTally>();
  for (const category of categories) {
    map.set(category.id, calculateCategoryTally(category.id, votes));
  }
  return map;
}

export function isPresenceFresh(record: PresenceRecord | undefined): boolean {
  if (!record || !record.isOnline) return false;
  if (!record.updatedAt) return true;
  const ageMs = Date.now() - record.updatedAt.toMillis();
  return ageMs < 5 * 60 * 1000;
}
