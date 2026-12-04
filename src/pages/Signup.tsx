import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Leaf, Lock, User, Mail, Eye, EyeOff, ArrowRight, ShieldCheck, CheckCircle2, AlertCircle, Briefcase } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import homeBg from '../assets/backgrounds/homepage-bg.png';

const ROLE_OPTIONS = [
  'Farm Manager',
  'Agronomist / Crop Consultant',
  'Drone Pilot & GIS Operator',
  'Agricultural Researcher',
  'Agri-Tech Enterprise',
  'Student / Academic',
];

export default function Signup() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState(ROLE_OPTIONS[0]);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError('Username and password are required.');
      return;
    }

    if (username.trim().length < 3) {
      setError('Username must be at least 3 characters long.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify both fields.');
      return;
    }

    if (!agreeTerms) {
      setError('Please agree to the AgriVision AI terms & privacy policy.');
      return;
    }

    setLoading(true);

    try {
      await register({
        username: username.trim(),
        email: email.trim() || undefined,
        full_name: fullName.trim() || undefined,
        role,
        password,
      });
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      console.error('Registration error:', err);
      const detail = err?.response?.data?.detail || err?.response?.data?.message || 'Registration failed. Username or email may already be registered.';
      setError(detail);
    } finally {
      setLoading(false);
    }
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
      {/* Background ambient glow */}
      <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-[#43e5a5]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-[#10b981]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-4xl mx-auto z-10 py-8">
        <div className="glass-card p-6 sm:p-10 border border-[rgba(67,229,165,0.3)] shadow-2xl">
          
          {/* Header */}
          <div className="text-center max-w-md mx-auto mb-8">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[rgba(67,229,165,0.15)] border border-[rgba(67,229,165,0.4)] text-[#43e5a5] mb-3">
              <Leaf size={24} />
            </div>
            <h1 className="text-3xl font-black text-white tracking-tight">
              Create Farm Account
            </h1>
            <p className="text-xs sm:text-sm text-white/50 mt-1">
              Start managing aerial drone surveys, foliar pathology, and agronomic yields with AgriVision AI
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="max-w-xl mx-auto mb-6 p-3.5 rounded-xl bg-red-500/15 border border-red-500/35 text-red-200 text-xs sm:text-sm flex items-start gap-2.5">
              <AlertCircle size={18} className="text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-2">
                  Full Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                    <User size={18} />
                  </div>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Dr. Pallavi Sowreddi"
                    className="w-full pl-10 pr-4 py-3 bg-[rgba(6,28,22,0.7)] border border-[rgba(67,229,165,0.25)] rounded-xl text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#43e5a5] focus:ring-1 focus:ring-[#43e5a5] transition-all"
                  />
                </div>
              </div>

              {/* Username */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-2">
                  Username <span className="text-[#43e5a5]">*</span>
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
                    placeholder="e.g. pallavi_agri"
                    className="w-full pl-10 pr-4 py-3 bg-[rgba(6,28,22,0.7)] border border-[rgba(67,229,165,0.25)] rounded-xl text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#43e5a5] focus:ring-1 focus:ring-[#43e5a5] transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Email */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                    <Mail size={18} />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. farmer@agrivision.ai"
                    className="w-full pl-10 pr-4 py-3 bg-[rgba(6,28,22,0.7)] border border-[rgba(67,229,165,0.25)] rounded-xl text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#43e5a5] focus:ring-1 focus:ring-[#43e5a5] transition-all"
                  />
                </div>
              </div>

              {/* Role */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-2">
                  Agronomic Role
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                    <Briefcase size={18} />
                  </div>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-[rgba(6,28,22,0.7)] border border-[rgba(67,229,165,0.25)] rounded-xl text-white text-sm focus:outline-none focus:border-[#43e5a5] focus:ring-1 focus:ring-[#43e5a5] transition-all"
                  >
                    {ROLE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt} style={{ background: '#061c16' }}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Password */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-2">
                  Password <span className="text-[#43e5a5]">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                    <Lock size={18} />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 characters"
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

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-2">
                  Confirm Password <span className="text-[#43e5a5]">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                    <Lock size={18} />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat your password"
                    className="w-full pl-10 pr-4 py-3 bg-[rgba(6,28,22,0.7)] border border-[rgba(67,229,165,0.25)] rounded-xl text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#43e5a5] focus:ring-1 focus:ring-[#43e5a5] transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Terms checkbox */}
            <div className="flex items-center gap-2.5 pt-1 text-xs text-white/70">
              <input
                type="checkbox"
                id="terms"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="w-4 h-4 rounded bg-[rgba(6,28,22,0.8)] border-[rgba(67,229,165,0.3)] text-[#43e5a5] focus:ring-0 focus:ring-offset-0 cursor-pointer"
              />
              <label htmlFor="terms" className="cursor-pointer select-none">
                I agree to the <span className="text-[#43e5a5]">Terms of Service</span> and{' '}
                <span className="text-[#43e5a5]">Farm Data Privacy Policy</span>
              </label>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center py-3.5 text-base font-bold shadow-lg mt-3"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-[#03140e] border-t-transparent rounded-full animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Complete Registration</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* Footer link to Login */}
          <div className="mt-8 text-center text-xs text-white/60">
            Already have an account?{' '}
            <Link to="/login" className="text-[#43e5a5] font-bold hover:underline ml-1">
              Sign In here
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}
