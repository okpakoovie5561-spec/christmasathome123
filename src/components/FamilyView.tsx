import { ArrowRight } from 'lucide-react';
import {
  APP_TITLE,
  type AppView,
  type FamilyMemberId,
  type FamilyMemberRecord,
  type PresenceRecord,
  type QuestionRecord,
  type ResponseRecord,
  type VotingCategoryRecord,
} from '../types/family';
import { getAllMembersCompletion } from '../logic/questionnaire';
import { isPresenceFresh } from '../logic/multiplayer';
import { MemberPortrait } from './MemberPortrait';
import { StorybookButton } from './StorybookButton';

interface FamilyViewProps {
  members: FamilyMemberRecord[];
  activeMemberId: FamilyMemberId | '';
  questions: QuestionRecord[];
  responses: ResponseRecord[];
  categories: VotingCategoryRecord[];
  presence: PresenceRecord[];
  wrappedUnlocked: boolean;
  onNavigate: (view: AppView) => void;
}

export function FamilyView({
  members,
  activeMemberId,
  questions,
  responses,
  categories,
  presence,
  wrappedUnlocked,
  onNavigate,
}: FamilyViewProps) {
  const completionMap = getAllMembersCompletion(questions, responses);
  const presenceMap = new Map(presence.map((p) => [p.memberId, p]));
  const activeQuestionsCount = questions.filter((q) => q.isActive).length;

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-10 pb-20 sm:py-14 animate-rise">
      <div className="surface-storybook rounded-[2rem] p-6 sm:p-8 mb-8 sm:mb-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-12 w-72 h-44 rounded-full bg-[radial-gradient(ellipse,rgba(232,44,59,0.28)_0%,transparent_72%)] blur-2xl"
        />
        <div className="relative z-10">
          <h1 className="font-heading text-[clamp(2.4rem,5.4vw,4rem)] leading-[1.06] text-white drop-shadow-[0_6px_26px_rgba(200,22,36,0.42)]">
            {APP_TITLE}
          </h1>
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-sm text-[#d4c0c2] tabular-nums">
            <span>{members.length}</span>
            <span aria-hidden="true">·</span>
            <span>{activeQuestionsCount} Questions</span>
            <span aria-hidden="true">·</span>
            <span>{categories.length} Voting</span>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <StorybookButton
            type="button"
            variant="secondary"
            onClick={() => onNavigate('questionnaire')}
            className="min-h-[46px] px-5 text-sm whitespace-nowrap shrink-0"
          >
            Questions
            <ArrowRight className="w-4 h-4" />
          </StorybookButton>
          <StorybookButton
            type="button"
            variant="garnet"
            onClick={() => onNavigate('voting')}
            className="min-h-[46px] px-5 text-sm whitespace-nowrap shrink-0"
          >
            Voting
            <ArrowRight className="w-4 h-4" />
          </StorybookButton>
          {wrappedUnlocked && (
            <StorybookButton
              type="button"
              variant="primary"
              idleGlow
              onClick={() => onNavigate('wrapped')}
              className="min-h-[46px] px-5 text-sm whitespace-nowrap shrink-0"
            >
              Wrapped
              <ArrowRight className="w-4 h-4" />
            </StorybookButton>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
        {members.map((member) => {
          const stats = completionMap[member.id];
          const memberPresence = presenceMap.get(member.id);
          const isOnline = isPresenceFresh(memberPresence);
          const isMe = member.id === activeMemberId;

          return (
            <article
              key={member.id}
              className={`relative rounded-[1.85rem] border p-6 flex flex-col items-center text-center transition-all duration-300 backdrop-blur-xl overflow-hidden ${
                isMe
                  ? 'border-white/55 bg-gradient-to-b from-[#4f101a]/88 via-[#24070c]/92 to-[#100305]/96 shadow-[inset_0_1px_0_rgba(255,255,255,0.34),0_0_32px_rgba(232,44,59,0.34),0_18px_42px_rgba(0,0,0,0.68)]'
                  : isOnline
                    ? 'border-[#e82c3b]/55 bg-gradient-to-b from-[#360d14]/84 to-[#100306]/94 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_16px_38px_rgba(0,0,0,0.62)]'
                    : 'border-white/15 bg-gradient-to-b from-[#23090e]/78 to-[#0c0305]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_14px_32px_rgba(0,0,0,0.58)]'
              }`}
            >
              <div className="relative mb-4">
                <MemberPortrait
                  name={member.name}
                  photoPath={member.photoPath}
                  size="lg"
                  highlighted={isMe || isOnline}
                  dimmed={!isOnline && !isMe}
                />
                {isOnline && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-[#160508] bg-[#ff4b5a] shadow-[0_0_12px_rgba(255,75,90,0.95)]"
                  />
                )}
              </div>

              <h2 className="font-heading text-3xl text-white mb-1">{member.name}</h2>

              <div className="text-xs text-[#ccb8ba] tabular-nums flex items-center gap-1.5 mb-5">
                {isOnline ? (
                  <span className="text-white">Online</span>
                ) : (
                  <span>{member.ownerUid ? 'Saved' : 'Open'}</span>
                )}
                {activeQuestionsCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {stats.answered}/{stats.total}
                    </span>
                  </>
                )}
              </div>

              {activeQuestionsCount > 0 && (
                <div className="w-full h-2 rounded-full bg-black/55 border border-white/10 overflow-hidden mt-auto shadow-[inset_0_1px_3px_rgba(0,0,0,0.65)]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#c41624] via-[#e82c3b] to-[#ff7b86] transition-transform duration-300 origin-left"
                    style={{ transform: `scaleX(${Math.max(0, Math.min(1, stats.percent / 100))})` }}
                  />
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
