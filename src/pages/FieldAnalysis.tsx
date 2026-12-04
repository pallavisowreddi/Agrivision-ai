import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, ScanSearch, AlertTriangle, CheckCircle, Map, Bug, FileText, ChevronRight, Info } from 'lucide-react';
import { fieldService } from '../services/fieldService';
import { FieldAnalysisResult, Field } from '../types';
import { Loader } from '../components/common/Loader';
import HealthScoreRing from '../components/common/HealthScoreRing';
import DemoModeBadge from '../components/common/DemoModeBadge';
import fieldBg from '../assets/backgrounds/field-analysis-bg.png';

type Stage = 'idle' | 'uploading' | 'preprocessing' | 'analyzing' | 'mapping' | 'done' | 'error';

const stages: { key: Stage; label: string }[] = [
  { key: 'uploading', label: 'Uploading Image...' },
  { key: 'preprocessing', label: 'Preprocessing & Normalizing...' },
  { key: 'analyzing', label: 'Running Segmentation Model...' },
  { key: 'mapping', label: 'Generating Health Map...' },
  { key: 'done', label: 'Analysis Complete' },
];

const anomalyColorMap: Record<string, string> = {
  weed_cluster: '#ef4444',
  standing_water: '#3b82f6',
  planter_skip: '#f59e0b',
  double_plant: '#a855f7',
  cloud_shadow: '#6b7280',
  waterway: '#06b6d4',
  background: '#22c55e',
};

export default function FieldAnalysis() {
  const navigate = useNavigate();
  const [fields, setFields] = useState<Field[]>([]);
  const [selectedFieldId, setSelectedFieldId] = useState('');
  const [stage, setStage] = useState<Stage>('idle');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [result, setResult] = useState<FieldAnalysisResult | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fieldService.getFields().then((nextFields) => {
      setFields(nextFields);
      setSelectedFieldId(nextFields[0]?.id || '');
    });
  }, []);

  const handleFile = (file: File) => {
    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/tiff', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setError('Unsupported file format. Please upload PNG, JPG, JPEG, TIFF, or WebP.');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError('File too large. Maximum 50 MB allowed.');
      return;
    }
    setError(null);
    setPreviewUrl(URL.createObjectURL(file));
    setImageFile(file);
    setResult(null);
    setStage('idle');
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, []);

  const runAnalysis = async () => {
    if (!selectedFieldId) {
      setError('Select a real field before starting analysis.');
      return;
    }
    if (!imageFile) {
      setError('A real uploaded field image is required.');
      return;
    }
    setResult(null);
    setError(null);

    const stageKeys: Stage[] = ['uploading', 'preprocessing', 'analyzing', 'mapping'];
    for (let i = 0; i < stageKeys.length; i++) {
      setStage(stageKeys[i]);
      await new Promise((r) => setTimeout(r, 700));
    }

    try {
      const res = await fieldService.analyzeFieldImage(selectedFieldId, imageFile || undefined);
      setResult(res);
      setStage('done');
    } catch (err: any) {
      setStage('error');
      setError(err?.response?.data?.message || err?.response?.data?.details || 'Analysis failed. Please try again or use a supported aerial image.');
    }
  };

  const currentStageIdx = stages.findIndex((s) => s.key === stage);

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundImage: `linear-gradient(160deg,rgba(3,20,14,0.93) 0%,rgba(5,24,18,0.86) 100%), url(${fieldBg})`,
        backgroundSize: 'cover',
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white flex items-center gap-3">
              <ScanSearch size={28} style={{ color: '#43e5a5' }} />
              Field Analysis
            </h1>
            <p className="text-white/50 mt-1 text-sm">Upload drone imagery for Agriculture-Vision anomaly segmentation</p>
          </div>
          <DemoModeBadge />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upload Panel */}
          <div className="space-y-5">
            {/* Field selector */}
            <div className="glass-card p-5">
              <label className="block text-sm font-semibold text-white/80 mb-3">Associate with field (optional)</label>
              <select
                className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                style={{ background: 'rgba(6,28,22,0.8)', border: '1px solid rgba(67,229,165,0.25)', color: '#f1fbf6' }}
                value={selectedFieldId}
                onChange={(e) => setSelectedFieldId(e.target.value)}
              >
                <option value="" style={{ background: '#0a3426' }}>No field association</option>
                {fields.map((f) => (
                  <option key={f.id} value={f.id} style={{ background: '#0a3426' }}>{f.name} ({f.crop})</option>
                ))}
              </select>
            </div>

            {/* Drop zone */}
            <div
              className="glass-card relative overflow-hidden cursor-pointer transition-all duration-300"
              style={{
                border: dragOver ? '2px dashed #43e5a5' : '2px dashed rgba(67,229,165,0.3)',
                background: dragOver ? 'rgba(67,229,165,0.07)' : undefined,
                minHeight: 220,
              }}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => document.getElementById('fileInput')?.click()}
            >
              <input
                id="fileInput"
                type="file"
                className="hidden"
                accept=".png,.jpg,.jpeg,.tiff,.webp"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
              />

              {previewUrl ? (
                <div className="relative rounded-2xl overflow-hidden">
                  <img src={previewUrl} alt="Preview" className="w-full h-56 object-cover rounded-2xl" />
                  {result?.maskUrl && stage === 'done' && (
                    <img
                      src={result.maskUrl}
                      alt="Anomaly Overlay"
                      className="w-full h-56 object-cover rounded-2xl absolute inset-0 pointer-events-none transition-opacity duration-500"
                    />
                  )}
                  {stage !== 'idle' && stage !== 'done' && stage !== 'error' && (
                    <div className="absolute inset-0 flex items-center justify-center rounded-2xl" style={{ background: 'rgba(3,20,14,0.7)' }}>
                      <div
                        className="w-full h-0.5 absolute"
                        style={{
                          background: 'linear-gradient(90deg,transparent,#43e5a5,transparent)',
                          animation: 'scanLine 1.5s linear infinite',
                          top: '50%',
                          boxShadow: '0 0 12px #43e5a5',
                        }}
                      />
                      <Loader message="Scanning..." size="sm" />
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-10 text-center">
                  <Upload size={48} style={{ color: '#43e5a5', opacity: 0.6 }} className="mb-4" />
                  <p className="text-white/70 font-semibold mb-1">Drag & Drop Drone Image</p>
                  <p className="text-white/35 text-sm">or click to browse</p>
                  <p className="text-white/25 text-xs mt-3">PNG · JPG · JPEG · TIFF · WebP · Max 50MB</p>
                </div>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm risk-bg-high" style={{ color: '#fca5a5' }}>
                <AlertTriangle size={16} />
                {error}
              </div>
            )}

            {/* Analyze button */}
            <button
              className="btn-primary w-full justify-center py-4 text-base"
              onClick={runAnalysis}
              disabled={stage !== 'idle' && stage !== 'done' && stage !== 'error'}
            >
              {stage === 'idle' || stage === 'error' ? (
                <><ScanSearch size={18} /> Analyze Field</>
              ) : stage === 'done' ? (
                <><ScanSearch size={18} /> Run Again</>
              ) : (
                <><div className="w-4 h-4 border-2 border-[#03140e]/50 border-t-[#03140e] rounded-full animate-spin" /> Analyzing...</>
              )}
            </button>

            {/* Progress stages */}
            {stage !== 'idle' && (
              <div className="glass-card p-5 space-y-3">
                <p className="text-sm font-bold text-white/80 mb-2">Analysis Pipeline</p>
                {stages.map((s, i) => {
                  const isDone = stage === 'done' || i < currentStageIdx;
                  const isActive = s.key === stage;
                  return (
                    <div key={s.key} className="flex items-center gap-3 text-sm">
                      <div
                        className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-xs"
                        style={{
                          background: isDone ? '#43e5a5' : isActive ? 'rgba(67,229,165,0.25)' : 'rgba(255,255,255,0.08)',
                          border: isActive ? '2px solid #43e5a5' : 'none',
                        }}
                      >
                        {isDone ? '✓' : isActive ? <div className="w-2 h-2 rounded-full bg-[#43e5a5] animate-pulse" /> : ''}
                      </div>
                      <span style={{ color: isDone ? '#43e5a5' : isActive ? '#f1fbf6' : 'rgba(255,255,255,0.35)' }}>{s.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Results Panel */}
          <div>
            {!result && stage !== 'done' && (
              <div className="glass-card h-full flex items-center justify-center p-12 text-center min-h-[400px]">
                <div>
                  <ScanSearch size={64} style={{ color: 'rgba(67,229,165,0.25)' }} className="mx-auto mb-6" />
                  <h3 className="text-xl font-bold text-white/60 mb-3">No Analysis Yet</h3>
                  <p className="text-sm text-white/35 max-w-sm">Upload a drone image and click Analyze Field to run Agriculture-Vision anomaly segmentation.</p>
                </div>
              </div>
            )}

            {result && (
              <div className="space-y-5">
                {/* Score row */}
                <div className="glass-card p-6 flex items-center gap-8 flex-wrap">
                  <HealthScoreRing score={result.healthScore} size={110} label="Health Score" />
                  <div className="flex-1 min-w-0 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: 'Healthy Area', value: result.healthyAreaHectares != null ? `${result.healthyAreaHectares.toFixed(1)} ha` : 'Not available', color: '#43e5a5' },
                        { label: 'Affected Area', value: result.affectedAreaHectares != null ? `${result.affectedAreaHectares.toFixed(1)} ha` : 'Not available', color: '#ef4444' },
                        { label: 'Risk Percentage', value: `${result.riskPercentage}%`, color: '#f59e0b' },
                        { label: 'Vegetation Index', value: result.vegetationIndex != null ? result.vegetationIndex.toFixed(2) : 'Not available', color: '#38bdf8' },
                      ].map(({ label, value, color }) => (
                        <div key={label} className="rounded-xl px-3 py-2.5" style={{ background: `${color}10`, border: `1px solid ${color}25` }}>
                          <div className="text-xs text-white/45">{label}</div>
                          <div className="text-base font-bold mt-0.5" style={{ color }}>{value}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Agriculture-Vision anomaly info box */}
                <div
                  className="flex items-start gap-3 px-4 py-3 rounded-xl text-xs"
                  style={{ background: 'rgba(56,189,248,0.08)', border: '1px solid rgba(56,189,248,0.2)', color: 'rgba(255,255,255,0.6)' }}
                >
                  <Info size={14} style={{ color: '#38bdf8', marginTop: 2 }} />
                  <span>
                    <strong style={{ color: '#38bdf8' }}>Agriculture-Vision Dataset</strong> — Anomaly classes represent aerial farmland patterns (Cloud Shadow, Double Plant, Planter Skip, Standing Water, Waterway, Weed Cluster). These are not crop leaf diseases.
                  </span>
                </div>

                {result.summary && (
                  <div className="glass-card p-5 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-white">
                      <CheckCircle size={15} style={{ color: '#43e5a5' }} /> Analysis Summary
                    </div>
                    <p className="text-sm text-white/65 leading-relaxed">{result.summary}</p>
                    <p className="text-xs text-white/40">
                      Source: {result.analysisSource === 'trained_agriculture_vision_model' ? 'trained Agriculture-Vision model' : result.analysisSource || 'backend analysis'}
                    </p>
                  </div>
                )}

                {/* Detected anomalies */}
                <div className="glass-card p-6">
                  <h3 className="text-base font-bold text-white mb-4">Detected Anomalies</h3>
                  <div className="space-y-3">
                    {result.anomalies.map((a) => (
                      <div key={a.type} className="rounded-xl p-3" style={{ background: `${a.color}0d`, border: `1px solid ${a.color}2a` }}>
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ background: a.color }} />
                            <span className="text-sm font-semibold text-white">{a.label}</span>
                          </div>
                          <div className="flex items-center gap-3 text-xs">
                            <span style={{ color: a.color }} className="font-bold">{a.areaHectares} ha</span>
                            <span className="text-white/40">{a.confidence.toFixed(1)}% conf.</span>
                          </div>
                        </div>
                        <div className="health-bar-track">
                          <div style={{ width: `${a.areaPercentage}%`, height: '100%', borderRadius: 20, background: a.color, opacity: 0.7 }} />
                        </div>
                        <p className="text-xs text-white/40 mt-1.5">{a.description}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {(result.recommendations?.length || result.actionableTips?.length) ? (
                  <div className="glass-card p-6 space-y-5">
                    <div>
                      <h3 className="text-base font-bold text-white mb-3">Recommended Actions</h3>
                      <ul className="space-y-2 text-sm text-white/65">
                        {(result.recommendations || []).map((recommendation) => <li key={recommendation} className="flex gap-2"><CheckCircle size={15} className="shrink-0 mt-0.5" style={{ color: '#43e5a5' }} />{recommendation}</li>)}
                      </ul>
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white mb-3">Actionable Farming Tips</h3>
                      <ul className="space-y-2 text-sm text-white/65">
                        {(result.actionableTips || []).map((tip) => <li key={tip} className="flex gap-2"><Info size={15} className="shrink-0 mt-0.5" style={{ color: '#38bdf8' }} />{tip}</li>)}
                      </ul>
                    </div>
                  </div>
                ) : null}

                {/* Model metrics */}
                {result.modelEvaluated && result.modelMetrics && (
                  <div className="glass-card p-5">
                    <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                      <CheckCircle size={14} style={{ color: '#43e5a5' }} /> Model Evaluation Metrics
                    </h3>
                    <div className="grid grid-cols-4 gap-3 text-center text-xs">
                      {[
                        { k: 'mIoU', v: result.modelMetrics.mIoU },
                        { k: 'Precision', v: result.modelMetrics.precision },
                        { k: 'Recall', v: result.modelMetrics.recall },
                        { k: 'Dice', v: result.modelMetrics.dice },
                      ].map(({ k, v }) => (
                        <div key={k} className="rounded-lg py-2" style={{ background: 'rgba(67,229,165,0.08)' }}>
                          <div className="font-bold text-sm" style={{ color: '#43e5a5' }}>{v.toFixed(3)}</div>
                          <div className="text-white/40 mt-0.5">{k}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex flex-wrap gap-3">
                  <button className="btn-primary" onClick={() => navigate('/health-map')}>
                    <Map size={16} /> View Health Map
                  </button>
                  <button className="btn-secondary" onClick={() => navigate('/disease-detection')}>
                    <Bug size={16} /> Disease Analysis
                  </button>
                  <button className="btn-secondary" onClick={() => navigate('/yield-prediction')}>
                    <ChevronRight size={16} /> Predict Yield
                  </button>
                  <button className="btn-secondary" onClick={() => navigate('/reports')}>
                    <FileText size={16} /> Generate Report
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
