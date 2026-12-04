import { useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import homepageBg from '../assets/backgrounds/homepage-bg.png';
import {
  ScanSearch, Bug, TrendingUp, Map, Bot, FileText,
  Radio, BarChart3, Shield, Zap, ChevronRight, Leaf,
  Cpu, Database, Globe
} from 'lucide-react';

/* ── Animated Counter ── */
function AnimatedCount({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let start: number | null = null;
    const duration = 1800;
    const step = (ts: number) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / duration, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      setVal(Math.floor(ease * target));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target]);
  return <>{val}{suffix}</>;
}

const capabilities = [
  { icon: ScanSearch, title: 'Aerial Field Analysis', desc: 'Upload drone imagery for pixel-level segmentation of farmland anomalies using Agriculture-Vision patterns.', color: '#43e5a5' },
  { icon: Bug, title: 'Crop Disease Detection', desc: 'Leaf-level pathology classification — Blight, Rust, Mildew and more — with confidence scoring.', color: '#f59e0b' },
  { icon: TrendingUp, title: 'Yield Prediction', desc: 'Agronomic regression model using crop type, climate data, soil inputs, and drone-derived health indices.', color: '#a78bfa' },
  { icon: Map, title: 'Field Health Map', desc: 'Interactive Leaflet maps with color-coded health zones (Healthy / Moderate / High Risk / Critical).', color: '#38bdf8' },
  { icon: Radio, title: 'Live Drone Monitor', desc: 'Real-time WebSocket drone telemetry — altitude, speed, battery, scan coverage, live anomaly flags.', color: '#fb7185' },
  { icon: Bot, title: 'Living AI Assistant', desc: 'Animated robot assistant powered by FastAPI chat endpoint — explains field health, recommends actions.', color: '#34d399' },
  { icon: FileText, title: 'Automated Reports', desc: 'Generate comprehensive field audit reports with charts, metrics, findings, and agronomic recommendations.', color: '#fbbf24' },
  { icon: BarChart3, title: 'Dashboard Analytics', desc: 'Live metric counters, health trends, disease distribution, and yield forecast charts via Recharts.', color: '#c084fc' },
];

const howItWorks = [
  { step: '01', title: 'Upload Drone Image', desc: 'Drag-and-drop your aerial or close-up crop imagery into the analysis portal.', icon: '📡' },
  { step: '02', title: 'AI Processing', desc: 'Agriculture-Vision segmentation model processes the image through PyTorch inference pipeline.', icon: '🧠' },
  { step: '03', title: 'Anomaly Detection', desc: 'Weed clusters, standing water, double-plant, planter skips, waterways flagged with confidence.', icon: '🔍' },
  { step: '04', title: 'Health Assessment', desc: 'Field health score, risk zones, vegetation index, and spatial anomaly maps generated instantly.', icon: '📊' },
  { step: '05', title: 'Yield Forecast', desc: 'Agronomic model computes yield prediction using climate, soil, and image-derived health features.', icon: '🌾' },
  { step: '06', title: 'Report & Act', desc: 'Download comprehensive PDF report with findings, maps, and prioritized agronomic recommendations.', icon: '📋' },
];

const techStack = [
  { icon: Cpu, name: 'PyTorch', role: 'Deep Learning Inference' },
  { icon: Database, name: 'Agriculture-Vision', role: 'Aerial Farmland Dataset' },
  { icon: Globe, name: 'FastAPI', role: 'Backend REST API' },
  { icon: BarChart3, name: 'Recharts + Leaflet', role: 'Data Visualization' },
  { icon: Leaf, name: 'React + TypeScript', role: 'Frontend Framework' },
  { icon: Shield, name: 'Scikit-learn', role: 'Yield Regression Model' },
];

export default function Home() {
  const navigate = useNavigate();
  const heroRef = useRef<HTMLDivElement>(null);

  return (
    <div className="crop-wind-overlay" style={{ background: '#03140e' }}>
      {/* ── HERO ── */}
      <section
        ref={heroRef}
        className="relative min-h-screen flex items-center justify-between overflow-hidden"
        style={{
          backgroundImage: `url(${homepageBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          padding: '0 6%',
        }}
      >
        {/* Dark overlay */}
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(90deg,rgba(2,20,14,0.88) 0%,rgba(4,22,16,0.62) 40%,rgba(0,0,0,0.22) 100%)',
          }}
        />

        {/* Animated particles */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {[10, 28, 52, 74, 88].map((left, i) => (
            <span
              key={i}
              className="absolute w-1.5 h-1.5 rounded-full"
              style={{
                left: `${left}%`,
                bottom: '-10px',
                background: 'rgba(67,229,165,0.65)',
                boxShadow: '0 0 10px rgba(67,229,165,0.6)',
                animation: `particleFloat ${8 + i * 1.5}s linear infinite`,
                animationDelay: `${-i * 2}s`,
              }}
            />
          ))}
        </div>

        {/* Drone animation */}
        <div
          className="absolute pointer-events-none"
          style={{ top: '18%', right: '22%', width: 220, height: 280, zIndex: 4 }}
        >
          <div
            style={{
              fontSize: 80,
              position: 'absolute',
              left: '50%',
              animation: 'droneHover 4s ease-in-out infinite',
              filter: 'drop-shadow(0 0 18px rgba(67,229,165,0.6))',
            }}
          >
            🚁
          </div>
          <div
            style={{
              position: 'absolute',
              top: 86,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 220,
              height: 200,
              background: 'linear-gradient(to bottom,rgba(67,229,165,0.4),rgba(67,229,165,0.1),transparent)',
              clipPath: 'polygon(50% 0,100% 100%,0 100%)',
              animation: 'beamPulse 2.8s ease infinite',
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: 28,
              left: 20,
              width: 180,
              height: 2,
              background: '#7fffd4',
              boxShadow: '0 0 12px #7fffd4',
              animation: 'scanLine 3s linear infinite',
            }}
          />
        </div>

        {/* Hero content */}
        <div
          className="relative z-10 max-w-xl"
          style={{ animation: 'fadeUp 1s ease forwards' }}
        >
          <div
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm mb-6"
            style={{
              border: '1px solid rgba(67,229,165,0.3)',
              background: 'rgba(67,229,165,0.08)',
              backdropFilter: 'blur(12px)',
            }}
          >
            <span className="w-2 h-2 rounded-full bg-[#43e5a5] animate-pulse" />
            AI • Drone Imagery • Smart Farming
          </div>

          <h1
            className="font-extrabold leading-[1.05] text-white"
            style={{ fontSize: 'clamp(46px,6.5vw,80px)' }}
          >
            AI-Powered{' '}
            <span style={{ color: '#43e5a5' }}>Smart</span>
            <br />Agriculture
          </h1>

          <p className="mt-6 text-lg leading-relaxed" style={{ color: '#d5ede4', maxWidth: 480 }}>
            Analyze your fields. Detect crop risks. Predict yield.
            <br />Make smarter farming decisions with drone imagery &amp; deep learning.
          </p>

          <div className="flex flex-wrap gap-4 mt-8">
            <button className="btn-primary text-base" onClick={() => navigate('/field-analysis')}>
              <ScanSearch size={18} />
              Analyze Your Field
            </button>
            <button className="btn-secondary text-base" onClick={() => navigate('/dashboard')}>
              Explore Dashboard
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Feature pills */}
          <div className="grid grid-cols-2 gap-3 mt-10">
            {['🌱 Field Segmentation', '📈 Crop Health', '⚠️ Anomaly Detection', '🛰️ Drone Analytics'].map((f) => (
              <div
                key={f}
                className="px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 hover:-translate-y-1"
                style={{
                  background: 'rgba(255,255,255,0.07)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#e5f5ef',
                }}
              >
                {f}
              </div>
            ))}
          </div>
        </div>

        {/* Glass status card */}
        <div
          className="relative z-10 hidden lg:block"
          style={{
            width: 300,
            background: 'rgba(255,255,255,0.08)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.15)',
            borderRadius: 24,
            padding: 28,
            boxShadow: '0 20px 50px rgba(0,0,0,0.35)',
            animation: 'float 6s ease-in-out infinite',
          }}
        >
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2.5 h-2.5 rounded-full bg-[#43e5a5] animate-pulse" />
            <h3 className="font-bold text-sm">Live AI Scan</h3>
          </div>
          <div className="h-2 rounded-full overflow-hidden mb-5" style={{ background: 'rgba(255,255,255,0.12)' }}>
            <div className="h-full rounded-full" style={{ width: '0%', background: 'linear-gradient(90deg,#43e5a5,#7fffd4)' }} />
          </div>
          <ul className="space-y-2 text-sm" style={{ color: '#d5f7e7' }}>
            {['Upload an image to begin', 'No field analysis loaded', 'No anomaly result loaded', 'No health score loaded'].map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div className="mt-5 grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl py-2" style={{ background: 'rgba(67,229,165,0.12)' }}>
              <div className="text-xl font-bold" style={{ color: '#43e5a5' }}>
                No data
              </div>
              <div className="text-xs text-white/50">Health Score</div>
            </div>
            <div className="rounded-xl py-2" style={{ background: 'rgba(67,229,165,0.12)' }}>
              <div className="text-xl font-bold" style={{ color: '#43e5a5' }}>
                No data
              </div>
              <div className="text-xs text-white/50">Pred. Yield</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS ── */}
      <section className="py-16" style={{ background: 'rgba(6,28,22,0.8)' }}>
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { value: 21061, suffix: '+', label: 'Training Images', sub: 'Agriculture-Vision 2019' },
              { value: 6, suffix: '', label: 'Anomaly Classes', sub: 'Aerial Farmland Patterns' },
              { value: 9, suffix: '', label: 'AI Modules', sub: 'End-to-End Pipeline' },
              { value: 98, suffix: '%', label: 'Cloud Shadow Recall', sub: 'Agriculture-Vision Benchmark' },
            ].map(({ value, suffix, label, sub }) => (
              <div
                key={label}
                className="rounded-2xl p-6 text-center"
                style={{
                  background: 'rgba(12,48,38,0.55)',
                  border: '1px solid rgba(67,229,165,0.15)',
                }}
              >
                <div className="text-3xl font-extrabold mb-1" style={{ color: '#43e5a5' }}>
                  <AnimatedCount target={value} suffix={suffix} />
                </div>
                <div className="text-sm font-semibold text-white/80">{label}</div>
                <div className="text-xs text-white/40 mt-1">{sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="py-20 max-w-7xl mx-auto px-6">
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold mb-4" style={{ background: 'rgba(67,229,165,0.1)', color: '#43e5a5', border: '1px solid rgba(67,229,165,0.25)' }}>
            <Zap size={14} /> System Flow
          </div>
          <h2 className="text-4xl font-extrabold text-white">How It Works</h2>
          <p className="text-white/50 mt-3">Complete drone-to-decision AI pipeline</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {howItWorks.map(({ step, title, desc, icon }) => (
            <div
              key={step}
              className="glass-card glass-card-hover p-6 relative overflow-hidden"
              style={{ transition: 'all 0.3s ease' }}
            >
              <div
                className="absolute top-4 right-4 text-4xl font-black"
                style={{ color: 'rgba(67,229,165,0.07)', lineHeight: 1 }}
              >
                {step}
              </div>
              <div className="text-3xl mb-4">{icon}</div>
              <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
              <p className="text-sm text-white/55 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── CAPABILITIES ── */}
      <section className="py-20" style={{ background: 'rgba(4,18,12,0.8)' }}>
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold mb-4" style={{ background: 'rgba(67,229,165,0.1)', color: '#43e5a5', border: '1px solid rgba(67,229,165,0.25)' }}>
              <Cpu size={14} /> AI Capabilities
            </div>
            <h2 className="text-4xl font-extrabold text-white">Intelligent Agriculture Suite</h2>
            <p className="text-white/50 mt-3">Eight AI modules powering smarter crop decisions</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {capabilities.map(({ icon: Icon, title, desc, color }) => (
              <div
                key={title}
                className="glass-card p-6 group cursor-pointer transition-all duration-300 hover:-translate-y-2"
                style={{ '--hover-border': color } as React.CSSProperties}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLDivElement).style.borderColor = color + '66';
                  (e.currentTarget as HTMLDivElement).style.boxShadow = `0 12px 40px ${color}18`;
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(67,229,165,0.22)';
                  (e.currentTarget as HTMLDivElement).style.boxShadow = 'none';
                }}
              >
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                  style={{ background: `${color}18`, border: `1px solid ${color}44` }}
                >
                  <Icon size={22} style={{ color }} />
                </div>
                <h3 className="text-base font-bold text-white mb-2">{title}</h3>
                <p className="text-xs text-white/50 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TECH STACK ── */}
      <section className="py-20 max-w-7xl mx-auto px-6">
        <div className="text-center mb-14">
          <h2 className="text-4xl font-extrabold text-white">Technology Stack</h2>
          <p className="text-white/50 mt-3">Production-grade tools for academic excellence</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {techStack.map(({ icon: Icon, name, role }) => (
            <div
              key={name}
              className="glass-card glass-card-hover p-5 flex flex-col items-center text-center gap-3"
              style={{ transition: 'all 0.3s ease' }}
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(67,229,165,0.12)', border: '1px solid rgba(67,229,165,0.25)' }}
              >
                <Icon size={22} style={{ color: '#43e5a5' }} />
              </div>
              <div>
                <div className="text-sm font-bold text-white">{name}</div>
                <div className="text-xs text-white/40 mt-0.5">{role}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ── */}
      <section
        className="py-24 text-center px-6"
        style={{
          background: 'linear-gradient(180deg,rgba(4,18,12,0.8) 0%,rgba(6,35,25,0.95) 100%)',
          borderTop: '1px solid rgba(67,229,165,0.1)',
        }}
      >
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold mb-6" style={{ background: 'rgba(67,229,165,0.1)', color: '#43e5a5', border: '1px solid rgba(67,229,165,0.25)' }}>
          <Leaf size={14} /> Start Analyzing
        </div>
        <h2 className="text-5xl font-extrabold text-white mb-5">
          Ready to Analyze<br />Your Field?
        </h2>
        <p className="text-white/50 text-lg mb-10 max-w-xl mx-auto">
          Upload a drone image, run the AI pipeline, get instant field health insights.
        </p>
        <div className="flex flex-wrap gap-4 justify-center">
          <button className="btn-primary text-base px-8 py-4" onClick={() => navigate('/field-analysis')}>
            <ScanSearch size={20} />
            Analyze Your Field
          </button>
          <button className="btn-secondary text-base px-8 py-4" onClick={() => navigate('/dashboard')}>
            View Dashboard
            <ChevronRight size={18} />
          </button>
        </div>
      </section>

      <style>{`
        @keyframes particleFloat {
          0% { transform: translate3d(0,20px,0); opacity: 0; }
          15% { opacity: 0.7; }
          50% { transform: translate3d(25px,-45vh,0); opacity: 0.5; }
          100% { transform: translate3d(-15px,-105vh,0); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
