import { useState } from 'react';
import { Check } from 'lucide-react';
import {
  FAMILY_MEMBERS,
  type AppView,
  type FamilyMemberId,
  type VoteRecord,
  type VotingCategoryRecord,
} from '../types/family';
import { calculateAllTallies } from '../logic/multiplayer';
import { MemberPortrait } from './MemberPortrait';

interface VotingViewProps {
  categories: VotingCategoryRecord[];
  votes: VoteRecord[];
  activeMemberId: FamilyMemberId | '';
  voterUid: string;
  isAdmin: boolean;
  onCastVote: (params: {
    categoryId: string;
    voterMemberId: FamilyMemberId;
    voterUid: string;
    nomineeMemberId: FamilyMemberId;
  }) => Promise<void>;
  onNavigate: (view: AppView) => void;
}

export function VotingView({
  categories,
  votes,
  activeMemberId,
  voterUid,
  isAdmin,
  onCastVote,
  onNavigate,
}: VotingViewProps) {
  const [busyCategoryId, setBusyCategoryId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const tallies = calculateAllTallies(categories, votes);

  if (categories.length === 0) {
    return (
      <section className="mx-auto max-w-2xl px-4 sm:px-6 py-16 text-center animate-rise">
        <div className="rounded-2xl border border-white/12 bg-[#140d0e] p-10">
          <h1 className="font-heading text-4xl text-white mb-6">Voting</h1>
          <p className="text-sm text-[#b0a3a3] tabular-nums mb-6">0 / 0</p>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('setup')}
              className="min-h-[44px] px-6 rounded-lg bg-[#c81d25] hover:bg-[#e02831] text-white text-sm transition-colors"
            >
              Setup
            </button>
          )}
        </div>
      </section>
    );
  }

  const handleVote = async (categoryId: string, nomineeMemberId: FamilyMemberId) => {
    if (!activeMemberId) return;
    setBusyCategoryId(categoryId);
    setError(null);
    try {
      await onCastVote({
        categoryId,
        voterMemberId: activeMemberId,
        voterUid,
        nomineeMemberId,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save vote.');
    } finally {
      setBusyCategoryId(null);
    }
  };

  return (
    <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 animate-rise">
      <div className="mb-10 flex items-end justify-between gap-4 border-b border-white/12 pb-5">
        <h1 className="font-heading text-[clamp(2.25rem,5vw,3.5rem)] leading-tight text-white">
          Voting
        </h1>
        <span className="text-sm text-[#b0a3a3] tabular-nums">{categories.length}</span>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 px-4 py-3 rounded-xl border border-[#c81d25]/60 bg-[#c81d25]/15 text-sm text-white"
        >
          {error}
        </div>
      )}

      <div className="space-y-6">
        {categories.map((category) => {
          const myVote = activeMemberId
            ? votes.find(
                (v) => v.categoryId === category.id && v.voterMemberId === activeMemberId,
              )
            : undefined;
          const tally = tallies.get(category.id);
          const totalVotes = tally?.totalVotes ?? 0;

          return (
            <article
              key={category.id}
              className="rounded-2xl border border-white/12 bg-[#140d0e] p-6 sm:p-8"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
                <h2 className="font-heading text-2xl sm:text-3xl text-white">
                  {category.title}
                </h2>
                <div className="text-xs text-[#b0a3a3] tabular-nums flex items-center gap-2">
                  <span>{category.isOpen ? 'Open' : 'Closed'}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {totalVotes} / {FAMILY_MEMBERS.length}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
                {FAMILY_MEMBERS.map((member) => {
                  const isMyPick = myVote?.nomineeMemberId === member.id;
                  const voteCount = tally?.counts[member.id] ?? 0;
                  const isWinner =
                    category.isRevealed && Boolean(tally?.winners.includes(member.id));
                  const ratio = totalVotes > 0 ? voteCount / totalVotes : 0;

                  return (
                    <button
                      key={member.id}
                      type="button"
                      disabled={
                        !category.isOpen ||
                        !activeMemberId ||
                        busyCategoryId === category.id
                      }
                      onClick={() => handleVote(category.id, member.id)}
                      className={`relative rounded-xl border p-4 flex flex-col items-center gap-2.5 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                        isWinner
                          ? 'border-[#c81d25] bg-[#2a0f12]'
                          : isMyPick
                            ? 'border-[#c81d25] bg-[#c81d25]/15'
                            : 'border-white/12 bg-[#090606] hover:border-white/35 disabled:hover:border-white/12'
                      }`}
                    >
                      <MemberPortrait
                        name={member.name}
                        photoPath={member.photoPath}
                        size="md"
                        highlighted={isMyPick || isWinner}
                      />

                      <span className="font-body text-xl text-white flex items-center gap-1.5">
                        {member.name}
                        {isMyPick && <Check className="w-4 h-4 text-[#e02831]" />}
                      </span>

                      {category.isRevealed && (
                        <div className="w-full space-y-1.5">
                          <div className="text-xs text-[#dfd8d8] tabular-nums">
                            {voteCount}
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full bg-[#c81d25] transition-transform duration-500 origin-left"
                              style={{ transform: `scaleX(${ratio})` }}
                            />
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
