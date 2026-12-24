export interface VoktraLogoProps {
  readonly variant?: 'mark' | 'lockup';
  readonly size?: 'sm' | 'md' | 'lg';
  readonly className?: string;
  readonly decorative?: boolean;
}

const MARK_SIZE_CLASSES: Record<NonNullable<VoktraLogoProps['size']>, string> = {
  sm: 'h-6 w-auto',
  md: 'h-8 w-auto',
  lg: 'h-10 w-auto',
};

const WORDMARK_SIZE_CLASSES: Record<NonNullable<VoktraLogoProps['size']>, string> = {
  sm: 'text-sm',
  md: 'text-lg',
  lg: 'text-[clamp(1.625rem,2.8vw,2rem)]',
};

const GAP_CLASSES: Record<NonNullable<VoktraLogoProps['size']>, string> = {
  sm: 'gap-2',
  md: 'gap-2.5',
  lg: 'gap-3',
};

export function VoktraLogo({
  variant = 'lockup',
  size = 'md',
  className = '',
  decorative = false,
}: VoktraLogoProps) {
  const isLockup = variant === 'lockup';
  const markA11yProps =
    isLockup || decorative
      ? { 'aria-hidden': true as const }
      : { role: 'img' as const, 'aria-label': 'VOKTRA' };

  const mark = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="8 12 48 40"
      className={`${MARK_SIZE_CLASSES[size]} shrink-0 block`}
      {...markA11yProps}
    >
      <polygon points="9.75,14 16.75,14 32.75,50 25.75,50" fill="#FFFFFF" />
      <polygon points="42.75,14 49.75,14 35.25,46.625 31.75,38.75" fill="#FFFFFF" />
      <polygon
        points="50.75,18.5 54.25,26.375 43.75,50 36.75,50"
        fill="var(--voktra-accent, #0000EE)"
      />
    </svg>
  );

  if (!isLockup) {
    return (
      <span className={`inline-flex items-center shrink-0 ${className}`.trim()}>
        {mark}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center shrink-0 ${GAP_CLASSES[size]} ${className}`.trim()}
    >
      {mark}
      <span
        className={`${WORDMARK_SIZE_CLASSES[size]} font-bold tracking-[0.22em] text-[#FFFFFF] uppercase leading-none`}
      >
        VOKTRA
      </span>
    </span>
  );
}
