import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Home,
  Lock,
  RotateCcw,
} from 'lucide-react';
import {
  APP_TITLE,
  FAMILY_MEMBERS,
  WATCH_ROOM_LIMITS,
  getMemberById,
  type FamilyMemberId,
  type OpinionRecord,
  type PresenceRecord,
  type WatchRoomRecord,
  type WatchVoteRecord,
} from '../types/family';
import {
  WRAPPED_NOT_READY_TEXT,
  buildPersonalWrappedSlides,
  evaluateWrappedReadiness,
} from '../logic/personalWrapped';
import { OPINION_QUESTIONS } from '../logic/opinions';
import {
  areAllFiveOnlineInRoom,
  getOnlineWatchMembers,
  hydrateSynchronizedSlides,
  tallyWatchVotesForRound,
} from '../logic/watchTogether';
import {
  advanceWatchRoomSlide,
  castWatchVote,
  ensureWatchRoomInitialized,
  resolveWatchVoteRound,
  restartWatchRoomSession,
  unlockWatchVotingIfReady,
  updatePresence,
} from '../data/firestoreService';
import { AppLogoMark } from './AppLogoIcons';
import { MemberPortrait } from './MemberPortrait';
import { StorybookButton } from './StorybookButton';
import { ChristmasLightsBorder, FloatingOrnaments } from './ChristmasDecorations';

interface WatchTogetherViewProps {
  activeMemberId: FamilyMemberId;
  ownerUid: string;
  opinions: OpinionRecord[];
  presence: PresenceRecord[];
  room: WatchRoomRecord | null;
  watchVotes: WatchVoteRecord[];
  onBackHome: () => void;
}

const FX_CLASSES = [
  'animate-wrapped-zoom',
  'animate-wrapped-slide-left',
  'animate-wrapped-tilt',
  'animate-wrapped-rise',
] as const;

interface AuraPalette {
  topBlob: string;
  bottomBlob: string;
  rippleTop: string;
  rippleBottom: string;
  barGradient: string;
}

const CATEGORY_PALETTES: readonly AuraPalette[] = [
  {
    topBlob: 'rgba(232,44,59,0.52)',
    bottomBlob: 'rgba(255,220,224,0.22)',
    rippleTop: 'rgba(232,44,59,0.48)',
    rippleBottom: 'rgba(255,255,255,0.28)',
    barGradient: 'linear-gradient(90deg,#c41624,#ff5967,#ffe4e7)',
  },
  {
    topBlob: 'rgba(182,18,56,0.56)',
    bottomBlob: 'rgba(232,76,56,0.34)',
    rippleTop: 'rgba(255,96,120,0.44)',
    rippleBottom: 'rgba(220,38,54,0.36)',
    barGradient: 'linear-gradient(90deg,#9e1132,#ff5470,#ffd0d8)',
  },
  {
    topBlob: 'rgba(154,20,36,0.58)',
    bottomBlob: 'rgba(255,190,175,0.26)',
    rippleTop: 'rgba(255,232,226,0.34)',
    rippleBottom: 'rgba(208,30,44,0.44)',
    barGradient: 'linear-gradient(90deg,#b81427,#f24b5c,#ffe6e0)',
  },
  {
    topBlob: 'rgba(216,32,48,0.54)',
    bottomBlob: 'rgba(130,14,48,0.48)',
    rippleTop: 'rgba(255,122,138,0.46)',
    rippleBottom: 'rgba(255,240,242,0.26)',
    barGradient: 'linear-gradient(90deg,#8c0c24,#e82c3b,#ffc7ce)',
  },
];

function getPalette(index: number): AuraPalette {
  return CATEGORY_PALETTES[Math.abs(index) % CATEGORY_PALETTES.length];
}

function getFxClass(index: number): string {
  return FX_CLASSES[Math.abs(index) % FX_CLASSES.length];
}

export function WatchTogetherView({
  activeMemberId,
  ownerUid,
  opinions,
  presence,
  room,
  watchVotes,
  onBackHome,
}: WatchTogetherViewProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [voteBusyId, setVoteBusyId] = useState<FamilyMemberId | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const initAttemptedRef = useRef(false);
  const unlockKeyRef = useRef<string | null>(null);
  const resolveKeyRef = useRef<string | null>(null);
  const navInFlightRef = useRef(false);
  const opinionsRef = useRef(opinions);
  opinionsRef.current = opinions;

  // Periodic local clock tick so stale heartbeats flip offline cleanly
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 3000);
    return () => window.clearInterval(timer);
  }, []);

  // Reliable heartbeat presence + disconnect handling
  useEffect(() => {
    if (!ownerUid) return;

    const sendHeartbeat = (isOnline: boolean) => {
      void updatePresence({
        memberId: activeMemberId,
        ownerUid,
        view: 'watch',
        isOnline,
      });
    };

    sendHeartbeat(document.visibilityState !== 'hidden');

    const heartbeatId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        sendHeartbeat(true);
      }
    }, WATCH_ROOM_LIMITS.HEARTBEAT_INTERVAL_MS);

    const handleVisibility = () => {
      sendHeartbeat(document.visibilityState === 'visible');
    };

    const handleLeave = () => {
      sendHeartbeat(false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handleLeave);
    window.addEventListener('beforeunload', handleLeave);

    return () => {
      window.clearInterval(heartbeatId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handleLeave);
      window.removeEventListener('beforeunload', handleLeave);
    };
  }, [activeMemberId, ownerUid]);

  // Ensure watchRoom/main exists once
  useEffect(() => {
    if (room || initAttemptedRef.current) return;
    initAttemptedRef.current = true;
    void ensureWatchRoomInitialized(activeMemberId).catch((err) => {
      setActionError(err instanceof Error ? err.message : String(err));
    });
  }, [room, activeMemberId]);

  const onlineIds = useMemo(
    () => getOnlineWatchMembers(presence, nowMs),
    [presence, nowMs],
  );
  const onlineSet = useMemo(() => new Set(onlineIds), [onlineIds]);
  const allFiveOnline = useMemo(
    () => areAllFiveOnlineInRoom(presence, nowMs),
    [presence, nowMs],
  );

  // Unlock voting stage strictly when all 5 authenticated members are online simultaneously
  useEffect(() => {
    if (!room || room.phase !== 'waiting' || !allFiveOnline) return;
    const attemptKey = `unlock_${room.revision}`;
    if (unlockKeyRef.current === attemptKey) return;
    unlockKeyRef.current = attemptKey;
    void unlockWatchVotingIfReady(activeMemberId);
  }, [room, allFiveOnline, activeMemberId]);

  const round = room?.round ?? 1;
  const eligibleCandidates = useMemo(
    () =>
      room && room.candidates.length > 0
        ? room.candidates
        : FAMILY_MEMBERS.map((m) => m.id),
    [room],
  );

  const tally = useMemo(
    () => tallyWatchVotesForRound(watchVotes, round, eligibleCandidates),
    [watchVotes, round, eligibleCandidates],
  );

  const myVote = useMemo(
    () =>
      watchVotes.find((v) => v.round === round && v.voterMemberId === activeMemberId)
        ?.candidateMemberId ?? null,
    [watchVotes, round, activeMemberId],
  );

  // Resolve voting round atomically once all 5 votes are submitted (handles ties via runoff)
  useEffect(() => {
    if (!room || room.phase !== 'voting' || !tally.allFiveVoted) return;
    const attemptKey = `resolve_${room.round}_${room.revision}`;
    if (resolveKeyRef.current === attemptKey) return;
    resolveKeyRef.current = attemptKey;

    if (tally.isTie && tally.leaders.length > 1) {
      void resolveWatchVoteRound({
        expectedRound: room.round,
        expectedRevision: room.revision,
        actorMemberId: activeMemberId,
        outcome: { kind: 'tie', tiedCandidates: tally.leaders },
      });
      return;
    }

    if (tally.winner) {
      const readiness = evaluateWrappedReadiness(opinionsRef.current, tally.winner, {
        shuffle: true,
      });
      const slideOrder = readiness.isReady
        ? buildPersonalWrappedSlides(readiness.categories).map((s) => s.id)
        : [];
      void resolveWatchVoteRound({
        expectedRound: room.round,
        expectedRevision: room.revision,
        actorMemberId: activeMemberId,
        outcome: {
          kind: 'winner',
          winnerMemberId: tally.winner,
          isReady: readiness.isReady,
          slideOrder,
        },
      });
    }
  }, [room, tally, activeMemberId]);

  const handleCastVote = useCallback(
    async (candidateMemberId: FamilyMemberId) => {
      if (!room || room.phase !== 'voting' || voteBusyId) return;
      if (!eligibleCandidates.includes(candidateMemberId)) return;
      if (myVote === candidateMemberId) return;
      setActionError(null);
      setVoteBusyId(candidateMemberId);
      try {
        await castWatchVote({
          round: room.round,
          voterMemberId: activeMemberId,
          voterUid: ownerUid,
          candidateMemberId,
        });
      } catch (err) {
        setActionError(err instanceof Error ? err.message : String(err));
      } finally {
        setVoteBusyId(null);
      }
    },
    [room, eligibleCandidates, voteBusyId, myVote, activeMemberId, ownerUid],
  );

  // Hydrate exact synchronized slides on every device from persisted slideOrder + Firestore opinions
  const selectedMemberId = room?.selectedMemberId || null;
  const selectedMember = selectedMemberId ? getMemberById(selectedMemberId) : undefined;
  const slides = useMemo(() => {
    if (!room || room.phase !== 'presenting' || !selectedMemberId) return [];
    return hydrateSynchronizedSlides(opinions, selectedMemberId, room.slideOrder);
  }, [room, opinions, selectedMemberId]);

  const maxIndex = Math.max(0, slides.length - 1);
  const slideIndex = room ? Math.max(0, Math.min(maxIndex, room.slideIndex)) : 0;
  const currentSlide = slides[slideIndex];
  const isFinale = currentSlide?.kind === 'finale';

  const handleStepSlide = useCallback(
    async (delta: -1 | 1) => {
      if (!room || room.phase !== 'presenting' || navInFlightRef.current) return;
      const targetIndex = Math.max(0, Math.min(maxIndex, slideIndex + delta));
      if (targetIndex === slideIndex) return;

      navInFlightRef.current = true;
      try {
        await advanceWatchRoomSlide({
          expectedSlideIndex: room.slideIndex,
          expectedRevision: room.revision,
          targetSlideIndex: targetIndex,
          maxIndex,
          actorMemberId: activeMemberId,
        });
      } finally {
        navInFlightRef.current = false;
      }
    },
    [room, maxIndex, slideIndex, activeMemberId],
  );

  const handleRestartSession = useCallback(async () => {
    setActionError(null);
    try {
      await restartWatchRoomSession({
        actorMemberId: activeMemberId,
        nextPhase: allFiveOnline ? 'voting' : 'waiting',
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    }
  }, [activeMemberId, allFiveOnline]);

  // Keyboard navigation during synchronized presentation
  useEffect(() => {
    if (!room || room.phase !== 'presenting') return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onBackHome();
        return;
      }
      if (event.key === 'ArrowRight' || event.key === ' ') {
        if (!isFinale) {
          event.preventDefault();
          void handleStepSlide(1);
        }
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        void handleStepSlide(-1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [room, isFinale, handleStepSlide, onBackHome]);

  const renderPresenceStrip = () => (
    <div className="flex items-center justify-center gap-2 sm:gap-2.5">
      {FAMILY_MEMBERS.map((member) => {
        const isOnline = onlineSet.has(member.id);
        return (
          <div
            key={member.id}
            title={member.name}
            aria-label={member.name}
            className="relative shrink-0 transition-all duration-300"
          >
            <div
              className={`rounded-full p-[2px] transition-all duration-300 ${
                isOnline
                  ? 'bg-gradient-to-b from-[#ff8f99] to-[#c41624] shadow-[0_0_16px_rgba(232,44,59,0.62)]'
                  : 'bg-white/15 opacity-45 grayscale'
              }`}
            >
              <MemberPortrait
                name={member.name}
                photoPath={member.photoPath}
                size="xs"
                highlighted={false}
                dimmed={!isOnline}
                className="!border-0"
              />
            </div>
            <span
              aria-hidden="true"
              className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-[#120408] ${
                isOnline
                  ? 'bg-[#ff4f5e] shadow-[0_0_8px_rgba(255,79,94,0.95)]'
                  : 'bg-[#5a484b]'
              }`}
            />
          </div>
        );
      })}
    </div>
  );

  const renderRippleBackdrop = (orb: AuraPalette, spinRing = false) => (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#0b0306] via-[#050103] to-[#110408]"
      />
      <div aria-hidden="true" className="christmas-grain pointer-events-none fixed inset-0 z-0" />
      <div
        aria-hidden="true"
        className="animate-aurora pointer-events-none fixed -top-32 left-1/2 -translate-x-1/2 w-[110vw] max-w-[920px] h-[380px] rounded-full blur-3xl z-0 transition-all duration-1000"
        style={{
          background: `radial-gradient(ellipse, ${orb.topBlob} 0%, transparent 70%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="animate-aurora pointer-events-none fixed -bottom-36 left-1/2 -translate-x-1/2 w-[105vw] max-w-[880px] h-[340px] rounded-full blur-3xl z-0 transition-all duration-1000"
        style={{
          background: `radial-gradient(ellipse, ${orb.bottomBlob} 0%, transparent 70%)`,
          animationDelay: '-6s',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 flex flex-col items-center justify-between overflow-hidden z-0"
      >
        <div className="relative w-full h-48 flex items-start justify-center -mt-20">
          <span
            className="animate-ripple absolute w-[260px] sm:w-[420px] h-[120px] rounded-[50%] border-[3px] blur-[1px] transition-colors duration-700"
            style={{ borderColor: orb.rippleTop }}
          />
          <span
            className="animate-ripple absolute w-[460px] sm:w-[700px] h-[190px] rounded-[50%] border-[2px] border-white/24 blur-[1px]"
            style={{ animationDelay: '-1.4s' }}
          />
          <span
            className="animate-ripple absolute w-[680px] sm:w-[1000px] h-[270px] rounded-[50%] border-[2px] blur-[1.5px] transition-colors duration-700"
            style={{ borderColor: orb.rippleBottom, animationDelay: '-2.8s' }}
          />
        </div>
        <div className="relative w-full h-48 flex items-end justify-center -mb-20">
          <span
            className="animate-ripple absolute w-[260px] sm:w-[420px] h-[120px] rounded-[50%] border-[3px] blur-[1px] transition-colors duration-700"
            style={{ borderColor: orb.rippleBottom, animationDelay: '-0.8s' }}
          />
          <span
            className="animate-ripple absolute w-[460px] sm:w-[700px] h-[190px] rounded-[50%] border-[2px] blur-[1px] transition-colors duration-700"
            style={{ borderColor: orb.rippleTop, animationDelay: '-2.1s' }}
          />
          <span
            className="animate-ripple absolute w-[680px] sm:w-[1000px] h-[270px] rounded-[50%] border-[2px] border-white/16 blur-[1.5px]"
            style={{ animationDelay: '-3.4s' }}
          />
        </div>
      </div>
      {spinRing && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden z-0"
        >
          <span className="animate-wrapped-ring-spin w-[340px] h-[340px] sm:w-[540px] sm:h-[540px] rounded-full border border-dashed border-white/14" />
          <span className="animate-ripple absolute w-[460px] h-[460px] sm:w-[680px] sm:h-[680px] rounded-full border border-[#e82c3b]/18" />
        </div>
      )}
    </>
  );

  // PHASE 3: SYNCHRONIZED FULL-SCREEN PRESENTATION
  if (room?.phase === 'presenting') {
    const paletteIndex =
      currentSlide?.kind === 'category' || currentSlide?.kind === 'answer'
        ? currentSlide.categoryIndex
        : 0;
    const palette = getPalette(paletteIndex);
    const activeCategoryIdx =
      currentSlide?.kind === 'category' || currentSlide?.kind === 'answer'
        ? currentSlide.categoryIndex
        : isFinale
          ? OPINION_QUESTIONS.length
          : -1;

    return (
      <section
        onClick={() => {
          if (!isFinale) void handleStepSlide(1);
        }}
        className={`relative min-h-[100dvh] w-full flex flex-col justify-between px-4 sm:px-8 lg:px-12 pt-5 pb-8 sm:pt-7 sm:pb-10 overflow-x-hidden ${
          !isFinale ? 'cursor-pointer' : ''
        }`}
      >
        {renderRippleBackdrop(palette, currentSlide?.kind === 'category' || isFinale)}

        <header className="relative z-30 w-full max-w-5xl mx-auto flex flex-col gap-4">
          <div aria-label="11" className="flex items-center gap-1.5 sm:gap-2 w-full">
            {OPINION_QUESTIONS.map((q, idx) => {
              const isPast = idx < activeCategoryIdx;
              const isCurrent = idx === activeCategoryIdx;
              const isFilledAnswer =
                currentSlide?.kind === 'answer' && isCurrent
                  ? (currentSlide.answerIndexInCategory + 1) /
                    Math.max(1, currentSlide.answerCountInCategory)
                  : isCurrent && currentSlide?.kind === 'category'
                    ? 0.08
                    : 0;

              return (
                <div
                  key={q.id}
                  className="flex-1 h-1.5 rounded-full bg-white/16 overflow-hidden"
                >
                  <div
                    className="h-full rounded-full transition-transform duration-500 origin-left"
                    style={{
                      background: palette.barGradient,
                      transform: `scaleX(${isPast || isFinale ? 1 : isCurrent ? isFilledAnswer : 0})`,
                    }}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              aria-label="Home"
              onClick={(e) => {
                e.stopPropagation();
                onBackHome();
              }}
              className="btn-sb-icon w-10 h-10 sm:w-11 sm:h-11 shrink-0"
            >
              <Home className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 px-3.5 py-1.5 rounded-full border border-white/16 bg-black/45 backdrop-blur-md">
              {selectedMember && (
                <span className="text-xs sm:text-sm text-white shrink-0">
                  {selectedMember.name}
                </span>
              )}
              <span aria-hidden="true" className="w-px h-4 bg-white/18" />
              {renderPresenceStrip()}
            </div>

            {!isFinale && currentSlide ? (
              <span className="text-xs sm:text-sm text-[#e7d6d8] tabular-nums px-3.5 py-1.5 rounded-full border border-white/18 bg-black/45 backdrop-blur-md shrink-0">
                {currentSlide.categoryIndex + 1} / {OPINION_QUESTIONS.length}
              </span>
            ) : (
              <div className="w-10 sm:w-11 shrink-0" />
            )}
          </div>
        </header>

        <div className="relative z-20 flex-1 w-full max-w-5xl mx-auto flex flex-col items-center justify-center py-8 sm:py-12 text-center">
          {currentSlide?.kind === 'category' && (
            <div
              key={currentSlide.id}
              className={`${getFxClass(currentSlide.categoryIndex)} flex flex-col items-center gap-6 px-2`}
            >
              <span className="inline-flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-full border border-white/30 bg-black/40 backdrop-blur-md text-xl sm:text-2xl text-white tabular-nums shadow-[0_0_28px_rgba(232,44,59,0.42)]">
                {String(currentSlide.question.number).padStart(2, '0')}
              </span>
              <h1 className="font-heading text-[clamp(2.6rem,7.8vw,6rem)] leading-[1.04] text-white tracking-wide max-w-4xl drop-shadow-[0_12px_42px_rgba(220,30,46,0.62)]">
                {currentSlide.question.title}
              </h1>
            </div>
          )}

          {currentSlide?.kind === 'answer' && (
            <div
              key={currentSlide.id}
              className="w-full max-w-4xl flex flex-col items-center gap-7 sm:gap-9 px-2"
            >
              <h2 className="font-heading text-[clamp(1.65rem,4vw,2.65rem)] leading-tight text-white/92 drop-shadow-[0_6px_24px_rgba(200,22,36,0.45)]">
                {currentSlide.question.title}
              </h2>

              <div
                className={`${getFxClass(
                  currentSlide.categoryIndex + currentSlide.answerIndexInCategory + 1,
                )} w-full surface-storybook invitation-frame rounded-[2.2rem] sm:rounded-[2.6rem] px-6 py-9 sm:px-12 sm:py-12 flex flex-col items-center gap-6 sm:gap-7`}
              >
                <div className="relative z-10 flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-3 rounded-[2.2rem] border border-white/16"
                  />
                  <MemberPortrait
                    name={currentSlide.answer.respondentName}
                    photoPath={currentSlide.answer.respondentPhotoPath}
                    size="xl"
                    highlighted
                  />
                </div>

                {currentSlide.answer.questionType === 'app' && currentSlide.answer.appId && (
                  <div
                    className="relative z-10 w-20 h-20 sm:w-24 sm:h-24 rounded-[1.75rem] flex items-center justify-center border border-white/30 shadow-[0_14px_38px_rgba(0,0,0,0.65),0_0_32px_rgba(232,44,59,0.28)] scale-[1.08]"
                    style={{ background: currentSlide.answer.appBg }}
                  >
                    <AppLogoMark appId={currentSlide.answer.appId} />
                  </div>
                )}

                {currentSlide.answer.questionType === 'ranking' &&
                  currentSlide.answer.rankPosition !== undefined && (
                    <div className="relative z-10 text-[clamp(4.2rem,13vw,8.5rem)] leading-none text-white tabular-nums drop-shadow-[0_10px_42px_rgba(232,44,59,0.72)]">
                      {currentSlide.answer.displayText}
                    </div>
                  )}

                <p className="relative z-10 text-[clamp(1.75rem,4.6vw,3.25rem)] leading-[1.2] text-white max-w-3xl break-words drop-shadow-[0_8px_28px_rgba(0,0,0,0.55)]">
                  <span className="text-[#f3cfd4]">
                    {currentSlide.answer.respondentName} said:{' '}
                  </span>
                  <span>{currentSlide.answer.displayText}</span>
                </p>

                <span className="relative z-10 text-xs sm:text-sm text-[#ccb8ba] tabular-nums">
                  {currentSlide.answerIndexInCategory + 1} / {currentSlide.answerCountInCategory}
                </span>
              </div>
            </div>
          )}

          {isFinale && (
            <div
              key="watch_finale"
              className="animate-wrapped-zoom flex flex-col items-center gap-7 sm:gap-9 px-3"
            >
              {selectedMember && (
                <div className="relative flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="animate-wrapped-glow absolute -inset-7 rounded-full bg-[radial-gradient(circle,rgba(232,44,59,0.55)_0%,transparent_70%)] blur-2xl"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute -inset-4 rounded-[2.6rem] border border-white/18"
                  />
                  <MemberPortrait
                    name={selectedMember.name}
                    photoPath={selectedMember.photoPath}
                    size="2xl"
                    highlighted
                  />
                </div>
              )}

              <h1 className="font-heading text-[clamp(2.8rem,7.5vw,5.4rem)] leading-[1.04] text-white drop-shadow-[0_10px_38px_rgba(232,44,59,0.6)]">
                {APP_TITLE}
              </h1>

              <div className="flex flex-wrap items-center justify-center gap-4">
                <StorybookButton
                  type="button"
                  variant="secondary"
                  idleFloat
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleRestartSession();
                  }}
                  className="min-h-[54px] px-7 text-base sm:text-lg rounded-[1.35rem]"
                >
                  <span className="btn-sb-icon-well w-8 h-8 shrink-0">
                    <RotateCcw className="w-4 h-4" />
                  </span>
                  <span>Replay</span>
                </StorybookButton>

                <StorybookButton
                  type="button"
                  variant="primary"
                  idleGlow
                  idleFloat
                  floatDelay="-2s"
                  shimmer
                  onClick={(e) => {
                    e.stopPropagation();
                    onBackHome();
                  }}
                  className="min-h-[54px] px-8 text-base sm:text-lg rounded-[1.35rem]"
                >
                  <span className="btn-sb-icon-well w-8 h-8 shrink-0">
                    <Home className="w-4 h-4" />
                  </span>
                  <span>Home</span>
                </StorybookButton>
              </div>
            </div>
          )}
        </div>

        {!isFinale && currentSlide && (
          <footer className="relative z-30 w-full max-w-5xl mx-auto flex flex-col gap-4">
            <div className="w-full h-1 rounded-full bg-white/12 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  background: palette.barGradient,
                  width: `${Math.round(((slideIndex + 1) / Math.max(1, slides.length)) * 100)}%`,
                }}
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <StorybookButton
                type="button"
                variant="secondary"
                disabled={slideIndex === 0}
                onClick={(e) => {
                  e.stopPropagation();
                  void handleStepSlide(-1);
                }}
                className="min-h-[46px] px-5 text-sm rounded-[1.25rem]"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </StorybookButton>

              <span className="text-xs sm:text-sm text-[#e7d6d8] tabular-nums">
                {slideIndex + 1} / {slides.length}
              </span>

              <StorybookButton
                type="button"
                variant="primary"
                onClick={(e) => {
                  e.stopPropagation();
                  void handleStepSlide(1);
                }}
                className="min-h-[46px] px-6 text-sm rounded-[1.25rem]"
              >
                <span>Next</span>
                <span className="btn-sb-icon-well w-6 h-6 shrink-0">
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </StorybookButton>
            </div>
          </footer>
        )}
      </section>
    );
  }

  // PHASE 4: NOT READY GATE (winner lacks an answer in at least 1 of 11 categories)
  if (room?.phase === 'not_ready') {
    return (
      <section className="relative min-h-[100dvh] w-full flex flex-col items-center justify-center px-5 sm:px-8 py-14 text-center overflow-x-hidden">
        {renderRippleBackdrop(CATEGORY_PALETTES[2], true)}

        <div className="relative z-20 w-full max-w-xl surface-storybook invitation-frame rounded-[2.25rem] p-8 sm:p-12 flex flex-col items-center animate-wrapped-zoom">
          <div className="relative z-10 flex flex-col items-center">
            {selectedMember && (
              <div className="mb-6">
                <MemberPortrait
                  name={selectedMember.name}
                  photoPath={selectedMember.photoPath}
                  size="lg"
                  highlighted
                />
              </div>
            )}

            <div className="w-16 h-16 rounded-full border border-white/24 bg-gradient-to-b from-[#5e1420] to-[#1d050a] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_0_34px_rgba(216,32,48,0.42),0_14px_30px_rgba(0,0,0,0.68)] flex items-center justify-center mb-6">
              <Clock className="w-7 h-7 text-[#ff8a95]" />
            </div>

            <h1 className="font-heading text-[clamp(1.9rem,5vw,3rem)] leading-[1.14] text-white mb-9 drop-shadow-[0_8px_28px_rgba(200,22,36,0.48)]">
              {WRAPPED_NOT_READY_TEXT}
            </h1>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <StorybookButton
                type="button"
                variant="secondary"
                idleFloat
                onClick={() => void handleRestartSession()}
                className="min-h-[54px] px-7 text-base rounded-[1.35rem]"
              >
                <span className="btn-sb-icon-well w-8 h-8 shrink-0">
                  <RotateCcw className="w-4 h-4" />
                </span>
                <span>Replay</span>
              </StorybookButton>

              <StorybookButton
                type="button"
                variant="primary"
                idleGlow
                idleFloat
                floatDelay="-2s"
                shimmer
                onClick={onBackHome}
                className="min-h-[54px] px-8 text-base rounded-[1.35rem]"
              >
                <span className="btn-sb-icon-well w-8 h-8 shrink-0">
                  <Home className="w-4 h-4" />
                </span>
                <span>Home</span>
              </StorybookButton>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // WAITING ROOM & VOTING ROOM
  const isVoting = room?.phase === 'voting';

  return (
    <section className="relative min-h-[100dvh] w-full flex flex-col px-4 sm:px-8 pt-12 pb-24 overflow-x-hidden">
      <FloatingOrnaments />
      <ChristmasLightsBorder />

      <div className="relative z-20 w-full max-w-5xl mx-auto flex items-center justify-between gap-4 mb-6">
        <button
          type="button"
          aria-label="Home"
          onClick={onBackHome}
          className="btn-sb-icon w-11 h-11 shrink-0"
        >
          <Home className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 px-4 py-2 rounded-full border border-white/18 bg-black/45 backdrop-blur-md">
          {!isVoting ? (
            <>
              <Lock className="w-4 h-4 text-[#f59ba3]" />
              <span className="text-sm sm:text-base text-white tabular-nums">
                {onlineIds.length} / {FAMILY_MEMBERS.length}
              </span>
            </>
          ) : (
            <>
              <span className="text-sm sm:text-base text-[#f5cdd1] tabular-nums">
                {room.round}
              </span>
              <span aria-hidden="true" className="w-px h-4 bg-white/18" />
              <span className="text-sm sm:text-base text-white tabular-nums">
                {tally.votedMemberIds.length} / {FAMILY_MEMBERS.length}
              </span>
            </>
          )}
        </div>

        <div className="w-11 shrink-0" />
      </div>

      <div className="relative z-20 flex-1 w-full max-w-4xl mx-auto flex flex-col items-center justify-center">
        <div className="w-full surface-storybook invitation-frame rounded-[2.25rem] sm:rounded-[2.6rem] p-6 sm:p-10 md:p-12 flex flex-col items-center">
          <h1 className="relative z-10 font-heading text-center text-[clamp(2.35rem,6.4vw,4.35rem)] leading-[1.06] text-white tracking-wide drop-shadow-[0_10px_36px_rgba(220,30,46,0.55)] mb-7 sm:mb-9">
            Wrapped watch together
          </h1>

          {actionError && (
            <div
              role="alert"
              className="relative z-10 mb-6 w-full max-w-lg px-4 py-3 rounded-2xl border border-[#ff6b78]/65 bg-[#5e0d17]/80 text-sm text-white text-center break-words"
            >
              {actionError}
            </div>
          )}

          {!isVoting ? (
            // PHASE 1: WAITING ROOM (locked until all 5 authenticated family members are online simultaneously)
            <div className="relative z-10 w-full flex flex-col items-center gap-7 sm:gap-9">
              <div className="w-14 h-14 rounded-full border border-white/24 bg-gradient-to-b from-[#4f101a] to-[#1a0509] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_0_26px_rgba(216,32,48,0.34),0_12px_24px_rgba(0,0,0,0.62)] flex items-center justify-center">
                <Lock className="w-6 h-6 text-[#ff8f99]" />
              </div>

              <div className="w-full grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 sm:gap-5">
                {FAMILY_MEMBERS.map((member) => {
                  const isOnline = onlineSet.has(member.id);
                  return (
                    <div
                      key={member.id}
                      className={`flex flex-col items-center gap-3 rounded-[1.6rem] p-3.5 sm:p-4 border transition-all duration-500 ${
                        isOnline
                          ? 'border-[#ff7c88]/65 bg-gradient-to-b from-[#4f0d18]/75 to-[#1d050a]/85 shadow-[0_0_28px_rgba(232,44,59,0.36),inset_0_1px_0_rgba(255,255,255,0.22)]'
                          : 'border-white/12 bg-black/30 opacity-60'
                      }`}
                    >
                      <div className="relative">
                        <MemberPortrait
                          name={member.name}
                          photoPath={member.photoPath}
                          size="lg"
                          highlighted={isOnline}
                          dimmed={!isOnline}
                        />
                        <span
                          aria-hidden="true"
                          className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-[#160408] transition-all duration-300 ${
                            isOnline
                              ? 'bg-[#ff4b5a] shadow-[0_0_12px_rgba(255,75,90,0.95)]'
                              : 'bg-[#4f3e42]'
                          }`}
                        />
                      </div>

                      <span className="text-base sm:text-lg text-white">
                        {member.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            // PHASE 2: VOTING (all 5 members in round 1; strictly tied candidates in runoff rounds)
            <div className="relative z-10 w-full flex flex-col items-center gap-7 sm:gap-8">
              {renderPresenceStrip()}

              <div
                className={`w-full grid gap-4 sm:gap-5 ${
                  eligibleCandidates.length === 2
                    ? 'grid-cols-2 max-w-md'
                    : eligibleCandidates.length === 3
                      ? 'grid-cols-2 sm:grid-cols-3 max-w-2xl'
                      : eligibleCandidates.length === 4
                        ? 'grid-cols-2 sm:grid-cols-4 max-w-3xl'
                        : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5'
                }`}
              >
                {eligibleCandidates.map((candidateId) => {
                  const member = getMemberById(candidateId);
                  if (!member) return null;
                  const isSelected = myVote === candidateId;
                  const voteCount = tally.counts[candidateId] ?? 0;
                  const isBusy = voteBusyId === candidateId;

                  return (
                    <button
                      key={candidateId}
                      type="button"
                      disabled={Boolean(voteBusyId)}
                      aria-pressed={isSelected}
                      onClick={() => void handleCastVote(candidateId)}
                      className={`btn-sb-card group relative flex flex-col items-center gap-3 p-3.5 sm:p-4 ${
                        isSelected
                          ? 'btn-sb-selected ring-2 ring-[#ff9da6]/85 shadow-[0_0_32px_rgba(232,44,59,0.52)]'
                          : ''
                      } ${isBusy ? 'opacity-80' : ''}`}
                    >
                      {voteCount > 0 && (
                        <span className="absolute top-2.5 right-2.5 z-20 min-w-[26px] h-[26px] px-1.5 rounded-full bg-gradient-to-b from-[#ff5e6c] to-[#b51424] border border-white/40 text-xs text-white tabular-nums flex items-center justify-center shadow-[0_4px_14px_rgba(232,44,59,0.55)]">
                          {voteCount}
                        </span>
                      )}

                      {isSelected && (
                        <span className="absolute top-2.5 left-2.5 z-20 w-[26px] h-[26px] rounded-full bg-white text-[#9e1120] flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.45)]">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}

                      <MemberPortrait
                        name={member.name}
                        photoPath={member.photoPath}
                        size="lg"
                        highlighted={isSelected}
                      />

                      <span className="text-base sm:text-lg text-white">
                        {member.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Compact voter status dots matching the 5 family members */}
              <div className="flex items-center justify-center gap-3">
                {FAMILY_MEMBERS.map((member) => {
                  const hasVoted = tally.votedMemberIds.includes(member.id);
                  return (
                    <div
                      key={member.id}
                      aria-label={member.name}
                      className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all duration-300 ${
                        hasVoted
                          ? 'border-[#ff9aa3] bg-gradient-to-b from-[#e82c3b] to-[#8f0f1c] text-white shadow-[0_0_16px_rgba(232,44,59,0.55)]'
                          : 'border-white/16 bg-white/5 text-white/30'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
