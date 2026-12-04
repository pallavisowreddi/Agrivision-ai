import { AlertTriangle, CheckCircle, Loader2, XCircle } from 'lucide-react';

// ── Loader / Spinner ─────────────────────────────────────────────────────────
interface LoaderProps {
  message?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function Loader({ message, size = 'md' }: LoaderProps) {
  const sizeMap = { sm: 24, md: 36, lg: 52 };
  const px = sizeMap[size];
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-10">
      <div
        style={{
          width: px,
          height: px,
          border: `3px solid rgba(67,229,165,0.2)`,
          borderTopColor: '#43e5a5',
          borderRadius: '50%',
          animation: 'droneSpin 0.8s linear infinite',
        }}
      />
      {message && (
        <p className="text-sm font-medium" style={{ color: '#43e5a5' }}>
          {message}
        </p>
      )}
    </div>
  );
}

// ── Skeleton Card ────────────────────────────────────────────────────────────
export function SkeletonCard({ rows = 3 }: { rows?: number }) {
  return (
    <div
      className="rounded-2xl p-6 space-y-3 animate-pulse"
      style={{
        background: 'rgba(12,48,38,0.45)',
        border: '1px solid rgba(67,229,165,0.1)',
      }}
    >
      <div className="h-4 rounded-full w-2/3 bg-white/10" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-3 rounded-full bg-white/[0.07]" style={{ width: `${85 - i * 10}%` }} />
      ))}
    </div>
  );
}

export default Loader;
