import { AlertTriangle } from 'lucide-react';
import { isDemoMode } from '../../services/api';

export default function DemoModeBadge({ inline = false }: { inline?: boolean }) {
  if (!isDemoMode()) return null;

  if (inline) {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
        style={{
          background: 'rgba(245,158,11,0.15)',
          border: '1px solid rgba(245,158,11,0.35)',
          color: '#fbbf24',
        }}
      >
        <AlertTriangle size={11} />
        DEMO MODE
      </span>
    );
  }
  return (
    <div
      className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold"
      style={{
        background: 'rgba(245,158,11,0.1)',
        border: '1px solid rgba(245,158,11,0.3)',
        color: '#fbbf24',
      }}
    >
      <AlertTriangle size={14} />
      DEMO MODE — Showing illustrative data. Connect backend for real AI inference.
    </div>
  );
}
