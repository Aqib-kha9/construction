import React, { useState } from 'react';
import { Building2, Lock, Mail, ArrowRight, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const LoginScreen: React.FC = () => {
  const { state, login, quickSwitchUser } = useApp();
  const [email, setEmail] = useState('miriam@softution.in');
  const [password, setPassword] = useState('admin');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = login(email, password);
    if (!res.ok) setError(res.error || 'Login failed');
  };

  return (
    <div className="min-h-screen bg-[#1A120F] flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-5xl rounded-[32px] bg-[#F6F7F9] overflow-hidden shadow-elevated grid md:grid-cols-12">
        {/* Left Brand Panel */}
        <div className="md:col-span-5 bg-[#1A120F] text-white p-8 md:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-20 -top-20 w-64 h-64 rounded-full bg-[#6DB6F4]/15 blur-2xl pointer-events-none" />
          <div className="relative z-10">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#6DB6F4] text-[#1A120F] flex items-center justify-center font-black">
                <Building2 className="w-5 h-5" />
              </div>
              <span className="text-2xl font-bold tracking-tight">Softution</span>
              <span className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full bg-white/10 text-[#6DB6F4] font-semibold">
                Build OS
              </span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight mt-8 leading-tight">
              Construction & Real Estate Operations, Centralized.
            </h1>
            <p className="text-white/60 text-sm mt-3 leading-relaxed">
              Manage materials, vendors, contractor RA bills, staff payroll, society flats, and customer enquiries from one unified workspace.
            </p>
          </div>

          <div className="relative z-10 mt-10 pt-6 border-t border-white/10">
            <div className="flex items-center gap-2 text-xs text-[#6DB6F4] font-semibold mb-2">
              <ShieldCheck className="w-4 h-4" />
              Role-Based Access Control (4–5+ Users)
            </div>
            <p className="text-xs text-white/50">
              All changes persist locally in your browser. Switch roles anytime to test permissions live.
            </p>
          </div>
        </div>

        {/* Right Sign-In & Demo User Switcher */}
        <div className="md:col-span-7 p-8 md:p-10 bg-white flex flex-col justify-between">
          <div>
            <h2 className="text-2xl font-bold text-[#1A120F] tracking-tight">Sign in to workspace</h2>
            <p className="text-sm text-[#1A120F]/55 mt-1">
              Enter your credentials or pick a team role below for instant preview.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#1A120F]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError('');
                    }}
                    className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#F6F7F9] border border-black/5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6DB6F4]"
                    placeholder="name@softution.in"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#1A120F]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError('');
                    }}
                    className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#F6F7F9] border border-black/5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6DB6F4]"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              {error && (
                <div className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 px-3.5 py-2 rounded-xl">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-full bg-[#1A120F] hover:bg-[#2c1f1a] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                Sign In <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          <div className="mt-8 pt-6 border-t border-black/5">
            <div className="text-xs font-semibold text-[#1A120F]/50 uppercase tracking-wider mb-3">
              Quick 1-Click Role Access
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {state.users
                .filter((u) => u.active)
                .map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => quickSwitchUser(u.id)}
                    className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#F6F7F9] hover:bg-[#6DB6F4]/15 border border-black/5 hover:border-[#6DB6F4]/40 text-left transition-all group"
                  >
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                      style={{ backgroundColor: u.avatarBg }}
                    >
                      {u.initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#1A120F] truncate">{u.name}</div>
                      <div className="text-[11px] text-[#1A120F]/55 truncate">{u.roleTitle}</div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#1A120F]/30 group-hover:text-[#1A120F] shrink-0" />
                  </button>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
