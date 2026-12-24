import { useState } from 'react';
import { getMemberById, type FamilyMemberName } from '../types/family';

interface MemberPortraitProps {
  name: FamilyMemberName;
  photoPath: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  highlighted?: boolean;
  dimmed?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<MemberPortraitProps['size']>, string> = {
  xs: 'w-9 h-9 text-sm rounded-full',
  sm: 'w-12 h-12 text-lg rounded-2xl',
  md: 'w-20 h-20 text-2xl rounded-2xl',
  lg: 'w-28 h-28 sm:w-32 sm:h-32 text-4xl rounded-3xl',
  xl: 'w-32 h-32 sm:w-36 sm:h-36 text-5xl rounded-3xl',
  '2xl': 'w-36 h-36 sm:w-44 sm:h-44 text-5xl rounded-[2rem]',
};

export function MemberPortrait({
  name,
  photoPath,
  size = 'md',
  highlighted = false,
  dimmed = false,
  className = '',
}: MemberPortraitProps) {
  const [failed, setFailed] = useState(false);
  const seed = getMemberById(name.toLowerCase());
  const resolvedSrc = seed?.photoPath ?? photoPath;
  const objectPosition = seed?.photoPosition ?? '50% 22%';
  const photoScale = seed?.photoScale ?? 'scale-[1.16]';

  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-gradient-to-br from-[#4d0d17] via-[#1c070b] to-[#080304] flex items-center justify-center transition-all duration-200 ${
        highlighted
          ? 'ring-2 ring-white/85 ring-offset-2 ring-offset-[#120508] shadow-[0_0_28px_rgba(232,44,59,0.58),0_10px_28px_rgba(0,0,0,0.6)]'
          : 'border border-white/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_8px_22px_rgba(0,0,0,0.55)]'
      } ${dimmed ? 'opacity-45 grayscale-[35%]' : 'opacity-100'} ${SIZE_CLASSES[size]} ${className}`}
    >
      {!failed ? (
        <img
          src={resolvedSrc}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          style={{ objectPosition }}
          className={`w-full h-full object-cover ${photoScale}`}
        />
      ) : (
        <span
          aria-label={name}
          className="font-body text-white select-none tracking-wide"
        >
          {name.charAt(0)}
        </span>
      )}
      {/* Subtle glossy portrait glass rim sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/18 via-transparent to-black/30"
      />
    </div>
  );
}
