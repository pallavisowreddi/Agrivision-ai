import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Leaf, Lock, User, Eye, EyeOff, ArrowRight, ShieldCheck, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import homeBg from '../assets/backgrounds/homepage-bg.png';
import roboImg from '../assets/ai-assistant/robo.png';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const from = (location.state as any)?.from?.pathname || '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Please enter both your username/email and password.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await login({ username: username.trim(), password });
      navigate(from, { replace: true });
    } catch (err: any) {
      console.error('Login error:', err);
      const detail = err?.response?.data?.detail || err?.response?.data?.message || 'Invalid username or password.';
      setError(detail);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = () => {
    setUsername('admin');
    setPassword('admin123');
    setError(null);
  };

  return (
    <div
      className="min-h-screen relative flex items-center justify-center p-4 sm:p-6 lg:p-8"
      style={{
        backgroundImage: `linear-gradient(145deg, rgba(3, 20, 14, 0.94) 0%, rgba(4, 30, 22, 0.88) 100%), url(${homeBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      {/* Background ambient glow circles */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#43e5a5]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#10b981]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center z-10">
        
        {/* Left Side: Brand & Feature Highlights */}
        <div className="lg:col-span-5 hidden lg:flex flex-col justify-between h-full py-4 text-white space-y-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[rgba(67,229,165,0.12)] border border-[rgba(67,229,165,0.3)] text-[#43e5a5] text-xs font-semibold uppercase tracking-wider mb-4">
              <Sparkles size={14} /> AI-Powered Precision Agriculture
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight leading-tight">
              Agri<span className="text-[#43e5a5]">Vision</span> AI
            </h1>
            <p className="text-white/60 mt-2 text-sm leading-relaxed">
              Unified drone aerial anomaly segmentation, crop leaf pathology diagnostics, and agronomic yield regression platform.
            </p>
          </div>

          {/* Living Assistant Preview Card */}
          <div className="glass-card p-5 relative overflow-hidden border border-[rgba(67,229,165,0.25)]">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#0a382a] border border-[#43e5a5]/30 flex items-center justify-center overflow-hidden shrink-0">
                <img src={roboImg} alt="AgriVision Robot" className="w-14 h-14 object-contain animate-float" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Living AI Agronomist</h4>
                <p className="text-xs text-white/50 mt-0.5">Continuous drone telemetry & foliar health intelligence</p>
                <div className="flex items-center gap-1.5 mt-2 text-[11px] text-[#43e5a5] font-semibold">
                  <span className="w-2 h-2 rounded-full bg-[#43e5a5] animate-ping" />
                  Database Synchronized
                </div>
              </div>
            </div>
          </div>

          {/* Feature list */}
          <div className="space-y-3 text-xs text-white/70">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 size={16} className="text-[#43e5a5]" />
              <span>Multi-spectral drone aerial health segmentation</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 size={16} className="text-[#43e5a5]" />
              <span>Leaf pathology classifier with verified treatments</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 size={16} className="text-[#43e5a5]" />
              <span>ML yield forecasting calibrated to weather & soil</span>
            </div>
          </div>

          <div className="text-xs text-white/40 flex items-center gap-2">
            <ShieldCheck size={16} className="text-[#43e5a5]" />
            <span>Encrypted credentials & persistent farm database storage</span>
          </div>
        </div>

        {/* Right Side: Login Card */}
        <div className="lg:col-span-7">
          <div className="glass-card p-6 sm:p-10 border border-[rgba(67,229,165,0.3)] shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-[rgba(67,229,165,0.15)] border border-[rgba(67,229,165,0.4)] flex items-center justify-center text-[#43e5a5]">
                    <Leaf size={20} />
                  </span>
                  Sign In
                </h2>
                <p className="text-xs sm:text-sm text-white/50 mt-1">
                  Access your monitored fields, drone scans, and diagnostics
                </p>
              </div>
            </div>

            {/* Quick Demo Credentials Pill */}
            <div className="mb-6 p-3.5 rounded-xl bg-[rgba(67,229,165,0.07)] border border-[rgba(67,229,165,0.25)] flex items-center justify-between gap-3 flex-wrap">
              <div className="text-xs">
                <span className="font-bold text-[#43e5a5] flex items-center gap-1.5">
                  <Sparkles size={13} /> Quick Demo Account:
                </span>
                <span className="text-white/60 ml-1">admin / admin123</span>
              </div>
              <button
                type="button"
                onClick={handleQuickDemoLogin}
                className="px-3 py-1 rounded-lg bg-[rgba(67,229,165,0.2)] hover:bg-[rgba(67,229,165,0.35)] text-[#43e5a5] text-xs font-bold transition-all"
              >
                Auto-Fill Demo
              </button>
            </div>

            {/* Error Banner */}
            {error && (
              <div className="mb-6 p-3.5 rounded-xl bg-red-500/15 border border-red-500/35 text-red-200 text-xs sm:text-sm flex items-start gap-2.5 animate-shake">
                <AlertCircle size={18} className="text-red-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-2">
                  Username or Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                    <User size={18} />
                  </div>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. admin or farmer@agrivision.ai"
                    className="w-full pl-10 pr-4 py-3 bg-[rgba(6,28,22,0.7)] border border-[rgba(67,229,165,0.25)] rounded-xl text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#43e5a5] focus:ring-1 focus:ring-[#43e5a5] transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/70">
                    Password
                  </label>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                    <Lock size={18} />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-12 py-3 bg-[rgba(6,28,22,0.7)] border border-[rgba(67,229,165,0.25)] rounded-xl text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#43e5a5] focus:ring-1 focus:ring-[#43e5a5] transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-white/40 hover:text-[#43e5a5] transition-colors"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-white/60">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded bg-[rgba(6,28,22,0.8)] border-[rgba(67,229,165,0.3)] text-[#43e5a5] focus:ring-0 focus:ring-offset-0 cursor-pointer"
                  />
                  <span>Remember my session</span>
                </label>
                <span className="text-[#43e5a5]/80 hover:text-[#43e5a5] cursor-pointer">
                  Forgot password?
                </span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full justify-center py-3.5 text-base font-bold shadow-lg mt-2"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-[#03140e] border-t-transparent rounded-full animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to Dashboard</span>
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[rgba(67,229,165,0.15)]" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-[#0b3327] px-3 text-white/40">New to AgriVision AI?</span>
              </div>
            </div>

            {/* Sign Up Link */}
            <div className="text-center">
              <Link
                to="/signup"
                className="btn-secondary w-full justify-center py-3 text-sm font-semibold"
              >
                Create New Farm Account
              </Link>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
