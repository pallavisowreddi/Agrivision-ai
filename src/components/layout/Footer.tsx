import { Link } from 'react-router-dom';
import { Leaf, Github, Database, AlertTriangle } from 'lucide-react';

const footerLinks = [
  { to: '/', label: 'Home' },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/field-analysis', label: 'Field Analysis' },
  { to: '/disease-detection', label: 'Disease Detection' },
  { to: '/yield-prediction', label: 'Yield Prediction' },
  { to: '/health-map', label: 'Health Map' },
  { to: '/ai-assistant', label: 'AI Assistant' },
  { to: '/reports', label: 'Reports' },
];

const techStack = [
  'React 18 + TypeScript + Vite',
  'FastAPI + Python 3.14',
  'PyTorch + Torchvision',
  'Agriculture-Vision Dataset',
  'Scikit-learn + XGBoost',
  'Leaflet Maps + Recharts',
  'SQLite → PostgreSQL',
];

export default function Footer() {
  return (
    <footer
      className="mt-auto"
      style={{
        background: 'rgba(2,12,9,0.96)',
        borderTop: '1px solid rgba(67,229,165,0.12)',
      }}
    >
      <div className="max-w-7xl mx-auto px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Branding */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg,#43e5a5,#10b981)' }}
              >
                <Leaf size={18} color="#03140e" strokeWidth={2.5} />
              </div>
              <span className="text-lg font-bold">
                Agri<span style={{ color: '#43e5a5' }}>Vision</span>{' '}
                <span className="text-white/50 font-normal text-sm">AI</span>
              </span>
            </div>
            <p className="text-sm text-white/50 leading-relaxed">
              AI-Powered Smart Crop Disease Detection &amp; Yield Prediction using Drone Images
            </p>
            <div className="flex gap-3 mt-5">
              <a
                href="https://github.com/SHI-Labs/Agriculture-Vision"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-xs text-white/40 hover:text-white/70 transition-colors"
              >
                <Github size={14} /> Agriculture-Vision
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-bold text-white/80 mb-4 uppercase tracking-wider">Pages</h4>
            <ul className="space-y-2">
              {footerLinks.map(({ to, label }) => (
                <li key={to}>
                  <Link
                    to={to}
                    className="text-sm text-white/45 hover:text-[#43e5a5] transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Tech Stack */}
          <div>
            <h4 className="text-sm font-bold text-white/80 mb-4 uppercase tracking-wider">Technology</h4>
            <ul className="space-y-2">
              {techStack.map((tech) => (
                <li key={tech} className="flex items-center gap-2 text-sm text-white/45">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ background: '#43e5a5' }}
                  />
                  {tech}
                </li>
              ))}
            </ul>
          </div>

          {/* Academic Disclaimer */}
          <div>
            <h4 className="text-sm font-bold text-white/80 mb-4 uppercase tracking-wider flex items-center gap-2">
              <AlertTriangle size={14} style={{ color: '#f59e0b' }} /> Disclaimer
            </h4>
            <div
              className="rounded-xl p-4 text-xs leading-relaxed text-white/50"
              style={{
                background: 'rgba(245,158,11,0.06)',
                border: '1px solid rgba(245,158,11,0.15)',
              }}
            >
              <p className="mb-2">
                <strong className="text-amber-400">Academic B.Tech Project</strong> — Deep Learning Using Image Analytics.
              </p>
              <p className="mb-2">
                Results shown come from available backend records; unavailable models are reported explicitly. Agriculture-Vision is an aerial farmland anomaly segmentation dataset (not a crop disease dataset).
              </p>
              <p>
                Real agricultural decisions require validated model evaluation on domain-specific datasets.
              </p>
            </div>
            <div
              className="mt-4 flex items-center gap-2 px-3 py-2 rounded-lg text-xs"
              style={{
                background: 'rgba(67,229,165,0.06)',
                border: '1px solid rgba(67,229,165,0.15)',
              }}
            >
              <Database size={12} style={{ color: '#43e5a5' }} />
              <span className="text-white/40">Agriculture-Vision Dataset — SHI-Labs, 2019</span>
            </div>
          </div>
        </div>

        <div
          className="mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/30"
          style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
        >
          <span>© 2026 AgriVision AI · All rights reserved</span>
          <span className="text-white/20">
            B.Tech Deep Learning Project · Image Analytics · Drone Agriculture
          </span>
        </div>
      </div>
    </footer>
  );
}
