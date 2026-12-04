import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { TrendingUp, AlertTriangle, CheckCircle, Info, FileText, ChevronRight, Sliders, Sprout } from 'lucide-react';
import { yieldService } from '../services/yieldService';
import { fieldService } from '../services/fieldService';
import { Field } from '../types';
import { YieldPredictionInput, YieldPredictionResult } from '../types';
import { Loader } from '../components/common/Loader';
import DemoModeBadge from '../components/common/DemoModeBadge';
import yieldBg from '../assets/backgrounds/yield-prediction-bg.png';

const CROPS = ['Maize', 'Soybean', 'Winter Wheat', 'Rice', 'Cotton', 'Barley'];
const SEASONS: YieldPredictionInput['season'][] = ['Kharif', 'Rabi', 'Zaid', 'Whole Year', 'Summer', 'Autumn', 'Winter'];
const REGIONS = ['Iowa Central Basin', 'Illinois Farm Grid', 'Kansas Plains', 'Texas South', 'Punjab North', 'Delta Region'];

export default function YieldPrediction() {
  const navigate = useNavigate();

  const [input, setInput] = useState<YieldPredictionInput>({
    fieldId: undefined,
    crop: '',
    stateRegion: '',
    season: 'Whole Year',
    areaHectares: 0,
    rainfallMm: 0,
    temperatureCelsius: 0,
    fertilizerKgPerHa: 0,
    pesticideKgPerHa: 0,
    healthScore: undefined,
    affectedAreaPercent: undefined,
  });
  const [fields, setFields] = useState<Field[]>([]);
  const [analysisReady, setAnalysisReady] = useState(false);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<YieldPredictionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fieldService.getFields().then(async (nextFields) => {
      setFields(nextFields);
      const field = nextFields[0];
      if (!field) return;
      const analysis = await fieldService.getLatestAnalysis(field.id);
      setAnalysisReady(Boolean(analysis));
      setInput((current) => ({
        ...current,
        fieldId: field.id,
        crop: field.crop,
        stateRegion: field.location,
        areaHectares: field.area || 0,
        healthScore: analysis?.healthScore,
        affectedAreaPercent: analysis?.riskPercentage,
      }));
    });
  }, []);

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.fieldId || !analysisReady) {
      setError('A real field with a completed Field Analysis is required before yield prediction.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await yieldService.predictYield(input);
      setResult(res);
    } catch (err: any) {
      console.error('Prediction failed');
      setError(err?.response?.data?.message || err.message || 'Server Error. Please ensure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundImage: `linear-gradient(160deg,rgba(3,20,14,0.93) 0%,rgba(5,20,14,0.87) 100%), url(${yieldBg})`,
        backgroundSize: 'cover',
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-white flex items-center gap-3">
              <TrendingUp size={28} style={{ color: '#a78bfa' }} />
              Yield Prediction
            </h1>
            <p className="text-white/50 mt-1 text-sm">
              Agronomic regression model combining climate, soil inputs, and drone-derived canopy indices
            </p>
          </div>
          <DemoModeBadge />
        </div>

        {/* Academic Leakage Notice */}
        <div
          className="flex items-start gap-3 px-4 py-3 rounded-xl text-xs mb-6"
          style={{ background: 'rgba(167,139,250,0.08)', border: '1px solid rgba(167,139,250,0.25)', color: 'rgba(255,255,255,0.7)' }}
        >
          <Info size={14} style={{ color: '#a78bfa', marginTop: 2 }} />
          <span>
            <strong style={{ color: '#a78bfa' }}>Target Leakage Guardrail:</strong> Yield (tons/hectare) is modeled strictly as an independent target variable. Total Production is derived downstream (Yield × Area). Historical Production is excluded from input parameters to prevent target leakage.
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Inputs Form */}
          <div className="lg:col-span-5">
            <form onSubmit={handlePredict} className="glass-card p-6 space-y-4">
              <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
                <Sliders size={16} style={{ color: '#a78bfa' }} /> Agronomic Parameters
              </h3>

              {/* Crop & Region */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-white/60 mb-1">Field</label>
                  <select
                    className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                    style={{ background: 'rgba(6,28,22,0.8)', border: '1px solid rgba(67,229,165,0.25)', color: '#f1fbf6' }}
                    value={input.fieldId || ''}
                    onChange={async (e) => {
                      const field = fields.find((candidate) => candidate.id === e.target.value);
                      if (!field) return;
                      const analysis = await fieldService.getLatestAnalysis(field.id);
                      setAnalysisReady(Boolean(analysis));
                      setInput({ ...input, fieldId: field.id, crop: field.crop, stateRegion: field.location, areaHectares: field.area || 0, healthScore: analysis?.healthScore, affectedAreaPercent: analysis?.riskPercentage });
                    }}
                  >
                    <option value="">No field selected</option>
                    {fields.map((field) => <option key={field.id} value={field.id} style={{ background: '#0a3426' }}>{field.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/60 mb-1">Crop</label>
                  <select
                    className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                    style={{ background: 'rgba(6,28,22,0.8)', border: '1px solid rgba(67,229,165,0.25)', color: '#f1fbf6' }}
                    value={input.crop}
                    onChange={(e) => setInput({ ...input, crop: e.target.value })}
                  >
                    {CROPS.map((c) => <option key={c} value={c} style={{ background: '#0a3426' }}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/60 mb-1">State / Region</label>
                  <select
                    className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                    style={{ background: 'rgba(6,28,22,0.8)', border: '1px solid rgba(67,229,165,0.25)', color: '#f1fbf6' }}
                    value={input.stateRegion}
                    onChange={(e) => setInput({ ...input, stateRegion: e.target.value })}
                  >
                    {REGIONS.map((r) => <option key={r} value={r} style={{ background: '#0a3426' }}>{r}</option>)}
                  </select>
                </div>
              </div>

              {/* Season & Area */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-white/60 mb-1">Season</label>
                  <select
                    className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                    style={{ background: 'rgba(6,28,22,0.8)', border: '1px solid rgba(67,229,165,0.25)', color: '#f1fbf6' }}
                    value={input.season}
                    onChange={(e) => setInput({ ...input, season: e.target.value as YieldPredictionInput['season'] })}
                  >
                    {SEASONS.map((s) => <option key={s} value={s} style={{ background: '#0a3426' }}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/60 mb-1">Field Area (Hectares)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                    style={{ background: 'rgba(6,28,22,0.8)', border: '1px solid rgba(67,229,165,0.25)', color: '#f1fbf6' }}
                    value={input.areaHectares}
                    onChange={(e) => setInput({ ...input, areaHectares: parseFloat(e.target.value) || 0 })}
                  />
                </div>
              </div>

              {/* Climate inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-white/60 mb-1">Seasonal Rainfall (mm)</label>
                  <input
                    type="number"
                    className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                    style={{ background: 'rgba(6,28,22,0.8)', border: '1px solid rgba(67,229,165,0.25)', color: '#f1fbf6' }}
                    value={input.rainfallMm}
                    onChange={(e) => setInput({ ...input, rainfallMm: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/60 mb-1">Avg Temp (°C)</label>
                  <input
                    type="number"
                    className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                    style={{ background: 'rgba(6,28,22,0.8)', border: '1px solid rgba(67,229,165,0.25)', color: '#f1fbf6' }}
                    value={input.temperatureCelsius}
                    onChange={(e) => setInput({ ...input, temperatureCelsius: parseInt(e.target.value) || 0 })}
                  />
                </div>
              </div>

              {/* Fert & Pest */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-white/60 mb-1">Fertilizer (kg/ha)</label>
                  <input
                    type="number"
                    className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                    style={{ background: 'rgba(6,28,22,0.8)', border: '1px solid rgba(67,229,165,0.25)', color: '#f1fbf6' }}
                    value={input.fertilizerKgPerHa}
                    onChange={(e) => setInput({ ...input, fertilizerKgPerHa: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/60 mb-1">Pesticide (kg/ha)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                    style={{ background: 'rgba(6,28,22,0.8)', border: '1px solid rgba(67,229,165,0.25)', color: '#f1fbf6' }}
                    value={input.pesticideKgPerHa}
                    onChange={(e) => setInput({ ...input, pesticideKgPerHa: parseFloat(e.target.value) || 0 })}
                  />
                </div>
              </div>

              {/* Image derived health inputs */}
              <div
                className="p-3 rounded-xl space-y-3"
                style={{ background: 'rgba(67,229,165,0.05)', border: '1px solid rgba(67,229,165,0.15)' }}
              >
                <div className="text-xs font-semibold text-[#43e5a5]">Drone Image Features</div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-white/50 mb-1">Health Score (%)</label>
                    <input
                      type="number"
                      max="100"
                      className="w-full rounded-lg px-2.5 py-1.5 text-xs outline-none"
                      style={{ background: 'rgba(6,28,22,0.8)', border: '1px solid rgba(67,229,165,0.2)', color: '#f1fbf6' }}
                      value={input.healthScore ?? ''}
                      readOnly
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-white/50 mb-1">Affected Area (%)</label>
                    <input
                      type="number"
                      max="100"
                      className="w-full rounded-lg px-2.5 py-1.5 text-xs outline-none"
                      style={{ background: 'rgba(6,28,22,0.8)', border: '1px solid rgba(67,229,165,0.2)', color: '#f1fbf6' }}
                      value={input.affectedAreaPercent ?? ''}
                      readOnly
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 text-base font-bold rounded-2xl flex items-center justify-center gap-2 transition-all duration-200"
                style={{
                  background: 'linear-gradient(135deg,#a78bfa,#7c3aed)',
                  color: '#ffffff',
                }}
                disabled={loading}
              >
                {loading ? <Loader size="sm" /> : <><TrendingUp size={18} /> Predict Yield</>}
              </button>
              {error && (
                <div className="mt-4 p-3 rounded bg-red-500/20 text-red-400 text-sm border border-red-500/50 flex items-center gap-2">
                  <AlertTriangle size={16} /> {error}
                </div>
              )}
            </form>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-7">
            {!result && !loading && (
              <div className="glass-card h-full flex items-center justify-center p-12 text-center min-h-[400px]">
                <div>
                  <Sprout size={64} style={{ color: 'rgba(167,139,250,0.25)' }} className="mx-auto mb-6" />
                  <h3 className="text-xl font-bold text-white/55 mb-3">No Yield Prediction Generated</h3>
                  <p className="text-sm text-white/30 max-w-sm">
                    Fill out agronomic parameters and click Predict Yield to run the regression model.
                  </p>
                </div>
              </div>
            )}

            {loading && (
              <div className="glass-card h-full flex items-center justify-center p-12 min-h-[400px]">
                <Loader message="Running Random Forest Yield Regressor..." size="lg" />
              </div>
            )}

            {result && (
              <div className="space-y-5">
                {/* Main forecast card */}
                <div className="glass-card p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <div>
                      <p className="text-xs text-white/45 mb-1">Predicted Yield</p>
                      <div className="flex items-baseline gap-2">
                        <span className="text-4xl font-black text-white">{result.predictedYield}</span>
                        <span className="text-lg font-bold" style={{ color: '#a78bfa' }}>{result.unit}</span>
                      </div>
                      <p className="text-xs text-white/40 mt-1">
                        95% Confidence Interval: {result.confidenceRange.min} – {result.confidenceRange.max} t/ha
                      </p>
                    </div>

                    <div
                      className="px-5 py-3 rounded-2xl text-center"
                      style={{ background: 'rgba(167,139,250,0.12)', border: '1px solid rgba(167,139,250,0.3)' }}
                    >
                      <p className="text-xs text-white/50">Total Est. Production</p>
                      <p className="text-2xl font-black" style={{ color: '#a78bfa' }}>
                        {result.estimatedTotalProductionTons} <span className="text-sm font-normal text-white/60">tons</span>
                      </p>
                    </div>
                  </div>

                  {/* Benchmark Comparison */}
                  <div className="grid grid-cols-2 gap-3 pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                    <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.04)' }}>
                      <p className="text-xs text-white/40">Regional Average</p>
                      <p className="text-base font-bold text-white mt-0.5">{result.historicalBenchmark.regionalAverage} t/ha</p>
                    </div>
                    <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.04)' }}>
                      <p className="text-xs text-white/40">Last Year Average</p>
                      <p className="text-base font-bold text-white mt-0.5">{result.historicalBenchmark.lastYearAverage} t/ha</p>
                    </div>
                  </div>
                </div>

                {/* Contributing factors */}
                <div className="glass-card p-6">
                  <h3 className="text-sm font-bold text-white mb-4">Agronomic Factor Impacts</h3>
                  <div className="space-y-3">
                    {result.contributingFactors.map((f) => {
                      const isPositive = f.impact >= 0;
                      return (
                        <div key={f.factor} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-white/70 font-medium">{f.factor}</span>
                            <span className="font-bold" style={{ color: isPositive ? '#43e5a5' : '#ef4444' }}>
                              {isPositive ? '+' : ''}{(f.impact * 100).toFixed(0)}% impact
                            </span>
                          </div>
                          <div className="health-bar-track">
                            <div
                              style={{
                                width: `${Math.abs(f.impact) * 100}%`,
                                height: '100%',
                                borderRadius: 20,
                                background: isPositive ? '#43e5a5' : '#ef4444',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Model Evaluation Metrics */}
                {result.modelMetrics && (
                  <div className="glass-card p-5">
                    <h3 className="text-xs font-bold text-white/80 mb-3 flex items-center gap-2">
                      <CheckCircle size={14} style={{ color: '#43e5a5' }} /> Model Metrics (Evaluated on Validation Split)
                    </h3>
                    <div className="grid grid-cols-3 gap-3 text-center text-xs">
                      <div className="rounded-xl p-2.5" style={{ background: 'rgba(167,139,250,0.1)' }}>
                        <div className="text-base font-bold" style={{ color: '#a78bfa' }}>{result.modelMetrics.r2Score}</div>
                        <div className="text-white/40 mt-0.5">R² Score</div>
                      </div>
                      <div className="rounded-xl p-2.5" style={{ background: 'rgba(167,139,250,0.1)' }}>
                        <div className="text-base font-bold" style={{ color: '#a78bfa' }}>{result.modelMetrics.rmse}</div>
                        <div className="text-white/40 mt-0.5">RMSE</div>
                      </div>
                      <div className="rounded-xl p-2.5" style={{ background: 'rgba(167,139,250,0.1)' }}>
                        <div className="text-base font-bold" style={{ color: '#a78bfa' }}>{result.modelMetrics.mae}</div>
                        <div className="text-white/40 mt-0.5">MAE</div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap gap-3">
                  <button className="btn-primary" onClick={() => navigate('/reports')}>
                    <FileText size={16} /> Generate Report
                  </button>
                  <button className="btn-secondary" onClick={() => navigate('/field-analysis')}>
                    View Field Analysis
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
