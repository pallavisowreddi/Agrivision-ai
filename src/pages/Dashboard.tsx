import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AreaChart, Area, PieChart, Pie, Cell, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend
} from 'recharts';
import {
  ScanSearch, Bug, TrendingUp, Map, Bot, FileText,
  Activity, AlertTriangle, Leaf, Clock, CheckCircle,
  ChevronRight, BarChart3
} from 'lucide-react';
import { fieldService } from '../services/fieldService';
import { Field } from '../types';
import DemoModeBadge from '../components/common/DemoModeBadge';
import dashBg from '../assets/backgrounds/dashboard-bg.png';

const anomalyData: Array<{ name: string; value: number; color: string }> = [];
const yieldData: Array<{ crop: string; predicted: number; benchmark: number }> = [];

const quickActions = [
  { icon: ScanSearch, label: 'Analyze New Image', to: '/field-analysis', color: '#43e5a5' },
  { icon: Bug, label: 'Detect Disease', to: '/disease-detection', color: '#f59e0b' },
  { icon: TrendingUp, label: 'Predict Yield', to: '/yield-prediction', color: '#a78bfa' },
  { icon: Map, label: 'Open Health Map', to: '/health-map', color: '#38bdf8' },
  { icon: Bot, label: 'Ask AI Assistant', to: '/ai-assistant', color: '#43e5a5' },
  { icon: FileText, label: 'Generate Report', to: '/reports', color: '#fb7185' },
];

function MetricCard({ label, value, unit, icon: Icon, color, sub }: {
  label: string; value: string | number; unit?: string;
  icon: React.ElementType; color: string; sub?: string;
}) {
  return (
    <div
      className="glass-card glass-card-hover p-6 flex items-start gap-4"
      style={{ transition: 'all 0.3s ease' }}
    >
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: `${color}18`, border: `1px solid ${color}44` }}
      >
        <Icon size={22} style={{ color }} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-white/50 font-medium mb-1">{label}</p>
        <p className="text-2xl font-extrabold text-white leading-none">
          {value}<span className="text-sm font-medium text-white/50 ml-1">{unit}</span>
        </p>
        {sub && <p className="text-xs text-white/35 mt-1">{sub}</p>}
      </div>
    </div>
  );
}

const COLORS_TOOLTIP: Record<string, string> = { health: '#43e5a5', risk: '#ef4444' };

export default function Dashboard() {
  const navigate = useNavigate();
  const [fields, setFields] = useState<Field[]>([]);
  const [selectedField, setSelectedField] = useState<Field | null>(null);
  const [history, setHistory] = useState<Array<{ month: string; health: number; risk: number }>>([]);

  useEffect(() => {
    fieldService.getFields().then((nextFields) => { setFields(nextFields); setSelectedField(nextFields[0] || null); });
  }, []);

  const showHealthTrend = history.length > 0;

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundImage: `linear-gradient(160deg,rgba(3,20,14,0.92) 0%,rgba(6,28,20,0.85) 100%), url(${dashBg})`,
        backgroundSize: 'cover',
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">

        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-white flex items-center gap-3">
              <BarChart3 size={28} style={{ color: '#43e5a5' }} />
              Dashboard
            </h1>
            <p className="text-white/50 mt-1 text-sm">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select
              className="rounded-xl px-4 py-2 text-sm font-medium outline-none"
              style={{
                background: 'rgba(12,48,38,0.65)',
                border: '1px solid rgba(67,229,165,0.25)',
                color: '#f1fbf6',
              }}
              value={selectedField?.id || ''}
              onChange={(e) => {
                const f = fields.find((f) => f.id === e.target.value);
                if (f) setSelectedField(f);
              }}
            >
              {fields.map((f) => (
                <option key={f.id} value={f.id} style={{ background: '#0a3426' }}>{f.name}</option>
              ))}
            </select>
            <DemoModeBadge inline={true} />
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <MetricCard label="Total Fields" value={fields.length} icon={Leaf} color="#43e5a5" sub="Monitored" />
          <MetricCard label="Healthy Area" value="No data" icon={CheckCircle} color="#43e5a5" sub="Analysis required" />
          <MetricCard label="Risk Area" value="No data" icon={AlertTriangle} color="#f59e0b" sub="Analysis required" />
          <MetricCard label="Avg Health" value={selectedField?.healthScore ?? 'No data'} unit={selectedField?.healthScore != null ? '%' : undefined} icon={Activity} color="#38bdf8" sub={selectedField?.name || 'No field selected'} />
          <MetricCard label="Predicted Yield" value="No data" icon={TrendingUp} color="#a78bfa" sub="Prediction required" />
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-8">
          {/* Health Trend */}
          <div className="lg:col-span-2 glass-card p-6">
            <h3 className="text-base font-bold text-white mb-1">Field Health Trend</h3>
            <p className="text-xs text-white/40 mb-4">Available health history for the selected field</p>
            {showHealthTrend ? (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={history}>
                  <defs>
                    <linearGradient id="healthGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#43e5a5" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#43e5a5" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: 'rgba(6,28,22,0.95)', border: '1px solid rgba(67,229,165,0.3)', borderRadius: 12, color: '#f1fbf6' }}
                    formatter={(val: number, name: string) => [`${val}%`, name === 'health' ? 'Health' : 'Risk']}
                  />
                  <Area type="monotone" dataKey="health" stroke="#43e5a5" fill="url(#healthGrad)" strokeWidth={2} dot={{ fill: '#43e5a5', r: 4 }} />
                  <Area type="monotone" dataKey="risk" stroke="#ef4444" fill="url(#riskGrad)" strokeWidth={2} dot={{ fill: '#ef4444', r: 4 }} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-[220px] items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/5 text-center text-sm text-white/55 px-6">
                Not enough historical field analyses yet. Run field analyses to build the health trend.
              </div>
            )}
          </div>

          {/* Anomaly pie */}
          <div className="glass-card p-6">
            <h3 className="text-base font-bold text-white mb-1">Anomaly Distribution</h3>
            <p className="text-xs text-white/40 mb-4">Agriculture-Vision segmentation classes</p>
            {anomalyData.length > 0 ? <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={anomalyData} cx="50%" cy="50%" innerRadius={42} outerRadius={68} dataKey="value" paddingAngle={2}>
                  {anomalyData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: 'rgba(6,28,22,0.95)', border: '1px solid rgba(67,229,165,0.3)', borderRadius: 12, color: '#f1fbf6' }}
                  formatter={(val: number) => [`${val}%`]}
                />
              </PieChart>
            </ResponsiveContainer> : <div className="flex h-[160px] items-center justify-center text-sm text-white/45">No data</div>}
            {anomalyData.length > 0 && <div className="space-y-1.5 mt-2">
              {anomalyData.slice(0, 4).map((d) => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ background: d.color }} />
                    <span className="text-white/55">{d.name}</span>
                  </div>
                  <span className="font-semibold text-white/70">{d.value}%</span>
                </div>
              ))}
            </div>}
          </div>
        </div>

        {/* Yield Prediction + Activity + Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Yield bar chart */}
          <div className="glass-card p-6">
            <h3 className="text-base font-bold text-white mb-1">Yield Forecast</h3>
            <p className="text-xs text-white/40 mb-4">Predicted vs regional average (t/ha)</p>
            {yieldData.length > 0 ? <ResponsiveContainer width="100%" height={180}>
              <BarChart data={yieldData} barGap={4}>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" />
                <XAxis dataKey="crop" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: 'rgba(6,28,22,0.95)', border: '1px solid rgba(67,229,165,0.3)', borderRadius: 12, color: '#f1fbf6' }} />
                <Bar dataKey="predicted" fill="#43e5a5" radius={[6, 6, 0, 0]} name="Predicted" />
                <Bar dataKey="benchmark" fill="rgba(67,229,165,0.25)" radius={[6, 6, 0, 0]} name="Avg" />
              </BarChart>
            </ResponsiveContainer> : <div className="flex h-[180px] items-center justify-center text-sm text-white/45">No data</div>}
          </div>

          {/* Recent Activity */}
          <div className="glass-card p-6">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <Clock size={16} style={{ color: '#43e5a5' }} /> Recent Activity
            </h3>
            <div className="flex min-h-[140px] items-center justify-center text-sm text-white/45">No data</div>
          </div>

          {/* Quick Actions */}
          <div className="glass-card p-6">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <ChevronRight size={16} style={{ color: '#43e5a5' }} /> Quick Actions
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {quickActions.map(({ icon: Icon, label, to, color }) => (
                <button
                  key={to}
                  onClick={() => navigate(to)}
                  className="flex flex-col items-center gap-2 p-3 rounded-xl text-center text-xs font-semibold transition-all duration-200 hover:-translate-y-1"
                  style={{
                    background: `${color}12`,
                    border: `1px solid ${color}33`,
                    color: '#f1fbf6',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = color + '66')}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = color + '33')}
                >
                  <Icon size={18} style={{ color }} />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Field cards */}
        <div className="mt-8">
          <h3 className="text-xl font-bold text-white mb-5">Field Overview</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {fields.map((f) => {
              const statusColor = f.status === 'healthy' ? '#43e5a5' : f.status === 'moderate' ? '#f59e0b' : '#94a3b8';
              return (
                <div
                  key={f.id}
                  className="glass-card p-5 cursor-pointer transition-all duration-300 hover:-translate-y-1"
                  onClick={() => { setSelectedField(f); navigate('/field-analysis'); }}
                  style={{ borderColor: selectedField?.id === f.id ? statusColor + '66' : undefined }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold px-2 py-1 rounded-full uppercase" style={{ background: statusColor + '18', color: statusColor }}>
                      {f.status ? f.status.replace('_', ' ') : 'no analysis'}
                    </span>
                    <span className="text-xs text-white/35">{f.area != null ? `${f.area} ha` : 'Area unavailable'}</span>
                  </div>
                  <h4 className="text-sm font-bold text-white mb-1 truncate">{f.name}</h4>
                  <p className="text-xs text-white/45 mb-3">{f.crop} · {f.location.split(',')[0]}</p>
                  <div className="health-bar-track">
                    <div className="health-bar-fill" style={{ width: `${f.healthScore || 0}%`, background: `linear-gradient(90deg,${statusColor},${statusColor}88)` }} />
                  </div>
                  <div className="flex justify-between text-xs mt-2">
                    <span className="text-white/40">Health</span>
                    <span className="font-bold" style={{ color: statusColor }}>{f.healthScore != null ? `${f.healthScore}%` : 'No data'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
