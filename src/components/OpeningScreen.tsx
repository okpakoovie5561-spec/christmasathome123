import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react';
import {
  APP_TITLE,
  type FamilyMemberId,
  type FamilyMemberRecord,
} from '../types/family';
import {
  ChristmasLightsBorder,
  CrossedCandyCanes,
  FloatingOrnaments,
} from './ChristmasDecorations';
import { MemberPortrait } from './MemberPortrait';
import { StorybookButton } from './StorybookButton';

interface OpeningScreenProps {
  members: FamilyMemberRecord[];
  isSigningIn: boolean;
  isClaiming: boolean;
  error: string | null;
  onLogin: (memberId: FamilyMemberId, password: string) => Promise<boolean>;
  onClearError: () => void;
}

export function OpeningScreen({
  members,
  isSigningIn,
  isClaiming,
  error,
  onLogin,
  onClearError,
}: OpeningScreenProps) {
  const [stage, setStage] = useState<'intro' | 'cta' | 'select' | 'password'>('intro');
  const [selectedId, setSelectedId] = useState<FamilyMemberId | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setStage('cta');
      return;
    }
    const timer = window.setTimeout(() => {
      setStage((prev) => (prev === 'intro' ? 'cta' : prev));
    }, 2400);
    return () => window.clearTimeout(timer);
  }, []);

  const selectedMember = selectedId ? members.find((m) => m.id === selectedId) : undefined;

  const handleChooseMember = (memberId: FamilyMemberId) => {
    onClearError();
    setPassword('');
    setShowPassword(false);
    setSelectedId(memberId);
    setStage('password');
  };

  const handleBackToNames = () => {
    onClearError();
    setPassword('');
    setShowPassword(false);
    setStage('select');
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedId || isSigningIn || isClaiming) return;
    await onLogin(selectedId, password);
  };

  return (
    <main className="relative z-10 min-h-[100dvh] flex flex-col items-center justify-center px-4 sm:px-8 pt-10 pb-14 sm:py-14 overflow-x-hidden">
      <div aria-hidden="true" className="christmas-grain pointer-events-none fixed inset-0 z-0" />
      <FloatingOrnaments />
      <ChristmasLightsBorder />

      <div className="relative z-20 w-full max-w-5xl flex flex-col items-center text-center">
        <div
          className={`w-full flex flex-col items-center transition-all duration-500 ${
            stage === 'select' || stage === 'password'
              ? 'scale-[0.82] sm:scale-[0.88] -my-2 sm:my-0 mb-3 sm:mb-5'
              : 'mb-6 sm:mb-8'
          }`}
        >
          <CrossedCandyCanes className="scale-[0.86] sm:scale-100 -mb-2 sm:mb-2" />

          <h1 className="animate-title-reveal font-heading text-[clamp(2.45rem,7.2vw,5.6rem)] leading-[1.04] text-white tracking-wide max-w-[14ch] sm:max-w-none drop-shadow-[0_10px_38px_rgba(216,28,44,0.52)]">
            {APP_TITLE}
          </h1>

          {/* Subtle ornamental divider beneath title */}
          <div
            aria-hidden="true"
            className="animate-title-reveal mt-4 sm:mt-5 flex items-center justify-center gap-3 w-36 sm:w-44"
          >
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/40" />
            <span className="w-1.5 h-1.5 rotate-45 bg-[#e82c3b] shadow-[0_0_10px_rgba(232,44,59,0.9)]" />
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/40" />
          </div>
        </div>

        {/* Phase 2: Art-directed velvet-lacquer login button kept comfortably above fold */}
        {stage === 'cta' && (
          <div className="animate-page-enter w-full flex justify-center pb-2">
            <StorybookButton
              type="button"
              variant="primary"
              idleGlow
              idleFloat
              shimmer
              onClick={() => setStage('select')}
              className="min-h-[60px] sm:min-h-[66px] px-7 sm:px-10 py-3.5 sm:py-4 text-base sm:text-xl rounded-[1.5rem] max-w-full"
            >
              <span>Login with your name</span>
              <span className="btn-sb-icon-well w-8 h-8 sm:w-9 sm:h-9 shrink-0">
                <ArrowRight className="w-4 h-4" />
              </span>
            </StorybookButton>
          </div>
        )}

        {/* Phase 3: Custom storybook family member portrait cards */}
        {stage === 'select' && (
          <div className="animate-page-enter surface-storybook invitation-frame w-full rounded-[2rem] p-5 sm:p-8">
            <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-5">
              {members.map((member, index) => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => handleChooseMember(member.id)}
                  style={{ animationDelay: `${index * 45}ms` }}
                  className="btn-sb-card animate-rise rounded-[1.6rem] p-4 sm:p-5 flex flex-col items-center gap-3 group"
                >
                  <MemberPortrait
                    name={member.name}
                    photoPath={member.photoPath}
                    size="lg"
                    className="group-hover:scale-[1.05]"
                  />
                  <span className="font-body text-2xl sm:text-3xl text-white tracking-wide drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)]">
                    {member.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Phase 4: Inline password login chamber */}
        {stage === 'password' && selectedMember && (
          <form
            onSubmit={handleSubmit}
            className="animate-page-enter surface-storybook invitation-frame w-full max-w-md rounded-[2rem] p-6 sm:p-9"
          >
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-6">
                <button
                  type="button"
                  aria-label="Back"
                  onClick={handleBackToNames}
                  className="btn-sb-icon w-11 h-11"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <h2 className="font-heading text-3xl sm:text-4xl text-white drop-shadow-[0_4px_14px_rgba(232,44,59,0.4)]">
                  {selectedMember.name}
                </h2>
                <div className="w-11" />
              </div>

              <div className="flex justify-center mb-7">
                <div className="relative flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-3 rounded-[2.45rem] border border-white/14"
                  />
                  <MemberPortrait
                    name={selectedMember.name}
                    photoPath={selectedMember.photoPath}
                    size="2xl"
                    highlighted
                  />
                </div>
              </div>

              <div className="relative mb-5">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  autoFocus
                  autoComplete="current-password"
                  aria-label="Password"
                  placeholder="Password"
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) onClearError();
                  }}
                  className="input-storybook w-full min-h-[56px] rounded-2xl pl-5 pr-14 py-3 text-base sm:text-lg text-white placeholder:text-white/38"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide' : 'Show'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="btn-sb-icon absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-5 px-4 py-3 rounded-2xl border border-[#e82c3b]/70 bg-[#c41624]/25 text-sm text-white shadow-[0_8px_24px_rgba(200,25,39,0.28)]"
                >
                  {error}
                </div>
              )}

              <StorybookButton
                type="submit"
                variant="primary"
                fullWidth
                idleGlow={password.length > 0}
                shimmer={password.length > 0}
                disabled={isSigningIn || isClaiming || password.length === 0}
                className="min-h-[56px] text-lg rounded-[1.35rem]"
              >
                <span>{isSigningIn || isClaiming ? '...' : 'Login'}</span>
                {!(isSigningIn || isClaiming) && (
                  <span className="btn-sb-icon-well w-7 h-7 shrink-0">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                )}
              </StorybookButton>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
