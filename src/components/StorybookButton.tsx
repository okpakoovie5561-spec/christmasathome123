import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type StorybookButtonVariant =
  | 'primary'
  | 'secondary'
  | 'garnet'
  | 'selected'
  | 'complete'
  | 'disabled';

interface StorybookButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: StorybookButtonVariant;
  idleGlow?: boolean;
  idleFloat?: boolean;
  floatDelay?: string;
  shimmer?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<StorybookButtonVariant, string> = {
  primary: 'btn-sb-primary',
  secondary: 'btn-sb-secondary',
  garnet: 'btn-sb-garnet',
  selected: 'btn-sb-selected',
  complete: 'btn-sb-complete',
  disabled: 'btn-sb-disabled',
};

export function StorybookButton({
  variant = 'primary',
  idleGlow = false,
  idleFloat = false,
  floatDelay,
  shimmer = false,
  fullWidth = false,
  className = '',
  style,
  disabled,
  children,
  ...rest
}: StorybookButtonProps) {
  const effectiveVariant: StorybookButtonVariant = disabled ? 'disabled' : variant;
  const glowClass =
    idleGlow && effectiveVariant === 'primary' && !disabled ? 'animate-idle-glow' : '';
  const floatClass = idleFloat && !disabled ? 'animate-btn-float' : '';
  const shimmerClass = shimmer && !disabled ? 'btn-sb-shimmer' : '';

  return (
    <button
      {...rest}
      disabled={disabled}
      aria-disabled={disabled ? 'true' : rest['aria-disabled']}
      style={floatDelay ? { ...style, animationDelay: floatDelay } : style}
      className={`btn-sb rounded-[1.3rem] px-6 py-3.5 text-base tracking-wide ${
        fullWidth ? 'w-full' : ''
      } ${VARIANT_CLASSES[effectiveVariant]} ${glowClass} ${floatClass} ${shimmerClass} ${className}`}
    >
      <span className="relative z-10 w-full inline-flex items-center justify-center gap-3">
        {children}
      </span>
    </button>
  );
}
