import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  Home,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  APP_TITLE,
  getMemberById,
  type FamilyMemberId,
  type OpinionRecord,
} from '../types/family';
import {
  WRAPPED_INTRO_TEXT,
  WRAPPED_NOT_READY_TEXT,
  buildPersonalWrappedSlides,
  evaluateWrappedReadiness,
  type PersonalWrappedSlide,
} from '../logic/personalWrapped';
import { OPINION_QUESTIONS } from '../logic/opinions';
import { AppLogoMark } from './AppLogoIcons';
import { MemberPortrait } from './MemberPortrait';
import { StorybookButton } from './StorybookButton';

interface PersonalWrappedViewProps {
  opinions: OpinionRecord[];
  targetMemberId: FamilyMemberId;
  onBackHome: () => void;
}

const INTRO_DURATION_MS = 3000;
const CATEGORY_DURATION_MS = 2500;
const ANSWER_DURATION_MS = 4800;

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

// Cohesive dark luxury Christmas Wrapped color shifts echoing temp1 kinetic energy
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

export function PersonalWrappedView({
  opinions,
  targetMemberId,
  onBackHome,
}: PersonalWrappedViewProps) {
  const [phase, setPhase] = useState<'intro' | 'not_ready' | 'playing'>('intro');
  const [slides, setSlides] = useState<PersonalWrappedSlide[]>([]);
  const [slideIndex, setSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const opinionsRef = useRef(opinions);
  opinionsRef.current = opinions;

  const targetMember = getMemberById(targetMemberId);
  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
    [],
  );

  const startOrGate = useCallback(() => {
    const result = evaluateWrappedReadiness(opinionsRef.current, targetMemberId, {
      shuffle: true,
    });
    if (!result.isReady) {
      setSlides([]);
      setSlideIndex(0);
      setPhase('not_ready');
      return;
    }
    const built = buildPersonalWrappedSlides(result.categories);
    setSlides(built);
    setSlideIndex(0);
    setPaused(false);
    setPhase('playing');
  }, [targetMemberId]);

  // Animated intro auto-advances into readiness gate
  useEffect(() => {
    if (phase !== 'intro') return;
    if (reducedMotion) return;
    const timer = window.setTimeout(startOrGate, INTRO_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [phase, reducedMotion, startOrGate]);

  const currentSlide = phase === 'playing' ? slides[slideIndex] : undefined;
  const isFinale = currentSlide?.kind === 'finale';
  const activeDurationMs =
    currentSlide?.kind === 'category' ? CATEGORY_DURATION_MS : ANSWER_DURATION_MS;

  const advance = useCallback(() => {
    if (phase === 'intro') {
      startOrGate();
      return;
    }
    if (phase !== 'playing') return;
    setSlideIndex((prev) => (prev < slides.length - 1 ? prev + 1 : prev));
  }, [phase, slides.length, startOrGate]);

  const goBack = useCallback(() => {
    if (phase !== 'playing') return;
    setSlideIndex((prev) => (prev > 0 ? prev - 1 : 0));
  }, [phase]);

  // Auto-advance timer for category and answer slides
  useEffect(() => {
    if (phase !== 'playing' || !currentSlide || isFinale || paused || reducedMotion) {
      return;
    }
    const timer = window.setTimeout(() => {
      setSlideIndex((prev) => (prev < slides.length - 1 ? prev + 1 : prev));
    }, activeDurationMs);
    return () => window.clearTimeout(timer);
  }, [phase, slideIndex, currentSlide, isFinale, paused, reducedMotion, activeDurationMs, slides.length]);

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onBackHome();
        return;
      }
      if (event.key === 'ArrowRight' || event.key === ' ') {
        event.preventDefault();
        if (phase === 'intro' || (phase === 'playing' && !isFinale)) {
          advance();
        }
        return;
      }
      if (event.key === 'ArrowLeft' && phase === 'playing') {
        event.preventDefault();
        goBack();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [phase, isFinale, advance, goBack, onBackHome]);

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

  // Shared dramatic dark grainy radial-ripple backdrop (temp1 signature)
  const renderBackdrop = (orb: AuraPalette, spinRing = false) => (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#0b0306] via-[#050103] to-[#110408]"
      />
      <div aria-hidden="true" className="christmas-grain pointer-events-none fixed inset-0 z-0" />

      {/* Flowing aurora clouds */}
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

      {/* Signature temp1 top & bottom elliptical horizontal ripples */}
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

      {/* Subtle orbiting geometric halo */}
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

  // INTRO SCREEN
  if (phase === 'intro') {
    return (
      <section
        onClick={startOrGate}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') startOrGate();
        }}
        className="relative min-h-[100dvh] w-full flex flex-col items-center justify-center px-6 sm:px-10 py-14 text-center overflow-x-hidden cursor-pointer select-none"
      >
        {renderBackdrop(CATEGORY_PALETTES[0], true)}

        {/* Top-left exit button */}
        <button
          type="button"
          aria-label="Home"
          onClick={(e) => {
            e.stopPropagation();
            onBackHome();
          }}
          className="btn-sb-icon fixed top-6 left-5 sm:top-8 sm:left-8 z-30 w-11 h-11"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="relative z-20 max-w-4xl flex flex-col items-center">
          <div className="animate-wrapped-zoom">
            <h1 className="font-heading text-[clamp(2.65rem,7.8vw,5.8rem)] leading-[1.06] text-white tracking-wide drop-shadow-[0_12px_46px_rgba(232,44,59,0.68)]">
              {WRAPPED_INTRO_TEXT}
            </h1>
          </div>

          <div
            aria-hidden="true"
            className="mt-10 w-44 sm:w-56 h-1.5 rounded-full bg-white/14 overflow-hidden"
          >
            <div
              className="wrapped-progress-bar h-full rounded-full"
              style={{
                background: CATEGORY_PALETTES[0].barGradient,
                animationDuration: `${INTRO_DURATION_MS}ms`,
              }}
            />
          </div>
        </div>
      </section>
    );
  }

  // READINESS GATE (blocked when any of the 11 categories has zero valid answers)
  if (phase === 'not_ready') {
    return (
      <section className="relative min-h-[100dvh] w-full flex flex-col items-center justify-center px-5 sm:px-8 py-14 text-center overflow-x-hidden">
        {renderBackdrop(CATEGORY_PALETTES[2], true)}

        <div className="relative z-20 w-full max-w-xl surface-storybook invitation-frame rounded-[2.25rem] p-8 sm:p-12 flex flex-col items-center animate-wrapped-zoom">
          <div className="relative z-10 flex flex-col items-center">
            <div className="w-20 h-20 rounded-full border border-white/24 bg-gradient-to-b from-[#5e1420] to-[#1d050a] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_0_34px_rgba(216,32,48,0.42),0_14px_30px_rgba(0,0,0,0.68)] flex items-center justify-center mb-7">
              <Clock className="w-8 h-8 text-[#ff8a95]" />
            </div>

            <h1 className="font-heading text-[clamp(2rem,5.2vw,3.1rem)] leading-[1.14] text-white mb-9 drop-shadow-[0_8px_28px_rgba(200,22,36,0.48)]">
              {WRAPPED_NOT_READY_TEXT}
            </h1>

            <StorybookButton
              type="button"
              variant="primary"
              idleGlow
              idleFloat
              shimmer
              onClick={onBackHome}
              className="min-h-[58px] px-9 py-3.5 text-lg rounded-[1.4rem]"
            >
              <span className="btn-sb-icon-well w-8 h-8 shrink-0">
                <Home className="w-4 h-4" />
              </span>
              <span>Home</span>
            </StorybookButton>
          </div>
        </div>
      </section>
    );
  }

  // FULL-SCREEN SPOTIFY-WRAPPED PRESENTATION
  return (
    <section
      onClick={() => {
        if (!isFinale) advance();
      }}
      className={`relative min-h-[100dvh] w-full flex flex-col justify-between px-4 sm:px-8 lg:px-12 pt-5 pb-8 sm:pt-7 sm:pb-10 overflow-x-hidden ${
        !isFinale ? 'cursor-pointer' : ''
      }`}
    >
      {renderBackdrop(palette, currentSlide?.kind === 'category' || isFinale)}

      {/* Top story progress bars + minimal controls */}
      <header className="relative z-30 w-full max-w-5xl mx-auto flex flex-col gap-4">
        <div
          aria-label="11"
          className="flex items-center gap-1.5 sm:gap-2 w-full"
        >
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

          {!isFinale && currentSlide && (
            <span className="text-xs sm:text-sm text-[#e7d6d8] tabular-nums px-3.5 py-1.5 rounded-full border border-white/18 bg-black/45 backdrop-blur-md">
              {currentSlide.categoryIndex + 1} / {OPINION_QUESTIONS.length}
            </span>
          )}

          {!isFinale ? (
            <button
              type="button"
              aria-label={paused ? 'Play' : 'Pause'}
              onClick={(e) => {
                e.stopPropagation();
                setPaused((prev) => !prev);
              }}
              className="btn-sb-icon w-10 h-10 sm:w-11 sm:h-11 shrink-0"
            >
              {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
          ) : (
            <div className="w-10 sm:w-11" />
          )}
        </div>
      </header>

      {/* Center Kinetic Stage */}
      <div className="relative z-20 flex-1 w-full max-w-5xl mx-auto flex flex-col items-center justify-center py-8 sm:py-12 text-center">
        {/* Category Title Transition Slide */}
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

        {/* Single Respondent Answer Slide (every valid answer shown exactly once) */}
        {currentSlide?.kind === 'answer' && (
          <div
            key={currentSlide.id}
            className="w-full max-w-4xl flex flex-col items-center gap-7 sm:gap-9 px-2"
          >
            {/* Category heading */}
            <h2 className="font-heading text-[clamp(1.65rem,4vw,2.65rem)] leading-tight text-white/92 drop-shadow-[0_6px_24px_rgba(200,22,36,0.45)]">
              {currentSlide.question.title}
            </h2>

            {/* Animated answer presentation */}
            <div
              className={`${getFxClass(
                currentSlide.categoryIndex + currentSlide.answerIndexInCategory + 1,
              )} w-full surface-storybook invitation-frame rounded-[2.2rem] sm:rounded-[2.6rem] px-6 py-9 sm:px-12 sm:py-12 flex flex-col items-center gap-6 sm:gap-7`}
            >
              {/* Supplied family photograph prominently framing respondent */}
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

              {/* Optional visual centerpiece for App logo or Ranking ordinal */}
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

              {/* Exact single attribution line: "Person name said: What they said" */}
              <p className="relative z-10 text-[clamp(1.75rem,4.6vw,3.25rem)] leading-[1.2] text-white max-w-3xl break-words drop-shadow-[0_8px_28px_rgba(0,0,0,0.55)]">
                <span className="text-[#f3cfd4]">
                  {currentSlide.answer.respondentName} said:{' '}
                </span>
                <span>{currentSlide.answer.displayText}</span>
              </p>

              {/* Respondent slide counter inside category */}
              <span className="relative z-10 text-xs sm:text-sm text-[#ccb8ba] tabular-nums">
                {currentSlide.answerIndexInCategory + 1} / {currentSlide.answerCountInCategory}
              </span>
            </div>
          </div>
        )}

        {/* Finale Slide (inspired by temp1 closing orb frame) */}
        {isFinale && (
          <div
            key="finale"
            className="animate-wrapped-zoom flex flex-col items-center gap-7 sm:gap-9 px-3"
          >
            {targetMember && (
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
                  name={targetMember.name}
                  photoPath={targetMember.photoPath}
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
                  setPhase('intro');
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

      {/* Bottom slim auto-advance timer & prev/next skip controls */}
      {!isFinale && currentSlide && (
        <footer className="relative z-30 w-full max-w-5xl mx-auto flex flex-col gap-4">
          <div className="w-full h-1 rounded-full bg-white/12 overflow-hidden">
            {!paused && !reducedMotion && (
              <div
                key={`timer_${currentSlide.id}`}
                className="wrapped-progress-bar h-full rounded-full"
                style={{
                  background: palette.barGradient,
                  animationDuration: `${activeDurationMs}ms`,
                }}
              />
            )}
          </div>

          <div className="flex items-center justify-between gap-4">
            <StorybookButton
              type="button"
              variant="secondary"
              disabled={slideIndex === 0}
              onClick={(e) => {
                e.stopPropagation();
                goBack();
              }}
              className="min-h-[46px] px-5 text-sm rounded-[1.25rem]"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </StorybookButton>

            <StorybookButton
              type="button"
              variant="primary"
              onClick={(e) => {
                e.stopPropagation();
                advance();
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
