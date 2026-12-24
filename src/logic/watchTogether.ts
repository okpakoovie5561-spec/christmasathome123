import {
  FAMILY_MEMBERS,
  FAMILY_MEMBER_IDS,
  WATCH_ROOM_LIMITS,
  type FamilyMemberId,
  type OpinionRecord,
  type PresenceRecord,
  type WatchVoteRecord,
} from '../types/family';
import {
  buildPersonalWrappedSlides,
  evaluateWrappedReadiness,
  type PersonalWrappedSlide,
} from './personalWrapped';

/**
 * Checks if a family member is actively online in the shared Watch Together room
 * using heartbeat timestamp + stale-connection timeout.
 */
export function isWatchPresenceOnline(
  record: PresenceRecord | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (!record || !record.isOnline || record.view !== 'watch') return false;
  if (!record.updatedAt) return true;
  return nowMs - record.updatedAt.toMillis() < WATCH_ROOM_LIMITS.STALE_TIMEOUT_MS;
}

export function getOnlineWatchMembers(
  presence: readonly PresenceRecord[],
  nowMs: number = Date.now(),
): FamilyMemberId[] {
  const map = new Map(presence.map((p) => [p.memberId, p]));
  return FAMILY_MEMBER_IDS.filter((id) => isWatchPresenceOnline(map.get(id), nowMs));
}

export function areAllFiveOnlineInRoom(
  presence: readonly PresenceRecord[],
  nowMs: number = Date.now(),
): boolean {
  return getOnlineWatchMembers(presence, nowMs).length === FAMILY_MEMBERS.length;
}

export function makeWatchVoteDocId(round: number, voterMemberId: FamilyMemberId): string {
  return `r${round}_${voterMemberId}`;
}

export interface WatchVoteTallyResult {
  counts: Record<FamilyMemberId, number>;
  votesForRound: WatchVoteRecord[];
  votedMemberIds: FamilyMemberId[];
  allFiveVoted: boolean;
  topCount: number;
  leaders: FamilyMemberId[];
  winner: FamilyMemberId | null;
  isTie: boolean;
}

/**
 * Computes round-scoped votes strictly from authenticated family members for eligible candidates.
 */
export function tallyWatchVotesForRound(
  votes: readonly WatchVoteRecord[],
  round: number,
  candidates: readonly FamilyMemberId[],
): WatchVoteTallyResult {
  const allowedCandidates = new Set(candidates);
  const seenVoters = new Set<FamilyMemberId>();
  const votesForRound: WatchVoteRecord[] = [];
  const counts: Record<FamilyMemberId, number> = {
    mummy: 0,
    daddy: 0,
    ovie: 0,
    efe: 0,
    fejiro: 0,
  };

  for (const vote of votes) {
    if (vote.round !== round) continue;
    if (!FAMILY_MEMBER_IDS.includes(vote.voterMemberId)) continue;
    if (!allowedCandidates.has(vote.candidateMemberId)) continue;
    if (seenVoters.has(vote.voterMemberId)) continue;
    seenVoters.add(vote.voterMemberId);
    votesForRound.push(vote);
    counts[vote.candidateMemberId] += 1;
  }

  let topCount = 0;
  for (const id of candidates) {
    if (counts[id] > topCount) topCount = counts[id];
  }

  const leaders =
    topCount > 0 ? candidates.filter((id) => counts[id] === topCount) : [];
  const allFiveVoted = seenVoters.size === FAMILY_MEMBERS.length;
  const isTie = allFiveVoted && leaders.length > 1;
  const winner = allFiveVoted && leaders.length === 1 ? leaders[0] : null;

  return {
    counts,
    votesForRound,
    votedMemberIds: Array.from(seenVoters),
    allFiveVoted,
    topCount,
    leaders,
    winner,
    isTie,
  };
}

/**
 * Reconstructs the exact synchronized slide sequence on every client using
 * the room's persisted `slideOrder` IDs and live Firestore `opinions`.
 */
export function hydrateSynchronizedSlides(
  opinions: readonly OpinionRecord[],
  selectedMemberId: FamilyMemberId,
  slideOrder: readonly string[],
): PersonalWrappedSlide[] {
  const readiness = evaluateWrappedReadiness(opinions, selectedMemberId, { shuffle: false });
  const naturalSlides = buildPersonalWrappedSlides(readiness.categories);
  if (slideOrder.length === 0) return naturalSlides;

  const byId = new Map(naturalSlides.map((slide) => [slide.id, slide]));
  const ordered: PersonalWrappedSlide[] = [];
  const used = new Set<string>();

  for (const id of slideOrder) {
    const match = byId.get(id);
    if (match && !used.has(id)) {
      ordered.push(match);
      used.add(id);
    }
  }

  // Keep category answer counters accurate inside each category
  const countsByCategory = new Map<string, number>();
  for (const s of ordered) {
    if (s.kind === 'answer') {
      countsByCategory.set(s.question.id, (countsByCategory.get(s.question.id) ?? 0) + 1);
    }
  }
  const indexByCategory = new Map<string, number>();
  return ordered.map((s) => {
    if (s.kind !== 'answer') return s;
    const idx = indexByCategory.get(s.question.id) ?? 0;
    indexByCategory.set(s.question.id, idx + 1);
    return {
      ...s,
      answerIndexInCategory: idx,
      answerCountInCategory: countsByCategory.get(s.question.id) ?? s.answerCountInCategory,
    };
  });
}
