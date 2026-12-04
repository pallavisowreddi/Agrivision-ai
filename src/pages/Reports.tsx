import { useState, useEffect, useRef } from 'react';
import { FileText, Download, Printer, CheckCircle, AlertTriangle, Leaf, Bug, TrendingUp, Map, Shield } from 'lucide-react';
import { reportService } from '../services/reportService';
import { fieldService } from '../services/fieldService';
import { FieldReport } from '../types';
import DemoModeBadge from '../components/common/DemoModeBadge';
import reportBg from '../assets/backgrounds/reports-bg.png';

export default function Reports() {
  const [report, setReport] = useState<FieldReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [fieldId, setFieldId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fieldService.getFields().then(async (fields) => {
      const selected = fields[0];
      if (!selected) return;
      setFieldId(selected.id);
      setReport(await reportService.getReport(selected.id));
    }).catch(() => setError('No report is available for the current database records.')).finally(() => setLoading(false));
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = async () => {
    try {
      if (!fieldId) return;
      const blob = await reportService.downloadPdf(fieldId);
      if (blob) {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `AgriVision_Report_${fieldId}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        window.print();
      }
    } catch {
      window.print();
    }
  };

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundImage: `linear-gradient(160deg,rgba(3,20,14,0.93) 0%,rgba(5,20,14,0.87) 100%), url(${reportBg})`,
        backgroundSize: 'cover',
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-white flex items-center gap-3">
              <FileText size={28} style={{ color: '#fbbf24' }} />
              Field Analysis Reports
            </h1>
            <p className="text-white/50 mt-1 text-sm">Comprehensive agricultural audit &amp; agronomic recommendations</p>
          </div>
          <div className="flex items-center gap-3">
            <DemoModeBadge />
            <button className="btn-secondary text-xs" onClick={handlePrint}>
              <Printer size={14} /> Print Report
            </button>
            <button className="btn-primary text-xs" onClick={handleDownload}>
              <Download size={14} /> Download PDF
            </button>
          </div>
        </div>

        {loading && <div className="glass-card p-8 text-center text-white/55">Loading stored report data...</div>}
        {error && <div className="glass-card p-8 text-center text-white/55">{error}</div>}

        {/* Printable Document Container */}
        {report && (
          <div
            ref={printRef}
            className="glass-card p-8 sm:p-12 space-y-8 print:bg-white print:text-slate-900 print:shadow-none"
            style={{ background: 'rgba(6,28,22,0.85)' }}
          >
            {/* Header / Letterhead */}
            <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-emerald-500/20">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Leaf size={22} style={{ color: '#43e5a5' }} />
                  <span className="text-xl font-extrabold text-white">AgriVision AI</span>
                </div>
                <p className="text-xs text-white/50">Smart Crop Disease Detection &amp; Yield Prediction Platform</p>
              </div>
              <div className="text-right text-xs text-white/50">
                <p className="font-bold text-white">Report ID: {report.id}</p>
                <p>Date: {report.generatedAt}</p>
                <p className="text-emerald-400">Status: Verified</p>
              </div>
            </div>

            {/* Field Overview */}
            <div>
              <h2 className="text-lg font-bold text-white mb-3">Field Target Information</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/20">
                  <span className="text-white/40 block">Field Name</span>
                  <span className="text-sm font-bold text-white">{report.fieldName}</span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/20">
                  <span className="text-white/40 block">Crop Type</span>
                  <span className="text-sm font-bold text-emerald-400">{report.crop || 'Not available'}</span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/20">
                  <span className="text-white/40 block">Total Area</span>
                  <span className="text-sm font-bold text-white">{report.area != null ? `${report.area} Hectares` : 'Not available'}</span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/20">
                  <span className="text-white/40 block">Health Score</span>
                  <span className="text-sm font-bold text-emerald-400">{report.analysis?.healthScore != null ? `${report.analysis.healthScore}%` : 'Not available'}</span>
                </div>
              </div>
            </div>

            {/* Executive Summary */}
            <div>
              <h2 className="text-lg font-bold text-white mb-2">Executive Summary</h2>
              <p className="text-sm text-white/70 leading-relaxed bg-emerald-950/30 p-4 rounded-xl border border-emerald-500/20">
                {report.summary}
              </p>
            </div>

            {/* Findings Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Field Anomaly */}
              <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/20 space-y-2">
                <h3 className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <Map size={14} /> Agriculture-Vision Anomalies
                </h3>
                <p className="text-2xl font-black text-white">{report.analysis?.riskPercentage != null ? `${report.analysis.riskPercentage}%` : 'Not available'} <span className="text-xs font-normal text-white/50">Affected</span></p>
                <p className="text-xs text-white/50">{report.analysis?.anomalies?.length ? `${report.analysis.anomalies.length} stored anomaly classes.` : 'Not available'}</p>
              </div>

              {/* Disease Diagnosis */}
              <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/20 space-y-2">
                <h3 className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <Bug size={14} /> Crop Pathology
                </h3>
                <p className="text-base font-bold text-white truncate">{report.disease?.disease || 'Not available'}</p>
                <p className="text-xs text-amber-300/70">{report.disease?.confidence != null ? `${report.disease.confidence}% Model Confidence · ${report.disease.riskLevel || 'Not available'} Risk` : 'Not available'}</p>
              </div>

              {/* Yield Forecast */}
              <div className="p-4 rounded-xl bg-purple-950/40 border border-purple-500/20 space-y-2">
                <h3 className="text-xs font-bold text-purple-400 flex items-center gap-1.5">
                  <TrendingUp size={14} /> Yield Forecast
                </h3>
                <p className="text-2xl font-black text-white">{report.yieldPred?.predictedYield ?? 'Not available'} <span className="text-xs font-normal text-white/50">{report.yieldPred?.unit || ''}</span></p>
                <p className="text-xs text-purple-300/70">Stored prediction record only</p>
              </div>
            </div>

            {/* Recommendations */}
            <div>
              <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                <CheckCircle size={18} style={{ color: '#43e5a5' }} /> Agronomic Action Plan
              </h2>
              <div className="space-y-2.5">
                {report.recommendations.map((rec, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/20 text-xs sm:text-sm text-white/80">
                    <span className="w-5 h-5 rounded-full bg-emerald-400/20 text-emerald-400 font-bold flex items-center justify-center shrink-0 text-xs">
                      {i + 1}
                    </span>
                    <span>{rec}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Academic Footnote */}
            <div className="pt-6 border-t border-white/10 text-xs text-white/40 flex flex-wrap items-center justify-between gap-2">
              <span>Author: {report.author}</span>
              <span>B.Tech Deep Learning Using Image Analytics</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
