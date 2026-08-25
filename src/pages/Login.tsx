import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Hexagon, Mail, Lock, User, ArrowRight, DollarSign } from 'lucide-react';
import { fetchApi, setToken } from '../lib/api.js';
import { CURRENCY_OPTIONS, formatCurrency } from '../lib/currency.js';

export default function Login() {
  const [mode, setMode] = useState<'login' | 'register' | 'verify'>('login');
  const navigate = useNavigate();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [otp, setOtp] = useState('');
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [devModeCode, setDevModeCode] = useState(''); // For local dev fallback

  const [plans, setPlans] = useState<any[]>([]);

  useEffect(() => {
    if (mode === 'register') {
      fetchApi('/pricing').then(setPlans).catch(() => {});
    }
  }, [mode]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetchApi('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: email, password }),
      });
      setToken(res.access_token);
      navigate('/dashboard');
    } catch (err: any) {
      if (err.message === 'Email not verified') {
        // Send OTP
        await fetchApi('/auth/otp/send', {
          method: 'POST',
          body: JSON.stringify({ email, purpose: 'verify' }),
        }).then((res: any) => {
          if (res.devModeCode) setDevModeCode(res.devModeCode);
        }).catch(() => {});
        setMode('verify');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetchApi('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, full_name: fullName, currency }),
      });
      if (res.devModeCode) setDevModeCode(res.devModeCode);
      setMode('verify');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await fetchApi('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ email, code: otp, purpose: 'verify' }),
      });
      // Now auto-login
      const res = await fetchApi('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: email, password }),
      });
      setToken(res.access_token);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center pt-24 px-6">
      <div className="w-full max-w-md p-8 rounded-2xl border border-white/5 bg-neutral-900/50 backdrop-blur-xl shadow-2xl">
        <div className="flex justify-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-emerald-600 to-emerald-400 flex items-center justify-center text-white shadow-[0_0_30px_rgba(16,185,129,0.3)]">
            <Hexagon size={28} className="fill-emerald-950/20" />
          </div>
        </div>

        <h2 className="text-2xl font-bold text-center text-white mb-2">
          {mode === 'login' && 'Welcome back'}
          {mode === 'register' && 'Create your account'}
          {mode === 'verify' && 'Verify your email'}
        </h2>
        <p className="text-center text-neutral-400 text-sm mb-8">
          {mode === 'login' && 'Enter your credentials to access the vault.'}
          {mode === 'register' && 'Setup your Vaultex API infrastructure.'}
          {mode === 'verify' && 'We sent a 6-digit code to your email.'}
        </p>

        {error && (
          <div className="mb-6 p-3 rounded bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {error}
          </div>
        )}
        
        {devModeCode && mode === 'verify' && (
          <div className="mb-6 p-3 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm">
            [Dev Mode] Code: {devModeCode}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1">Email</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-500">
                  <Mail size={18} />
                </div>
                <input 
                  type="email" 
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-white placeholder-neutral-600 transition-all"
                  placeholder="name@company.com"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-500">
                  <Lock size={18} />
                </div>
                <input 
                  type="password" 
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-white placeholder-neutral-600 transition-all"
                  placeholder="********"
                  required
                />
              </div>
            </div>
            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
            <p className="text-center text-sm text-neutral-400 mt-4">
              Don't have an account? <button type="button" onClick={() => setMode('register')} className="text-emerald-400 hover:underline">Register</button>
            </p>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1">Full Name</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-500">
                  <User size={18} />
                </div>
                <input 
                  type="text" 
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-white placeholder-neutral-600 transition-all"
                  placeholder="Jane Doe"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1">Email</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-500">
                  <Mail size={18} />
                </div>
                <input 
                  type="email" 
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-white placeholder-neutral-600 transition-all"
                  placeholder="name@company.com"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-500">
                  <Lock size={18} />
                </div>
                <input 
                  type="password" 
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-white placeholder-neutral-600 transition-all"
                  placeholder="Min. 8 characters"
                  required
                  minLength={8}
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1">Preferred Currency</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-500">
                  <DollarSign size={18} />
                </div>
                <select 
                  value={currency}
                  onChange={e => setCurrency(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-white transition-all appearance-none"
                >
                  {CURRENCY_OPTIONS.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
            
            {plans.length > 0 && (
              <div className="p-4 rounded-lg bg-neutral-950 border border-neutral-800 text-sm">
                <h4 className="font-semibold text-white mb-2">Base Pricing Preview</h4>
                <div className="space-y-1">
                  {plans.slice(0, 3).map(p => (
                    <div key={p.type_id} className="flex justify-between text-neutral-400">
                      <span>{p.name}</span>
                      <span className="text-emerald-400">{formatCurrency(p.price, currency)} / {p.unit}</span>
                    </div>
                  ))}
                  <div className="text-neutral-500 text-xs mt-2 italic">+ 7 more plans</div>
                </div>
              </div>
            )}

            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? 'Creating...' : 'Create Account'}
            </button>
            <p className="text-center text-sm text-neutral-400 mt-4">
              Already have an account? <button type="button" onClick={() => setMode('login')} className="text-emerald-400 hover:underline">Sign In</button>
            </p>
          </form>
        )}

        {mode === 'verify' && (
          <form onSubmit={handleVerify} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1">6-Digit Code</label>
              <input 
                type="text" 
                value={otp}
                onChange={e => setOtp(e.target.value)}
                className="w-full px-4 py-3 bg-neutral-950 border border-neutral-800 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-white text-center tracking-[0.5em] font-mono text-xl transition-all"
                placeholder="000000"
                maxLength={6}
                required
              />
            </div>
            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-semibold transition-colors flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Verify <ArrowRight size={18} />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
