import {
  ChevronRight,
  Lock,
  LogOut,
  MessageSquareHeart,
  Settings,
  Sparkles,
  Tv,
} from 'lucide-react';
import {
  getMemberById,
  type AppView,
  type FamilyMemberId,
} from '../types/family';
import { ChristmasLightsBorder, FloatingOrnaments } from './ChristmasDecorations';
import { MemberPortrait } from './MemberPortrait';
import { StorybookButton } from './StorybookButton';

interface LandingPageProps {
  activeMemberId: FamilyMemberId | '';
  isAdmin: boolean;
  onNavigate: (view: AppView) => void;
  onSignOut: () => void;
}

export function LandingPage({
  activeMemberId,
  isAdmin,
  onNavigate,
  onSignOut,
}: LandingPageProps) {
  const member = activeMemberId ? getMemberById(activeMemberId) : undefined;
  const displayName = member?.name ?? 'Ovie';

  return (
    <section className="relative min-h-[100dvh] flex flex-col items-center justify-center px-4 sm:px-8 py-16 sm:py-20 overflow-x-hidden">
      <div aria-hidden="true" className="christmas-grain pointer-events-none fixed inset-0 z-0" />
      <FloatingOrnaments />
      <ChristmasLightsBorder />

      {/* Sculpted icon-only utility buttons cleared below top fairy lights */}
      <div className="fixed top-9 right-4 sm:top-10 sm:right-7 z-30 flex items-center gap-2.5">
        {isAdmin && (
          <button
            type="button"
            aria-label="Setup"
            onClick={() => onNavigate('setup')}
            className="btn-sb-icon w-11 h-11"
          >
            <Settings className="w-4 h-4" />
          </button>
        )}
        <button
          type="button"
          aria-label="Sign out"
          onClick={onSignOut}
          className="btn-sb-icon w-11 h-11"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>

      {/* Central elegant Christmas invitation panel */}
      <div className="relative z-20 w-full max-w-4xl surface-storybook invitation-frame rounded-[2.25rem] sm:rounded-[2.6rem] p-7 sm:p-12 lg:p-14 overflow-hidden">
        {/* Decorative warm hearth corner blooms */}
        <div
          aria-hidden="true"
          className="animate-wrapped-glow pointer-events-none absolute -top-24 left-1/4 -translate-x-1/2 w-[380px] h-[260px] rounded-full bg-[radial-gradient(ellipse,rgba(216,32,48,0.28)_0%,transparent_72%)] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-8 w-[340px] h-[220px] rounded-full bg-[radial-gradient(ellipse,rgba(148,14,28,0.24)_0%,transparent_70%)] blur-3xl"
        />

        {/* Delicate decorative 4-point filigree corners (zero text) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="rgba(255,228,232,0.45)"
          className="pointer-events-none absolute top-6 left-6 sm:top-7 sm:left-7 w-3.5 h-3.5 z-10"
        >
          <path d="M12 1L14 10L23 12L14 14L12 23L10 14L1 12L10 10L12 1Z" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="rgba(255,228,232,0.45)"
          className="pointer-events-none absolute top-6 right-6 sm:top-7 sm:right-7 w-3.5 h-3.5 z-10"
        >
          <path d="M12 1L14 10L23 12L14 14L12 23L10 14L1 12L10 10L12 1Z" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="rgba(255,228,232,0.45)"
          className="pointer-events-none absolute bottom-6 left-6 sm:bottom-7 sm:left-7 w-3.5 h-3.5 z-10"
        >
          <path d="M12 1L14 10L23 12L14 14L12 23L10 14L1 12L10 10L12 1Z" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="rgba(255,228,232,0.45)"
          className="pointer-events-none absolute bottom-6 right-6 sm:bottom-7 sm:right-7 w-3.5 h-3.5 z-10"
        >
          <path d="M12 1L14 10L23 12L14 14L12 23L10 14L1 12L10 10L12 1Z" />
        </svg>

        {/* Balanced split invitation hero */}
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-center md:justify-start gap-7 sm:gap-10 pb-8 sm:pb-10">
          {member && (
            <div className="relative shrink-0 flex items-center justify-center">
              {/* Heirloom concentric filigree rings framing portrait */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-3.5 rounded-[2.45rem] border border-white/14 bg-[radial-gradient(circle,rgba(208,28,44,0.22)_0%,transparent_72%)]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 rounded-[2.9rem] border border-[#e82c3b]/18"
              />
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="#FFFFFF"
                className="animate-bulb-twinkle pointer-events-none absolute -top-4 -right-3 w-4 h-4 opacity-80"
                style={{ animationDuration: '3.2s' }}
              >
                <path d="M12 1L14.2 9.8L23 12L14.2 14.2L12 23L9.8 14.2L1 12L9.8 9.8L12 1Z" />
              </svg>
              <MemberPortrait
                name={member.name}
                photoPath={member.photoPath}
                size="2xl"
                highlighted
              />
            </div>
          )}

          <div className="flex flex-col items-center md:items-start text-center md:text-left min-w-0">
            {/* Ornamental top hairline */}
            <div
              aria-hidden="true"
              className="mb-4 sm:mb-5 flex items-center gap-3 w-full max-w-[160px]"
            >
              <span className="h-px flex-1 bg-gradient-to-r from-transparent via-white/35 to-[#ff6b78]/80 md:from-[#ff6b78]/85 md:to-white/15" />
              <span className="w-2 h-2 rotate-45 bg-[#e82c3b] shadow-[0_0_12px_rgba(232,44,59,0.9)]" />
              <span className="h-px flex-1 bg-gradient-to-l from-transparent via-white/35 to-[#ff6b78]/80 md:hidden" />
            </div>

            <h1 className="font-heading text-[clamp(2.55rem,6vw,4.55rem)] leading-[1.03] text-white tracking-wide drop-shadow-[0_10px_32px_rgba(196,22,36,0.45)]">
              Merry Christmas {displayName}
            </h1>

            {/* Subtle matching bottom ornament bar */}
            <div
              aria-hidden="true"
              className="mt-5 flex items-center gap-2.5 w-28"
            >
              <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/35 md:from-white/40 md:to-transparent" />
              <span className="w-1.5 h-1.5 rounded-full bg-white/65" />
              <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/35 md:hidden" />
            </div>
          </div>
        </div>

        {/* Fine invitation divider separating welcome hero from portal deck */}
        <div
          aria-hidden="true"
          className="relative z-10 mb-7 sm:mb-9 flex items-center gap-4"
        >
          <span className="h-px flex-1 bg-gradient-to-r from-transparent via-white/18 to-white/28" />
          <span className="w-2 h-2 rounded-full border border-white/40 bg-[#c41624]/80 shadow-[0_0_12px_rgba(224,34,52,0.75)]" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent via-white/18 to-white/28" />
        </div>

        {/* Four distinctively crafted velvet-lacquer portal buttons */}
        <nav className="relative z-10 w-full grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          {/* Primary Featured Hero Portal */}
          <StorybookButton
            type="button"
            variant="primary"
            idleGlow
            idleFloat
            shimmer
            fullWidth
            onClick={() => onNavigate('wrapped')}
            className="sm:col-span-2 min-h-[78px] sm:min-h-[86px] rounded-[1.55rem] px-5 sm:px-7 py-4 text-lg sm:text-[1.4rem]"
          >
            <span className="w-full flex items-center justify-between gap-4">
              <span className="flex items-center gap-3.5 sm:gap-4 min-w-0 text-left">
                <span className="btn-sb-icon-well w-12 h-12 sm:w-13 sm:h-13 shrink-0">
                  <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-[#ffe8ea]" />
                </span>
                <span className="leading-tight tracking-wide break-words">
                  Your 2026 christmas wrapped
                </span>
              </span>
              <span className="btn-sb-icon-well w-9 h-9 shrink-0">
                <ChevronRight className="w-4 h-4 text-white/95" />
              </span>
            </span>
          </StorybookButton>

          {/* Secondary Smoked-Plum Portal */}
          <StorybookButton
            type="button"
            variant="secondary"
            idleFloat
            floatDelay="-1.8s"
            fullWidth
            onClick={() => onNavigate('opinion')}
            className="min-h-[74px] sm:min-h-[82px] rounded-[1.45rem] px-5 sm:px-6 py-4 text-base sm:text-lg"
          >
            <span className="w-full flex items-center justify-between gap-3">
              <span className="flex items-center gap-3.5 min-w-0 text-left">
                <span className="btn-sb-icon-well w-11 h-11 shrink-0">
                  <MessageSquareHeart className="w-5 h-5 text-[#ff8a95]" />
                </span>
                <span className="leading-snug break-words">Your opinion</span>
              </span>
              <ChevronRight className="w-4 h-4 shrink-0 text-white/60" />
            </span>
          </StorybookButton>

          {/* Secondary Mulled-Wine Garnet Portal */}
          <StorybookButton
            type="button"
            variant="garnet"
            idleFloat
            floatDelay="-3.4s"
            fullWidth
            onClick={() => onNavigate('watch')}
            className="min-h-[74px] sm:min-h-[82px] rounded-[1.45rem] px-5 sm:px-6 py-4 text-base sm:text-lg"
          >
            <span className="w-full flex items-center justify-between gap-3">
              <span className="flex items-center gap-3.5 min-w-0 text-left">
                <span className="btn-sb-icon-well w-11 h-11 shrink-0">
                  <Tv className="w-5 h-5 text-[#ffeaec]" />
                </span>
                <span className="leading-snug break-words">Wrapped watch together</span>
              </span>
              <ChevronRight className="w-4 h-4 shrink-0 text-white/60" />
            </span>
          </StorybookButton>

          {/* Disabled Recessed Quiz Slot */}
          <StorybookButton
            type="button"
            variant="disabled"
            disabled
            fullWidth
            tabIndex={-1}
            className="sm:col-span-2 min-h-[58px] rounded-[1.35rem] px-6 py-3 text-base sm:text-lg"
          >
            <span className="inline-flex items-center justify-center gap-3">
              <span className="btn-sb-icon-well w-8 h-8 shrink-0">
                <Lock className="w-3.5 h-3.5" />
              </span>
              <span>Quiz</span>
            </span>
          </StorybookButton>
        </nav>
      </div>
    </section>
  );
}
