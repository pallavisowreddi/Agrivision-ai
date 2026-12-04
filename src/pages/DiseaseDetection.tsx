import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Bug, AlertTriangle, CheckCircle, Bot, Map, Info, Leaf } from 'lucide-react';
import { diseaseService } from '../services/diseaseService';
import { DiseasePredictionResult } from '../types';
import { Loader } from '../components/common/Loader';
import DemoModeBadge from '../components/common/DemoModeBadge';
import diseaseBg from '../assets/backgrounds/disease-detection-bg.png';

const CROP_OPTIONS = ['Maize', 'Soybean', 'Winter Wheat', 'Rice', 'Cotton', 'Barley', 'Sunflower'];

const riskStyle: Record<string, { bg: string; text: string; border: string }> = {
  Low:      { bg: 'rgba(67,229,165,0.12)',  text: '#43e5a5', border: 'rgba(67,229,165,0.35)' },
  Moderate: { bg: 'rgba(245,158,11,0.12)',  text: '#f59e0b', border: 'rgba(245,158,11,0.35)' },
  High:     { bg: 'rgba(249,115,22,0.12)',  text: '#f97316', border: 'rgba(249,115,22,0.35)' },
  Critical: { bg: 'rgba(239,68,68,0.15)',   text: '#ef4444', border: 'rgba(239,68,68,0.45)' },
};

export default function DiseaseDetection() {
  const navigate = useNavigate();
  const [cropType, setCropType] = useState('Maize');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [result, setResult] = useState<DiseasePredictionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file.');
      return;
    }
    if (file.size > 30 * 1024 * 1024) {
      setError('File too large. Max 30MB allowed.');
      return;
    }
    setError(null);
    setPreviewUrl(URL.createObjectURL(file));
    setImageFile(file);
    setResult(null);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, []);

  const runPrediction = async () => {
    if (!imageFile) {
      setError('A real crop leaf image is required.');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await diseaseService.predictDisease(imageFile, cropType);
      setResult(res);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.response?.data?.details || 'Disease prediction failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const risk = result ? riskStyle[result.riskLevel] : null;

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundImage: `linear-gradient(160deg,rgba(3,20,14,0.93) 0%,rgba(5,20,14,0.87) 100%), url(${diseaseBg})`,
        backgroundSize: 'cover',
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-white flex items-center gap-3">
              <Bug size={28} style={{ color: '#f59e0b' }} />
              Disease Detection
            </h1>
            <p className="text-white/50 mt-1 text-sm">Upload a close-up crop leaf image for pathology classification</p>
          </div>
          <DemoModeBadge />
        </div>

        {/* Disclaimer */}
        <div
          className="flex items-start gap-3 px-4 py-3 rounded-xl text-xs mb-6"
          style={{ background: 'rgba(56,189,248,0.08)', border: '1px solid rgba(56,189,248,0.2)', color: 'rgba(255,255,255,0.6)' }}
        >
          <Info size={14} style={{ color: '#38bdf8', marginTop: 2 }} />
          <span>
            <strong style={{ color: '#38bdf8' }}>Important:</strong> This module uses a separate crop leaf disease classification model (ResNet50/EfficientNet). It is distinct from the Agriculture-Vision aerial anomaly segmentation used in Field Analysis. Agriculture-Vision detects farmland-level patterns — not foliar plant diseases.
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input panel */}
          <div className="space-y-5">
            {/* Crop selector */}
            <div className="glass-card p-5">
              <label className="block text-sm font-semibold text-white/80 mb-3">Crop Type</label>
              <div className="flex flex-wrap gap-2">
                {CROP_OPTIONS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCropType(c)}
                    className="px-4 py-1.5 rounded-full text-sm font-medium transition-all"
                    style={{
                      background: cropType === c ? 'rgba(245,158,11,0.25)' : 'rgba(255,255,255,0.06)',
                      border: cropType === c ? '1px solid rgba(245,158,11,0.6)' : '1px solid rgba(255,255,255,0.1)',
                      color: cropType === c ? '#f59e0b' : 'rgba(255,255,255,0.55)',
                    }}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Drop zone */}
            <div
              className="glass-card relative overflow-hidden cursor-pointer transition-all duration-300"
              style={{
                border: dragOver ? '2px dashed #f59e0b' : '2px dashed rgba(245,158,11,0.3)',
                background: dragOver ? 'rgba(245,158,11,0.05)' : undefined,
                minHeight: 220,
              }}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => document.getElementById('diseaseFileInput')?.click()}
            >
              <input
                id="diseaseFileInput"
                type="file"
                className="hidden"
                accept="image/*"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
              />

              {previewUrl ? (
                <div className="relative">
                  <img src={previewUrl} alt="Crop" className="w-full h-56 object-cover rounded-2xl" />
                  {loading && (
                    <div className="absolute inset-0 flex items-center justify-center rounded-2xl" style={{ background: 'rgba(3,20,14,0.75)' }}>
                      <div className="w-full h-0.5 absolute" style={{ background: 'linear-gradient(90deg,transparent,#f59e0b,transparent)', animation: 'scanLine 1.5s linear infinite', top: '50%', boxShadow: '0 0 12px #f59e0b' }} />
                      <Loader message="Classifying..." size="sm" />
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-10 text-center">
                  <Upload size={48} style={{ color: '#f59e0b', opacity: 0.55 }} className="mb-4" />
                  <p className="text-white/65 font-semibold mb-1">Upload Crop Leaf Image</p>
                  <p className="text-white/35 text-sm">Close-up leaf photos work best for disease detection</p>
                  <p className="text-white/25 text-xs mt-2">PNG · JPG · JPEG · Max 30MB</p>
                </div>
              )}
            </div>

            {error && (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5' }}>
                <AlertTriangle size={16} /> {error}
              </div>
            )}

            <button
              className="w-full justify-center py-4 text-base font-bold rounded-2xl flex items-center gap-3 transition-all duration-250"
              style={{
                background: loading ? 'rgba(245,158,11,0.3)' : 'linear-gradient(135deg,#f59e0b,#d97706)',
                color: loading ? 'rgba(255,255,255,0.5)' : '#1c0a00',
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
              onClick={runPrediction}
              disabled={loading}
            >
              {loading ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Detecting Disease...</>
              ) : (
                <><Bug size={18} /> Analyze Disease</>
              )}
            </button>
          </div>

          {/* Result panel */}
          <div>
            {!result && !loading && (
              <div className="glass-card h-full flex items-center justify-center p-12 text-center min-h-[400px]">
                <div>
                  <Bug size={64} style={{ color: 'rgba(245,158,11,0.25)' }} className="mx-auto mb-6" />
                  <h3 className="text-xl font-bold text-white/55 mb-3">No Diagnosis Yet</h3>
                  <p className="text-sm text-white/30 max-w-sm">Upload a crop leaf image and click Analyze Disease to run pathology classification.</p>
                </div>
              </div>
            )}

            {loading && (
              <div className="glass-card h-full flex items-center justify-center p-12 min-h-[400px]">
                <Loader message="Running disease classifier..." size="lg" />
              </div>
            )}

            {result && risk && (
              <div className="space-y-5">
                {/* Main result card */}
                <div className="glass-card p-6">
                  <div className="flex items-start justify-between gap-4 mb-5">
                    <div>
                      <p className="text-xs text-white/45 mb-1">Diagnosed Condition</p>
                      <h2 className="text-xl font-extrabold text-white leading-tight">{result.disease}</h2>
                      <p className="text-sm text-white/50 mt-1">{result.cropType}</p>
                    </div>
                    <div
                      className="px-3 py-1.5 rounded-full text-sm font-bold shrink-0"
                      style={{ background: risk.bg, color: risk.text, border: `1px solid ${risk.border}` }}
                    >
                      {result.riskLevel} Risk
                    </div>
                  </div>

                  {/* Confidence bar */}
                  <div className="mb-5">
                    <div className="flex justify-between text-xs mb-2">
                      <span className="text-white/50">Model Confidence</span>
                      <span className="font-bold" style={{ color: risk.text }}>{result.confidence.toFixed(1)}%</span>
                    </div>
                    <div className="health-bar-track">
                      <div style={{ width: `${result.confidence}%`, height: '100%', borderRadius: 20, background: risk.text, transition: 'width 1.2s ease' }} />
                    </div>
                  </div>

                  <p className="text-xs text-white/35 flex items-center gap-1.5">
                    <Leaf size={11} /> Model: {result.modelName}
                  </p>
                </div>

                {/* Symptoms */}
                <div className="glass-card p-5">
                  <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                    <AlertTriangle size={14} style={{ color: '#f59e0b' }} /> Detected Symptoms
                  </h3>
                  <ul className="space-y-2">
                    {result.possibleSymptoms.map((s, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-white/60">
                        <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ background: '#f59e0b' }} />
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Recommended actions */}
                <div className="glass-card p-5">
                  <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                    <CheckCircle size={14} style={{ color: '#43e5a5' }} /> Recommended Actions
                  </h3>
                  <ol className="space-y-2">
                    {result.recommendedAction.map((a, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm text-white/60">
                        <span
                          className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                          style={{ background: 'rgba(67,229,165,0.15)', color: '#43e5a5' }}
                        >
                          {i + 1}
                        </span>
                        {a}
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Navigation buttons */}
                <div className="flex flex-wrap gap-3">
                  <button className="btn-primary" onClick={() => navigate('/ai-assistant')}>
                    <Bot size={16} /> Ask AI Assistant
                  </button>
                  <button className="btn-secondary" onClick={() => navigate('/field-analysis')}>
                    <Map size={16} /> View Field
                  </button>
                  <button className="btn-secondary" onClick={() => navigate('/reports')}>
                    Generate Report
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
