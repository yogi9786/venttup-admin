import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, AlertCircle, ArrowRight, ShieldCheck, Sparkles, Building2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AntigravityCanvas } from '../../components/auth/AntigravityCanvas';

export const Login: React.FC = () => {
  const [email, setEmail] = useState('admin@venttup.com');
  const [password, setPassword] = useState('Admin@123456');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      await login(email, password, rememberMe);
      toast.success('Welcome back to Venttup ERP');
      navigate('/dashboard');
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Authentication failed. Please check your credentials.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const setDemoUser = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#FAFCFF] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden selection:bg-brand-500 selection:text-white">
      {/* Authentic Antigravity Particle Field Canvas (Dash Vector Field with Mouse Hover Effect) */}
      <AntigravityCanvas />

      {/* Top Brand Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center mb-6 pointer-events-none">
        <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-white shadow-xl shadow-slate-200/60 border border-slate-100 mb-3 group transition-all">
          <img
            src="/venttup-logo.webp"
            alt="Venttup Logo"
            className="h-11 w-auto object-contain"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center justify-center gap-2">
          Venttup <span className="bg-gradient-to-r from-brand-600 to-indigo-600 bg-clip-text text-transparent">ERP</span>
        </h1>
        <p className="mt-1.5 text-xs text-slate-500 font-semibold tracking-wide">
          Enterprise B2B Manufacturing & Sales Platform
        </p>
      </div>

      {/* Frosted Luxury Login Card */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-white/90 backdrop-blur-xl py-8 px-6 sm:px-9 rounded-3xl border border-slate-200/80 shadow-2xl shadow-slate-900/10 relative overflow-hidden">
          {/* Top Gradient Accent Line */}
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>

          <form className="space-y-4.5" onSubmit={handleSubmit}>
            {error && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center space-x-2.5 animate-fade-in">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{error}</span>
              </div>
            )}

            {/* Email Field */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Work Email Address
              </label>
              <div className="relative rounded-xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@venttup.com"
                  className="block w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Password
              </label>
              <div className="relative rounded-xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="block w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me & Recovery */}
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 text-brand-600 bg-white border-slate-300 rounded focus:ring-brand-500/30 cursor-pointer"
                />
                <label htmlFor="remember-me" className="ml-2 block text-xs font-medium text-slate-600 cursor-pointer">
                  Remember session
                </label>
              </div>
              <div className="text-xs">
                <a href="#" className="font-semibold text-brand-600 hover:text-brand-700 transition-colors">
                  Forgot password?
                </a>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center py-2.5 px-4 rounded-xl shadow-md text-sm font-semibold text-white bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 hover:from-brand-500 hover:to-purple-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500 transition-all disabled:opacity-60 disabled:cursor-not-allowed group cursor-pointer"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Sign In to Manufacturing OS</span>
                    <ArrowRight className="ml-2 w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Quick Demo Switcher */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider mb-2.5">
              <span className="flex items-center gap-1.5 text-slate-600">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-600" />
                <span>Quick Demo Access</span>
              </span>
              <span className="text-[10px] text-slate-400 lowercase font-normal">click to auto-fill</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDemoUser('admin@venttup.com', 'Admin@123456')}
                className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                  email === 'admin@venttup.com'
                    ? 'bg-brand-50 border-brand-300 text-brand-900 shadow-2xs'
                    : 'bg-slate-50/70 hover:bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                <div className="text-[11px] font-bold">Super Admin</div>
                <div className="text-[10px] text-slate-500">Full System Access</div>
              </button>

              <button
                type="button"
                onClick={() => setDemoUser('sales@venttup.com', 'Sales@123456')}
                className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                  email === 'sales@venttup.com'
                    ? 'bg-brand-50 border-brand-300 text-brand-900 shadow-2xs'
                    : 'bg-slate-50/70 hover:bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                <div className="text-[11px] font-bold">Sales Lead</div>
                <div className="text-[10px] text-slate-500">Quotes & Orders</div>
              </button>

              <button
                type="button"
                onClick={() => setDemoUser('accountant@venttup.com', 'Account@123456')}
                className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                  email === 'accountant@venttup.com'
                    ? 'bg-brand-50 border-brand-300 text-brand-900 shadow-2xs'
                    : 'bg-slate-50/70 hover:bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                <div className="text-[11px] font-bold">Chief Accountant</div>
                <div className="text-[10px] text-slate-500">GST & Invoices</div>
              </button>

              <button
                type="button"
                onClick={() => setDemoUser('inventory@venttup.com', 'Inventory@123456')}
                className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                  email === 'inventory@venttup.com'
                    ? 'bg-brand-50 border-brand-300 text-brand-900 shadow-2xs'
                    : 'bg-slate-50/70 hover:bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                <div className="text-[11px] font-bold">Inventory Head</div>
                <div className="text-[10px] text-slate-500">Stock & BOM</div>
              </button>
            </div>
          </div>
        </div>

        {/* Security Footer */}
        <div className="mt-5 flex items-center justify-center space-x-2 text-[11px] text-slate-400 font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Secured by 256-bit JWT • Indian GST Compliant Engine</span>
        </div>
      </div>
    </div>
  );
};
