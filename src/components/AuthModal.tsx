import React, { useState } from 'react';
import { X, CheckCircle2, Eye, EyeOff, Lock, Mail, User, ShieldCheck } from 'lucide-react';
import { AuthResponse } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (authData: AuthResponse) => void;
  initialView?: 'login' | 'signup';
}

type AuthView = 'login' | 'signup' | 'forgot' | 'reset';

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  initialView = 'login',
}) => {
  const [view, setView] = useState<AuthView>(initialView);

  React.useEffect(() => {
    if (isOpen) {
      setView(initialView);
      setErrorMsg(null);
      setLoginPassword('');

      // Always clear signup form
      setFullName('');
      setUsername('');
      setSignupEmail('');
      setSignupPassword('');
      setConfirmPassword('');
      setAgreeTerms(false);

      // Check Remember Me preference
      const savedEmail = localStorage.getItem('taskflow_remembered_email');
      if (savedEmail) {
        setLoginEmail(savedEmail);
        setRememberMe(true);
      } else {
        setLoginEmail('');
        setRememberMe(false);
      }
    }
  }, [isOpen, initialView]);
  
  // Login Form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  
  // Sign Up Form
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);

  // Forgot / Reset
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  // Status/Error messages
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  // Password strength meter
  const getPasswordStrength = (pass: string) => {
    let score = 0;
    if (!pass) return { score: 0, label: 'None', color: 'bg-slate-700' };
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;

    if (score === 1) return { score: 1, label: 'Weak', color: 'bg-rose-500' };
    if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500' };
    if (score === 3) return { score: 3, label: 'Good', color: 'bg-blue-500' };
    return { score: 4, label: 'Strong', color: 'bg-emerald-500' };
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || data.error || 'Login failed');
      }

      if (rememberMe && loginEmail.trim()) {
        localStorage.setItem('taskflow_remembered_email', loginEmail.trim());
      } else {
        localStorage.removeItem('taskflow_remembered_email');
      }

      setLoginPassword('');
      onLoginSuccess(data);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (signupPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match');
      return;
    }
    if (!agreeTerms) {
      setErrorMsg('You must agree to the Terms of Service');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          username,
          email: signupEmail,
          password: signupPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || data.error || 'Registration failed');
      }

      // Clear signup fields after successful registration
      setFullName('');
      setUsername('');
      setSignupEmail('');
      setSignupPassword('');
      setConfirmPassword('');
      setAgreeTerms(false);

      onLoginSuccess(data);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setResetSent(true);
  };

  const strength = getPasswordStrength(signupPassword);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 dark:bg-slate-900 light:bg-white w-full max-w-md p-6 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-200 shadow-2xl space-y-5 my-8">
        
        {/* Modal Header & Brand */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 dark:border-slate-800 light:border-purple-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr dark:from-emerald-500 dark:to-teal-600 light:from-purple-600 light:to-indigo-600 flex items-center justify-center text-white font-bold shadow">
              <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
            </div>
            <span className="text-base font-bold bg-gradient-to-r dark:from-white dark:to-slate-300 light:from-purple-700 light:to-indigo-700 bg-clip-text text-transparent">
              Liv TaskFlow
            </span>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-200 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Auth Mode Tabs */}
        {(view === 'login' || view === 'signup') && (
          <div className="flex bg-slate-800/80 dark:bg-slate-800/80 light:bg-purple-50 p-1 rounded-xl border border-slate-700/60 dark:border-slate-700/60 light:border-purple-200">
            <button
              type="button"
              onClick={() => { setView('login'); setErrorMsg(null); }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                view === 'login'
                  ? 'dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign In (Login)
            </button>
            <button
              type="button"
              onClick={() => { setView('signup'); setErrorMsg(null); }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                view === 'signup'
                  ? 'dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign Up (Register)
            </button>
          </div>
        )}

        {/* View Switcher */}
        {view === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-100 dark:text-slate-100 light:text-slate-900">Sign in to TaskFlow</h2>
              <p className="text-xs text-slate-400 dark:text-slate-400 light:text-slate-500">Welcome back! Enter your enterprise credentials.</p>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Email or Username</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  required
                  placeholder="admin@example.test"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs pl-9 pr-3 py-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700">Password</label>
                <button
                  type="button"
                  onClick={() => setView('forgot')}
                  className="text-[11px] dark:text-emerald-400 light:text-purple-600 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type={showLoginPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs pl-9 pr-9 py-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-slate-300 dark:text-slate-300 light:text-slate-700">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 accent-purple-600 rounded"
                />
                Remember me for 30 days
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white font-bold text-xs rounded-xl shadow-md transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Authenticating...' : 'Sign In'}
            </button>

            <div className="text-center text-xs text-slate-400 pt-2 border-t border-slate-800 dark:border-slate-800 light:border-purple-100">
              Don't have an account?{' '}
              <button
                type="button"
                onClick={() => { setErrorMsg(null); setView('signup'); }}
                className="dark:text-emerald-400 light:text-purple-600 font-bold hover:underline"
              >
                Create Account
              </button>
            </div>
          </form>
        )}

        {view === 'signup' && (
          <form onSubmit={handleSignupSubmit} className="space-y-3">
            <div>
              <h2 className="text-lg font-bold text-slate-100 dark:text-slate-100 light:text-slate-900">Create TaskFlow Account</h2>
              <p className="text-xs text-slate-400 dark:text-slate-400 light:text-slate-500">Join your team on the enterprise task platform.</p>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Full Name</label>
              <input
                type="text"
                required
                placeholder="e.g., Demo User"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Username</label>
                <input
                  type="text"
                  required
                  placeholder="sarah_chen"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Email</label>
                <input
                  type="email"
                  required
                  placeholder="user@example.test"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Password</label>
              <div className="relative">
                <input
                  type={showSignupPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
                />
                <button
                  type="button"
                  onClick={() => setShowSignupPassword(!showSignupPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password Strength Indicator */}
              {signupPassword && (
                <div className="mt-1.5 space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">Password strength:</span>
                    <span className="font-bold text-slate-200">{strength.label}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1 h-1">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-full rounded-full transition-all ${
                          step <= strength.score ? strength.color : 'bg-slate-800'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Confirm Password</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300 dark:text-slate-300 light:text-slate-700">
              <input
                type="checkbox"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="w-4 h-4 accent-purple-600 rounded"
              />
              I agree to the Terms of Service & Privacy Policy
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white font-bold text-xs rounded-xl shadow-md transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>

            <div className="text-center text-xs text-slate-400 pt-2 border-t border-slate-800 dark:border-slate-800 light:border-purple-100">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => { setErrorMsg(null); setView('login'); }}
                className="dark:text-emerald-400 light:text-purple-600 font-bold hover:underline"
              >
                Sign In
              </button>
            </div>
          </form>
        )}

        {view === 'forgot' && (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-100 dark:text-slate-100 light:text-slate-900">Reset Your Password</h2>
              <p className="text-xs text-slate-400 dark:text-slate-400 light:text-slate-500">Enter your registered email address to receive password reset instructions.</p>
            </div>

            {resetSent ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs space-y-2">
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Reset Email Sent!
                </div>
                <p>We sent a reset link to {forgotEmail}. Please check your inbox.</p>
              </div>
            ) : (
              <div>
                <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="admin@example.test"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
                />
              </div>
            )}

            {!resetSent && (
              <button
                type="submit"
                className="w-full py-2.5 dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white font-bold text-xs rounded-xl shadow-md cursor-pointer"
              >
                Send Reset Link
              </button>
            )}

            <div className="text-center text-xs text-slate-400">
              <button
                type="button"
                onClick={() => setView('login')}
                className="dark:text-emerald-400 light:text-purple-600 font-bold hover:underline"
              >
                ← Back to Sign In
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
};

export default AuthModal;
