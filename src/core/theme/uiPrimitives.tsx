import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Disc3 } from 'lucide-react';

export type StatusPillVariant = 'accent' | 'amber' | 'crimson' | 'neutral';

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
    borderColor: 'rgba(251, 191, 36, 0.5)',
  },
  crimson: {
    backgroundColor: 'rgba(251, 113, 133, 0.14)',
    color: '#FB7185',
    borderColor: 'rgba(251, 113, 133, 0.5)',
  },
  neutral: {
    backgroundColor: '#000000',
    color: '#FFFFFF',
    borderColor: '#7C7C7C',
  },
};

export function StatusPill({
  children,
  variant = 'neutral',
  className = '',
}: StatusPillProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-transparent px-3 py-1 text-[11px] font-semibold tracking-normal leading-none ${className}`.trim()}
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
    ? 'transition-colors voktra-motion-base hover:bg-[#181818]'
    : '';
  return (
    <div
      className={`rounded-[8px] voktra-card ${interactiveClasses} ${className}`.trim()}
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

function readUrlOrigin(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

export function ArtworkFrame({
  src,
  fallbackSrcs,
  alt,
  sizeClass = 'w-12 h-12',
  roundedClass = 'rounded-[8px]',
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
  const [failedUrls, setFailedUrls] = useState<readonly string[]>([]);
  const [failedOrigins, setFailedOrigins] = useState<readonly string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setFailedUrls([]);
    setFailedOrigins([]);
    setIsLoaded(false);
  }, [candidatesKey]);

  const activeSrc =
    candidates.find((url) => {
      if (failedUrls.includes(url)) {
        return false;
      }
      const origin = readUrlOrigin(url);
      return !(origin && failedOrigins.includes(origin));
    }) ?? null;

  useEffect(() => {
    setIsLoaded(false);
  }, [activeSrc]);

  const borderClass = bordered ? 'border border-[#292929]' : '';
  const initialLabel = alt.replace(/^Sampul\s+/i, '').trim();
  const initial = initialLabel.length > 0 ? initialLabel.charAt(0).toUpperCase() : '';

  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-[#181818] flex items-center justify-center ${borderClass} ${sizeClass} ${roundedClass} ${className}`.trim()}
    >
      {!activeSrc || !isLoaded ? (
        initial && !activeSrc ? (
          <span
            aria-hidden="true"
            className="text-xs font-bold text-[#B3B3B3] select-none pointer-events-none"
          >
            {initial}
          </span>
        ) : (
          <Disc3
            className="h-1/2 w-1/2 text-[#B3B3B3] pointer-events-none"
            aria-hidden="true"
          />
        )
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
            const origin = readUrlOrigin(activeSrc);
            setFailedUrls((prev) =>
              prev.includes(activeSrc) ? prev : [...prev, activeSrc],
            );
            if (origin) {
              setFailedOrigins((prev) =>
                prev.includes(origin) ? prev : [...prev, origin],
              );
            }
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
        <h2 className="text-[clamp(1.125rem,1.4vw,1.375rem)] font-semibold tracking-[-0.02em] text-[#FFFFFF] leading-snug">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-1 text-xs font-normal text-[#B3B3B3]">{subtitle}</p>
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
  readonly headingLevel?: 'p' | 'h1';
}

const BANNER_TONE_STYLES: Record<'error' | 'warning' | 'info', CSSProperties> = {
  error: {
    backgroundColor: 'rgba(251, 113, 133, 0.12)',
    borderColor: '#FB7185',
    color: '#FFFFFF',
  },
  warning: {
    backgroundColor: 'rgba(251, 191, 36, 0.12)',
    borderColor: '#FBBF24',
    color: '#FFFFFF',
  },
  info: {
    backgroundColor: '#000000',
    borderColor: '#7C7C7C',
    color: '#FFFFFF',
  },
};

const BANNER_TITLE_COLORS: Record<'error' | 'warning' | 'info', string> = {
  error: '#FB7185',
  warning: '#FBBF24',
  info: '#FFFFFF',
};

export function StatusBanner({
  title,
  message,
  tone = 'error',
  actionLabel,
  onAction,
  headingLevel = 'p',
}: StatusBannerProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className="rounded-[8px] border px-4 py-3.5 flex flex-wrap items-center justify-between gap-4"
      style={BANNER_TONE_STYLES[tone]}
    >
      <div>
        {headingLevel === 'h1' ? (
          <h1
            className="text-sm font-bold tracking-normal"
            style={{ color: BANNER_TITLE_COLORS[tone] }}
          >
            {title}
          </h1>
        ) : (
          <p
            className="text-xs font-semibold tracking-normal"
            style={{ color: BANNER_TITLE_COLORS[tone] }}
          >
            {title}
          </p>
        )}
        <p className="mt-1 text-sm text-[#FFFFFF]">{message}</p>
      </div>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="min-h-11 rounded-full border border-[#7C7C7C] bg-[#000000] text-[#FFFFFF] px-5 py-2 text-xs font-semibold transition-colors voktra-motion-fast hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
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
