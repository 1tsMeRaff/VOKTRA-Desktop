import type { CSSProperties, ReactNode } from 'react';

export type SkewBadgeVariant = 'accent' | 'yellow' | 'crimson' | 'neutral';

interface SkewBadgeProps {
  readonly children: ReactNode;
  readonly variant?: SkewBadgeVariant;
  readonly className?: string;
}

const BADGE_STYLES: Record<SkewBadgeVariant, CSSProperties> = {
  accent: {
    backgroundColor: 'var(--voktra-accent)',
    color: 'var(--voktra-on-accent)',
  },
  yellow: {
    backgroundColor: '#FFE600',
    color: '#0A0B0F',
  },
  crimson: {
    backgroundColor: '#FF1E38',
    color: '#0A0B0F',
  },
  neutral: {
    backgroundColor: '#0A0B0F',
    color: '#FFFFFF',
  },
};

export function SkewBadge({
  children,
  variant = 'accent',
  className = '',
}: SkewBadgeProps) {
  return (
    <span
      className={`inline-block border-2 border-white px-3 py-1 text-xs font-bold uppercase tracking-widest voktra-skew ${className}`.trim()}
      style={BADGE_STYLES[variant]}
    >
      <span className="inline-block voktra-counter-skew">{children}</span>
    </span>
  );
}

interface DiagonalCardProps {
  readonly children: ReactNode;
  readonly className?: string;
}

export function DiagonalCard({ children, className = '' }: DiagonalCardProps) {
  return (
    <div
      className={`border-2 border-white bg-[#161922] voktra-diagonal-cut ${className}`.trim()}
    >
      {children}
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
  error: { backgroundColor: '#FF1E38', color: '#0A0B0F' },
  warning: { backgroundColor: '#FFE600', color: '#0A0B0F' },
  info: { backgroundColor: 'var(--voktra-accent)', color: 'var(--voktra-on-accent)' },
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
      className="border-2 border-white p-4 flex flex-wrap items-center justify-between gap-4"
      style={BANNER_TONE_STYLES[tone]}
    >
      <div>
        <p className="text-xs font-black uppercase tracking-widest">{title}</p>
        <p className="mt-1 text-sm font-bold">{message}</p>
      </div>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="border-2 border-[#0A0B0F] bg-[#0A0B0F] text-white px-4 py-2 text-xs font-black uppercase tracking-wider cursor-pointer hover:bg-[#161922] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A0B0F]"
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
