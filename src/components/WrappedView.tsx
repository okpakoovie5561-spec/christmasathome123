import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import {
  APP_TITLE,
  FAMILY_MEMBERS,
  type LiveSessionRecord,
  type PresenceRecord,
  type QuestionRecord,
  type ResponseRecord,
  type VoteRecord,
  type VotingCategoryRecord,
} from '../types/family';
import { buildWrappedSlides } from '../logic/wrapped';
import { isPresenceFresh } from '../logic/multiplayer';
import { MemberPortrait } from './MemberPortrait';
import { StorybookButton } from './StorybookButton';

interface WrappedViewProps {
  questions: QuestionRecord[];
  responses: ResponseRecord[];
  categories: VotingCategoryRecord[];
  votes: VoteRecord[];
  presence?: PresenceRecord[];
  liveSession: LiveSessionRecord | null;
  isAdmin: boolean;
  watchTogetherMode?: boolean;
  onSyncSlide: (nextIndex: number) => Promise<void>;
}

export function WrappedView({
  questions,
  responses,
  categories,
  votes,
  presence = [],
  liveSession,
  isAdmin,
  watchTogetherMode = false,
  onSyncSlide,
}: WrappedViewProps) {
  const slides = buildWrappedSlides({ questions, responses, categories, votes });
  const [localIndex, setLocalIndex] = useState(0);

  const isSynced = watchTogetherMode || Boolean(liveSession?.isSyncActive);
  const isUnlocked = Boolean(liveSession?.wrappedUnlocked) || isAdmin;

  useEffect(() => {
    if (isSynced && liveSession) {
      setLocalIndex(Math.max(0, Math.min(slides.length - 1, liveSession.currentSlideIndex)));
    }
  }, [isSynced, liveSession?.currentSlideIndex, slides.length]);

  const activeIndex = Math.max(0, Math.min(slides.length - 1, localIndex));
  const slide = slides[activeIndex];
  const canControl = isAdmin || !isSynced;

  const goTo = (index: number) => {
    const clamped = Math.max(0, Math.min(slides.length - 1, index));
    if (isAdmin && isSynced) {
      void onSyncSlide(clamped);
    } else if (canControl) {
      setLocalIndex(clamped);
    }
  };

  useEffect(() => {
    if (!isUnlocked) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') goTo(activeIndex + 1);
      if (event.key === 'ArrowLeft') goTo(activeIndex - 1);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isUnlocked, activeIndex, slides.length, isAdmin, isSynced]);

  if (!isUnlocked) {
    return (
      <section className="mx-auto max-w-2xl px-4 sm:px-6 py-20 text-center animate-page-enter">
        <div className="surface-storybook rounded-[2rem] p-10 sm:p-14 flex flex-col items-center overflow-hidden">
          <div
            aria-hidden="true"
            className="animate-wrapped-glow pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[360px] h-[220px] rounded-full bg-[radial-gradient(ellipse,rgba(232,44,59,0.38)_0%,transparent_72%)] blur-2xl"
          />
          <div className="relative z-10 w-20 h-20 rounded-full border border-white/25 bg-gradient-to-b from-[#5e1420] to-[#1e060b] shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_32px_rgba(232,44,59,0.38),0_12px_28px_rgba(0,0,0,0.65)] flex items-center justify-center mb-7">
            <Lock className="w-8 h-8 text-[#ff8f98]" />
          </div>
          <h1 className="relative z-10 font-heading text-4xl sm:text-5xl text-white mb-3 drop-shadow-[0_6px_26px_rgba(200,22,36,0.45)]">
            {APP_TITLE}
          </h1>
          <span className="relative z-10 text-sm sm:text-base text-[#d9c7c9]">
            {watchTogetherMode ? 'Wrapped watch together' : 'Your 2026 christmas wrapped'}
          </span>
        </div>
      </section>
    );
  }

  const presenceMap = new Map(presence.map((p) => [p.memberId, p]));

  return (
    <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-6 pb-20 sm:py-12">
      {/* Watch-together live family presence stage */}
      {watchTogetherMode && (
        <div className="surface-storybook mb-6 rounded-[1.75rem] px-4 py-4 sm:px-6 sm:py-5 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent"
          />
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-7">
            {FAMILY_MEMBERS.map((member) => {
              const isOnline = isPresenceFresh(presenceMap.get(member.id));
              return (
                <div
                  key={member.id}
                  className={`flex flex-col items-center gap-1.5 transition-all duration-300 ${
                    isOnline ? 'opacity-100 scale-[1.03]' : 'opacity-50 scale-[0.96]'
                  }`}
                >
                  <div className="relative">
                    <MemberPortrait
                      name={member.name}
                      photoPath={member.photoPath}
                      size="sm"
                      highlighted={isOnline}
                      dimmed={!isOnline}
                    />
                    <span
                      aria-hidden="true"
                      className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-[#160508] transition-all duration-300 ${
                        isOnline
                          ? 'bg-[#ff4b5a] shadow-[0_0_12px_rgba(255,75,90,0.95)]'
                          : 'bg-white/25'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-xs sm:text-sm tracking-wide transition-colors duration-200 ${
                      isOnline ? 'text-white' : 'text-[#a38f92]'
                    }`}
                  >
                    {member.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Glossy story progress jewel bars */}
      <div className="flex items-center gap-2 mb-5 px-1" role="tablist" aria-label="Wrapped">
        {slides.map((item, idx) => {
          const isCurrent = idx === activeIndex;
          const isPassed = idx < activeIndex;
          return (
            <button
              key={item.id}
              type="button"
              disabled={!canControl}
              aria-label={`${idx + 1} / ${slides.length}`}
              aria-current={isCurrent ? 'step' : undefined}
              onClick={() => goTo(idx)}
              className={`group relative flex-1 h-2.5 rounded-full overflow-hidden border transition-all duration-300 disabled:cursor-default ${
                isCurrent
                  ? 'border-white/55 bg-[#2b0910] shadow-[0_0_14px_rgba(232,44,59,0.55)]'
                  : isPassed
                    ? 'border-white/25 bg-[#1b060a]'
                    : 'border-white/12 bg-black/55 hover:border-white/30'
              }`}
            >
              <span
                className={`block h-full rounded-full transition-all duration-500 ${
                  isCurrent
                    ? 'bg-gradient-to-r from-[#ff4a59] via-[#e82c3b] to-[#ff8c95] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]'
                    : isPassed
                      ? 'bg-gradient-to-r from-[#c41624] to-[#e82c3b]'
                      : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Main grainy radial-ripple Wrapped slide (preserving temp1_147de517.mp4 visual language) */}
      <div
        key={slide.id}
        className="animate-wrapped-slide relative min-h-[540px] sm:min-h-[620px] rounded-[2.25rem] border border-white/20 bg-gradient-to-b from-[#110407] via-[#070204] to-[#120408] p-6 sm:p-11 lg:p-14 flex flex-col justify-between overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.24),inset_0_-1px_0_rgba(200,22,36,0.22),0_36px_110px_rgba(0,0,0,0.84),0_0_80px_rgba(160,16,28,0.2)]"
      >
        {/* Film grain texture */}
        <div aria-hidden="true" className="christmas-grain pointer-events-none absolute inset-0 z-0" />

        {/* Flowing crimson & pearl aurora clouds */}
        <div
          aria-hidden="true"
          className="animate-aurora pointer-events-none absolute -top-28 -left-16 w-[560px] h-[340px] rounded-full bg-[radial-gradient(ellipse,rgba(232,44,59,0.48)_0%,rgba(140,12,23,0.24)_45%,transparent_72%)] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="animate-aurora pointer-events-none absolute -bottom-32 -right-12 w-[560px] h-[320px] rounded-full bg-[radial-gradient(ellipse,rgba(255,235,237,0.18)_0%,rgba(200,22,36,0.38)_42%,transparent_72%)] blur-3xl"
          style={{ animationDelay: '-6s' }}
        />

        {/* Elliptical horizontal ripple bands inspired by temp1 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between overflow-hidden py-0"
        >
          <div className="relative w-full h-40 flex items-start justify-center -mt-20">
            <span className="animate-ripple absolute w-[240px] sm:w-[340px] h-[110px] rounded-[50%] border-[3px] border-[#e82c3b]/45 blur-[1px]" />
            <span
              className="animate-ripple absolute w-[420px] sm:w-[580px] h-[170px] rounded-[50%] border-[2px] border-white/24 blur-[1px]"
              style={{ animationDelay: '-1.4s' }}
            />
            <span
              className="animate-ripple absolute w-[620px] sm:w-[860px] h-[240px] rounded-[50%] border-[2px] border-[#c41624]/36 blur-[1.5px]"
              style={{ animationDelay: '-2.8s' }}
            />
          </div>
          <div className="relative w-full h-40 flex items-end justify-center -mb-20">
            <span
              className="animate-ripple absolute w-[240px] sm:w-[340px] h-[110px] rounded-[50%] border-[3px] border-white/28 blur-[1px]"
              style={{ animationDelay: '-0.8s' }}
            />
            <span
              className="animate-ripple absolute w-[420px] sm:w-[580px] h-[170px] rounded-[50%] border-[2px] border-[#e82c3b]/38 blur-[1px]"
              style={{ animationDelay: '-2.1s' }}
            />
            <span
              className="animate-ripple absolute w-[620px] sm:w-[860px] h-[240px] rounded-[50%] border-[2px] border-[#8c0c17]/40 blur-[1.5px]"
              style={{ animationDelay: '-3.5s' }}
            />
          </div>
        </div>

        {/* Concentric subtle halo rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
        >
          <span className="animate-ripple absolute w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] rounded-full border border-white/10" />
          <span
            className="animate-ripple absolute w-[540px] h-[540px] sm:w-[700px] sm:h-[700px] rounded-full border border-[#e82c3b]/16"
            style={{ animationDelay: '-2.4s' }}
          />
        </div>

        {/* Top hairline meta */}
        <div className="relative z-10 flex items-center justify-between gap-4 text-xs sm:text-sm text-[#decacc] tabular-nums">
          <span className="inline-flex items-center px-3.5 py-1.5 rounded-full border border-white/18 bg-black/45 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
            {activeIndex + 1} / {slides.length}
          </span>
          {watchTogetherMode && (
            <span className="inline-flex items-center px-4 py-1.5 rounded-full border border-[#e82c3b]/45 bg-[#3e0b14]/65 backdrop-blur-md text-white shadow-[0_0_18px_rgba(232,44,59,0.28)]">
              Wrapped watch together
            </span>
          )}
        </div>

        {/* Slide body */}
        <div className="relative z-10 my-auto py-8 sm:py-10">
          {slide.type === 'cover' && (
            <div className="text-center flex flex-col items-center">
              <h1 className="font-heading text-[clamp(3rem,8vw,5.75rem)] leading-[1.03] text-white mb-12 drop-shadow-[0_10px_38px_rgba(232,44,59,0.6)]">
                {slide.title}
              </h1>
              <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-7">
                {slide.members.map((member) => (
                  <div
                    key={member.id}
                    className="group flex flex-col items-center gap-2.5 transition-transform duration-300 hover:-translate-y-1.5"
                  >
                    <MemberPortrait
                      name={member.name}
                      photoPath={member.photoPath}
                      size="lg"
                      highlighted
                    />
                    <span className="font-body text-xl text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                      {member.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {slide.type === 'question' && (
            <div>
              <h2 className="font-heading text-[clamp(2.1rem,4.8vw,3.6rem)] leading-[1.08] text-white mb-9 max-w-3xl drop-shadow-[0_8px_28px_rgba(200,22,36,0.42)]">
                {slide.question.prompt}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {slide.answers.map((entry) => (
                  <div
                    key={entry.memberId}
                    className="rounded-[1.5rem] border border-white/18 bg-gradient-to-br from-[#2a0c13]/82 via-[#120508]/88 to-black/82 backdrop-blur-xl p-4 sm:p-5 flex items-start gap-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_14px_34px_rgba(0,0,0,0.58)]"
                  >
                    <MemberPortrait
                      name={
                        FAMILY_MEMBERS.find((m) => m.id === entry.memberId)?.name ?? 'Ovie'
                      }
                      photoPath={entry.photoPath}
                      size="md"
                    />
                    <div className="min-w-0 pt-0.5">
                      <div className="font-body text-2xl text-white mb-1 leading-tight">
                        {entry.name}
                      </div>
                      <p className="text-sm sm:text-base text-[#f1e5e6] break-words leading-relaxed">
                        {entry.value}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {slide.answers.length === 0 && (
                <div className="rounded-2xl border border-dashed border-white/18 bg-black/35 px-6 py-8 text-center">
                  <p className="text-base text-[#ccb8ba] tabular-nums">
                    0 / {FAMILY_MEMBERS.length}
                  </p>
                </div>
              )}
            </div>
          )}

          {slide.type === 'voting' && (
            <div>
              <h2 className="font-heading text-[clamp(2.2rem,5vw,3.9rem)] leading-[1.06] text-white mb-9 drop-shadow-[0_8px_30px_rgba(200,22,36,0.48)]">
                {slide.category.title}
              </h2>

              <div className="space-y-3.5">
                {[...FAMILY_MEMBERS]
                  .sort((a, b) => (slide.tally.counts[b.id] ?? 0) - (slide.tally.counts[a.id] ?? 0))
                  .map((member, rankIdx) => {
                    const count = slide.tally.counts[member.id] ?? 0;
                    const isWinner = slide.tally.winners.includes(member.id);
                    const ratio =
                      slide.tally.totalVotes > 0 ? count / slide.tally.totalVotes : 0;

                    return (
                      <div
                        key={member.id}
                        className={`rounded-[1.45rem] border px-4 py-3.5 sm:px-5 sm:py-4 flex items-center gap-4 backdrop-blur-xl transition-all duration-300 ${
                          isWinner
                            ? 'border-white/55 bg-gradient-to-r from-[#8f0d19]/75 via-[#c41624]/45 to-[#2b070e]/82 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_0_32px_rgba(232,44,59,0.42),0_16px_34px_rgba(0,0,0,0.6)]'
                            : 'border-white/15 bg-gradient-to-r from-[#1f080d]/78 to-[#0c0305]/82 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_10px_24px_rgba(0,0,0,0.48)]'
                        }`}
                      >
                        <span
                          className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-sm tabular-nums border ${
                            isWinner
                              ? 'border-white/75 bg-gradient-to-b from-[#ff4a59] to-[#a80f1c] text-white shadow-[0_0_14px_rgba(232,44,59,0.6)]'
                              : 'border-white/16 bg-black/50 text-[#cbb6b9]'
                          }`}
                        >
                          {rankIdx + 1}
                        </span>
                        <MemberPortrait
                          name={member.name}
                          photoPath={member.photoPath}
                          size="sm"
                          highlighted={isWinner}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-3 mb-2">
                            <span className="font-body text-2xl sm:text-3xl text-white truncate leading-none">
                              {member.name}
                            </span>
                            <span className="text-sm sm:text-base text-white tabular-nums shrink-0">
                              {count}
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-black/55 border border-white/10 overflow-hidden shadow-[inset_0_1px_3px_rgba(0,0,0,0.65)]">
                            <div
                              className={`h-full rounded-full transition-transform duration-500 origin-left ${
                                isWinner
                                  ? 'bg-gradient-to-r from-[#e82c3b] via-[#ff5966] to-[#ffd2d6] shadow-[0_0_12px_rgba(232,44,59,0.75)]'
                                  : 'bg-gradient-to-r from-[#8c0c17] to-[#e82c3b]'
                              }`}
                              style={{ transform: `scaleX(${ratio})` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {slide.type === 'summary' && (
            <div className="text-center">
              <h2 className="font-heading text-[clamp(2.8rem,7vw,5rem)] leading-[1.04] text-white mb-12 drop-shadow-[0_10px_34px_rgba(232,44,59,0.55)]">
                {slide.title}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                {slide.counts.map((item) => {
                  const member = FAMILY_MEMBERS.find((m) => m.id === item.memberId)!;
                  return (
                    <div
                      key={item.memberId}
                      className="rounded-[1.6rem] border border-white/18 bg-gradient-to-b from-[#2f0d14]/84 to-[#0d0306]/90 backdrop-blur-xl p-5 flex flex-col items-center gap-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_16px_38px_rgba(0,0,0,0.6)]"
                    >
                      <MemberPortrait
                        name={member.name}
                        photoPath={item.photoPath}
                        size="md"
                        highlighted
                      />
                      <span className="font-body text-2xl text-white">{item.name}</span>
                      <div className="text-xs sm:text-sm text-[#d9c7c9] tabular-nums">
                        {item.answered} · {item.wins}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Navigation controls */}
        <div className="relative z-10 flex items-center justify-between gap-4 pt-5 border-t border-white/14">
          <StorybookButton
            type="button"
            variant="secondary"
            disabled={!canControl || activeIndex === 0}
            onClick={() => goTo(activeIndex - 1)}
            className="min-h-[48px] px-6 text-sm sm:text-base"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </StorybookButton>

          <StorybookButton
            type="button"
            variant="primary"
            idleGlow={canControl && activeIndex < slides.length - 1}
            shimmer={canControl && activeIndex < slides.length - 1}
            disabled={!canControl || activeIndex >= slides.length - 1}
            onClick={() => goTo(activeIndex + 1)}
            className="min-h-[50px] px-6 sm:px-7 text-sm sm:text-base rounded-[1.35rem]"
          >
            <span>Next</span>
            <span className="btn-sb-icon-well w-7 h-7 shrink-0">
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </StorybookButton>
        </div>
      </div>
    </section>
  );
}
