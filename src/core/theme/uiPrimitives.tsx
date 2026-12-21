import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Disc3 } from 'lucide-react';

export type StatusPillVariant = 'accent' | 'amber' | 'yellow' | 'crimson' | 'neutral';

interface StatusPillProps {
  readonly children: ReactNode;
  readonly variant?: StatusPillVariant;
  readonly className?: string;
}

const PILL_STYLES: Record<StatusPillVariant, CSSProperties> = {
  accent: {
    backgroundColor: 'var(--voktra-accent)',
    color: 'var(--voktra-on-accent)',
  },
  amber: {
    backgroundColor: 'rgba(251, 191, 36, 0.14)',
    color: '#FBBF24',
    borderColor: 'rgba(251, 191, 36, 0.36)',
  },
  yellow: {
    backgroundColor: 'rgba(251, 191, 36, 0.14)',
    color: '#FBBF24',
    borderColor: 'rgba(251, 191, 36, 0.36)',
  },
  crimson: {
    backgroundColor: 'rgba(251, 113, 133, 0.14)',
    color: '#FB7185',
    borderColor: 'rgba(251, 113, 133, 0.36)',
  },
  neutral: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    color: '#F4F4F5',
    borderColor: '#6B6B76',
  },
};

export function StatusPill({
  children,
  variant = 'neutral',
  className = '',
}: StatusPillProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-transparent px-2.5 py-0.5 text-[11px] font-medium tracking-wide ${className}`.trim()}
      style={PILL_STYLES[variant]}
    >
      {children}
    </span>
  );
}

interface SurfaceCardProps {
  readonly children: ReactNode;
  readonly className?: string;
  readonly interactive?: boolean;
}

export function SurfaceCard({
  children,
  className = '',
  interactive = false,
}: SurfaceCardProps) {
  const interactiveClasses = interactive
    ? 'transition-colors duration-150 hover:bg-[#18181D] hover:border-[#6B6B76]'
    : '';
  return (
    <div
      className={`rounded-lg border border-white/[0.08] bg-[#121216] ${interactiveClasses} ${className}`.trim()}
    >
      {children}
    </div>
  );
}

interface ArtworkFrameProps {
  readonly src?: string | null;
  readonly fallbackSrcs?: readonly string[];
  readonly alt: string;
  readonly sizeClass?: string;
  readonly roundedClass?: string;
  readonly className?: string;
  readonly priority?: boolean;
  readonly width?: number;
  readonly height?: number;
  readonly bordered?: boolean;
}

export function ArtworkFrame({
  src,
  fallbackSrcs,
  alt,
  sizeClass = 'w-12 h-12',
  roundedClass = 'rounded-md',
  className = '',
  priority = false,
  width = 480,
  height = 480,
  bordered = false,
}: ArtworkFrameProps) {
  const candidates = [
    ...(src ? [src] : []),
    ...(fallbackSrcs ?? []),
  ].filter((url, index, arr) => url.length > 0 && arr.indexOf(url) === index);
  const candidatesKey = candidates.join('|');
  const [candidateIndex, setCandidateIndex] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setCandidateIndex(0);
    setIsLoaded(false);
  }, [candidatesKey]);

  const activeSrc = candidates[candidateIndex] ?? null;
  useEffect(() => {
    setIsLoaded(false);
  }, [activeSrc]);

  const borderClass = bordered ? 'border border-white/[0.08]' : '';

  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-[#18181D] flex items-center justify-center ${borderClass} ${sizeClass} ${roundedClass} ${className}`.trim()}
    >
      {!activeSrc || !isLoaded ? (
        <Disc3
          className="h-1/2 w-1/2 text-[#A1A1AA] pointer-events-none"
          aria-hidden="true"
        />
      ) : null}
      {activeSrc ? (
        <img
          src={activeSrc}
          alt={alt}
          width={width}
          height={height}
          className={`h-full w-full object-cover ${
            isLoaded ? 'opacity-100' : 'absolute inset-0 opacity-0'
          }`}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          onLoad={() => {
            setIsLoaded(true);
          }}
          onError={() => {
            setIsLoaded(false);
            setCandidateIndex((prev) => prev + 1);
          }}
        />
      ) : null}
    </div>
  );
}

interface SectionHeaderProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly action?: ReactNode;
  readonly className?: string;
}

export function SectionHeader({
  title,
  subtitle,
  action,
  className = '',
}: SectionHeaderProps) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-3 ${className}`.trim()}>
      <div>
        <h2 className="text-lg font-semibold tracking-[-0.025em] text-[#F4F4F5]">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-0.5 text-xs text-[#A1A1AA]">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  );
}

interface StatusBannerProps {
  readonly title: string;
  readonly message: string;
  readonly tone?: 'error' | 'warning' | 'info';
  readonly actionLabel?: string;
  readonly onAction?: () => void;
}

const BANNER_TONE_STYLES: Record<'error' | 'warning' | 'info', CSSProperties> = {
  error: {
    backgroundColor: 'rgba(251, 113, 133, 0.12)',
    borderColor: 'rgba(251, 113, 133, 0.36)',
    color: '#F4F4F5',
  },
  warning: {
    backgroundColor: 'rgba(251, 191, 36, 0.12)',
    borderColor: 'rgba(251, 191, 36, 0.36)',
    color: '#F4F4F5',
  },
  info: {
    backgroundColor: 'rgba(34, 211, 238, 0.12)',
    borderColor: 'rgba(34, 211, 238, 0.36)',
    color: '#F4F4F5',
  },
};

const BANNER_TITLE_COLORS: Record<'error' | 'warning' | 'info', string> = {
  error: '#FB7185',
  warning: '#FBBF24',
  info: '#22D3EE',
};

export function StatusBanner({
  title,
  message,
  tone = 'error',
  actionLabel,
  onAction,
}: StatusBannerProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className="rounded-lg border px-4 py-3.5 flex flex-wrap items-center justify-between gap-4"
      style={BANNER_TONE_STYLES[tone]}
    >
      <div>
        <p
          className="text-xs font-semibold tracking-wide"
          style={{ color: BANNER_TITLE_COLORS[tone] }}
        >
          {title}
        </p>
        <p className="mt-1 text-sm text-[#F4F4F5]">{message}</p>
      </div>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="min-h-11 rounded-md border border-[#6B6B76] bg-[#18181D] text-[#F4F4F5] px-4 py-2 text-xs font-medium transition-colors hover:bg-white/[0.1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export function formatDurationMs(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(durationMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
