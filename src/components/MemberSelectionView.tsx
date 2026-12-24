import {
  APP_TITLE,
  type FamilyMemberId,
  type FamilyMemberRecord,
} from '../types/family';
import { MemberPortrait } from './MemberPortrait';

interface MemberSelectionViewProps {
  members: FamilyMemberRecord[];
  currentUid: string;
  isClaiming: boolean;
  error: string | null;
  onClaim: (memberId: FamilyMemberId) => void;
  onSignOut: () => void;
  onOpenSetup?: () => void;
}

export function MemberSelectionView({
  members,
  currentUid,
  isClaiming,
  error,
  onClaim,
  onSignOut,
  onOpenSetup,
}: MemberSelectionViewProps) {
  return (
    <main className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4 sm:px-6 py-12">
      <div className="w-full max-w-4xl text-center animate-rise">
        <h1 className="font-heading text-[clamp(2.25rem,5vw,3.75rem)] leading-tight text-white mb-10">
          {APP_TITLE}
        </h1>

        {error && (
          <div
            role="alert"
            className="mx-auto mb-8 max-w-md px-4 py-3 rounded-xl border border-[#c81d25]/60 bg-[#c81d25]/15 text-sm text-white"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6 mb-10">
          {members.map((member) => {
            const isMine = member.ownerUid === currentUid && currentUid !== '';
            const isTaken = member.ownerUid !== '' && !isMine;

            return (
              <button
                key={member.id}
                type="button"
                disabled={isClaiming || isTaken}
                onClick={() => onClaim(member.id)}
                className={`group flex flex-col items-center gap-3 p-5 rounded-2xl border transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                  isMine
                    ? 'border-[#c81d25] bg-[#1d1214]'
                    : isTaken
                      ? 'border-white/10 bg-[#140d0e]/50 opacity-50 cursor-not-allowed'
                      : 'border-white/12 bg-[#140d0e] hover:border-[#c81d25] hover:bg-[#1d1214] hover:-translate-y-0.5'
                }`}
              >
                <MemberPortrait
                  name={member.name}
                  photoPath={member.photoPath}
                  size="lg"
                  highlighted={isMine}
                />
                <span className="font-body text-2xl text-white">{member.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-3">
          {onOpenSetup && (
            <button
              type="button"
              onClick={onOpenSetup}
              className="min-h-[44px] px-6 py-2 rounded-lg bg-[#c81d25] hover:bg-[#e02831] text-sm text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Setup
            </button>
          )}
          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[44px] px-6 py-2 rounded-lg border border-white/20 text-sm text-[#dfd8d8] hover:text-white hover:border-white/40 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Sign out
          </button>
        </div>
      </div>
    </main>
  );
}
