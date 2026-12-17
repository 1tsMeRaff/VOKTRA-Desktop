import { Link } from '@tanstack/react-router';
import { DiagonalCard, SkewBadge } from '../../../core/theme/personaPrimitives';

interface PlaceholderRoutePageProps {
  readonly title: string;
  readonly description: string;
  readonly taskLabel: string;
}

export function PlaceholderRoutePage({
  title,
  description,
  taskLabel,
}: PlaceholderRoutePageProps) {
  return (
    <section className="max-w-3xl space-y-6">
      <DiagonalCard className="p-6 md:p-8 space-y-4">
        <SkewBadge variant="yellow">{taskLabel}</SkewBadge>
        <h1 className="text-3xl font-black italic uppercase tracking-tight">
          {title}
        </h1>
        <p className="text-sm text-[#94A3B8]">{description}</p>
        <div className="pt-2">
          <Link
            to="/"
            className="inline-block border-2 border-white bg-[#0A0B0F] text-white px-4 py-2 text-xs font-black uppercase tracking-wider hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Kembali ke Home
          </Link>
        </div>
      </DiagonalCard>
    </section>
  );
}
