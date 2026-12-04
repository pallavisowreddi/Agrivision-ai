import { AlertTriangle, CheckCircle, Loader2, XCircle } from 'lucide-react';
import { ModelStatus } from '../../types';

export default function ModelStatusBadge({ status }: { status: ModelStatus }) {
  const configs = {
    MODEL_READY: {
      label: 'AI Model Ready',
      bg: 'rgba(67, 229, 165, 0.12)',
      border: 'rgba(67, 229, 165, 0.35)',
      color: '#43e5a5',
      icon: CheckCircle,
      animate: false,
    },
    MODEL_LOADING: {
      label: 'Model Loading...',
      bg: 'rgba(56, 189, 248, 0.12)',
      border: 'rgba(56, 189, 248, 0.35)',
      color: '#38bdf8',
      icon: Loader2,
      animate: true,
    },
    MODEL_UNAVAILABLE: {
      label: 'Model Unavailable',
      bg: 'rgba(239, 68, 68, 0.12)',
      border: 'rgba(239, 68, 68, 0.35)',
      color: '#ef4444',
      icon: XCircle,
      animate: false,
    },
    DEMO_MODE: {
      label: 'Demo Analysis Active',
      bg: 'rgba(245, 158, 11, 0.12)',
      border: 'rgba(245, 158, 11, 0.35)',
      color: '#fbbf24',
      icon: AlertTriangle,
      animate: false,
    },
  };

  const conf = configs[status] || configs.DEMO_MODE;
  const IconComponent = conf.icon;

  return (
    <span
      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
      style={{
        background: conf.bg,
        border: `1px solid ${conf.border}`,
        color: conf.color,
      }}
    >
      <IconComponent size={12} className={conf.animate ? 'animate-spin' : ''} />
      {conf.label}
    </span>
  );
}
