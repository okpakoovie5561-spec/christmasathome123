import { X } from 'lucide-react';
import {
  FAMILY_MEMBERS,
  OPINION_LIMITS,
  type FamilyMemberId,
} from '../types/family';
import {
  assignMemberToRank,
  normalizeRanking,
  removeMemberFromRanking,
} from '../logic/opinions';
import { MemberPortrait } from './MemberPortrait';

interface RankingControlProps {
  ranking: (FamilyMemberId | '')[];
  onChange: (next: (FamilyMemberId | '')[]) => void;
}

const RANK_LABELS = ['1', '2', '3', '4', '5'] as const;

export function RankingControl({ ranking, onChange }: RankingControlProps) {
  const safeRanking = normalizeRanking(ranking);

  return (
    <div className="space-y-3.5">
      {FAMILY_MEMBERS.map((member) => {
        const currentRankIndex = safeRanking.indexOf(member.id);
        const isAssigned = currentRankIndex !== -1;

        return (
          <div
            key={member.id}
            className={`rounded-[1.4rem] border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 transition-all duration-200 ${
              isAssigned
                ? 'border-[#e82c3b]/80 bg-gradient-to-r from-[#c41624]/24 via-[#26090e]/88 to-[#120407]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_10px_28px_rgba(200,25,39,0.22)]'
                : 'border-white/14 bg-gradient-to-r from-[#1c070b]/82 to-[#0a0305]/88 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_8px_20px_rgba(0,0,0,0.45)]'
            }`}
          >
            {/* Family member with prominent photo beside name */}
            <div className="flex items-center gap-3.5 min-w-0">
              <MemberPortrait
                name={member.name}
                photoPath={member.photoPath}
                size="sm"
                highlighted={isAssigned}
              />
              <span className="font-body text-2xl sm:text-[1.7rem] text-white truncate drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
                {member.name}
              </span>
              {isAssigned && (
                <button
                  type="button"
                  aria-label={member.name}
                  onClick={() => onChange(removeMemberFromRanking(safeRanking, member.id))}
                  className="btn-sb-icon ml-auto sm:ml-2 w-8 h-8 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Five custom glossy 3D rank jewels (1–5) */}
            <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
              {Array.from({ length: OPINION_LIMITS.RANKING_SLOTS }, (_, rankIdx) => {
                const occupant = safeRanking[rankIdx];
                const isMine = occupant === member.id;
                const isOccupiedByOther = occupant !== '' && !isMine;

                return (
                  <button
                    key={rankIdx}
                    type="button"
                    disabled={isOccupiedByOther}
                    aria-pressed={isMine}
                    onClick={() =>
                      onChange(assignMemberToRank(safeRanking, member.id, rankIdx))
                    }
                    className={`btn-sb w-11 h-11 sm:w-12 sm:h-12 rounded-2xl text-lg tabular-nums font-body ${
                      isMine
                        ? 'btn-sb-selected'
                        : isOccupiedByOther
                          ? 'btn-sb-disabled'
                          : 'btn-sb-secondary'
                    }`}
                  >
                    <span className="relative z-10">{RANK_LABELS[rankIdx]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
