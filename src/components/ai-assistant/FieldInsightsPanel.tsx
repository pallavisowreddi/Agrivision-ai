import { Sparkles } from 'lucide-react';

interface FieldInsightsPanelProps {
  healthScore?: number;
  riskAreaPercent?: number;
  crop?: string;
  predictedYield?: number;
  onQuickAction: (actionText: string) => void;
}

export default function FieldInsightsPanel({
  healthScore,
  riskAreaPercent,
  crop,
  predictedYield,
  onQuickAction,
}: FieldInsightsPanelProps) {
  return (
    <div className="glass-card p-5 space-y-5">
      <h3 className="text-sm font-bold text-white flex items-center gap-2">
        <Sparkles size={16} style={{ color: '#43e5a5' }} /> Live Field Metrics
      </h3>

      {/* Grid readout */}
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
          <span className="text-emerald-300/60 block mb-1">Health Score</span>
          <span className="text-xl font-extrabold text-emerald-400">{healthScore != null ? `${healthScore}%` : 'No data'}</span>
        </div>
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
          <span className="text-amber-300/60 block mb-1">Risk Area</span>
          <span className="text-xl font-extrabold text-amber-400">{riskAreaPercent != null ? `${riskAreaPercent}%` : 'No data'}</span>
        </div>
        <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/20">
          <span className="text-teal-300/60 block mb-1">Crop Type</span>
          <span className="text-base font-bold text-teal-300">{crop || 'No data'}</span>
        </div>
        <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20">
          <span className="text-purple-300/60 block mb-1">Predicted Yield</span>
          <span className="text-base font-bold text-purple-300">{predictedYield != null ? `${predictedYield} t/ha` : 'No data'}</span>
        </div>
      </div>

      {/* Quick Prompts */}
      <div>
        <h4 className="text-xs font-semibold text-white/50 mb-2">Quick Prompts</h4>
        <div className="space-y-2">
          {[
            'Get Recommendations for Weed Cluster',
            'Explain Anomaly Segmentation Analysis',
            'Compare Yield with Regional Average',
          ].map((prompt) => (
            <button
              key={prompt}
              onClick={() => onQuickAction(prompt)}
              className="w-full text-left p-2.5 rounded-xl text-xs text-emerald-200/80 bg-emerald-950/40 border border-emerald-500/20 hover:border-emerald-400/50 hover:bg-emerald-900/30 transition-all"
            >
              ➔ {prompt}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
