import React, { useState } from 'react';
import { 
  Utensils, HeartHandshake, ChevronDown, LogOut, ArrowRight,
  Lock, Clock, FastForward, RotateCcw
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SEED_PROFILES } from '../../lib/initialData';

export default function Navbar() {
  const {
    authUser,
    logout,
    switchProfile,
    navigateTo,
    virtualTimeOffset,
    fastForwardHours,
    resetFastForward,
    getEffectiveNow
  } = useApp();

  const [showSwitchDropdown, setShowSwitchDropdown] = useState(false);

  // Filter demo profiles for the current role
  const sameRoleProfiles = SEED_PROFILES.filter(p => authUser && p.role === authUser.role);

  const effectiveDate = new Date(getEffectiveNow());
  const formattedTime = effectiveDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const offsetHours = (virtualTimeOffset / (1000 * 60 * 60)).toFixed(1);

  return (
    <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-2xs">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
        
        {/* Left: Brand Identity & Active Role Tab */}
        <div className="flex items-center gap-3 shrink-0">
          <button 
            onClick={() => navigateTo('landing')}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-800 via-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-700/20 group-hover:scale-105 transition-transform">
              <Utensils className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base tracking-tight text-slate-900">
                  Rasoi<span className="text-emerald-600">Link</span>
                </span>
                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-900 border border-emerald-300">
                  MoFPI PS-06
                </span>
              </div>
            </div>
          </button>

          {/* Role Navigation Tab (Strictly one active tab when logged in) */}
          {authUser && (
            <nav aria-label="Primary navigation" className="flex items-center ml-2">
              {authUser.role === 'donor' && (
                <button
                  type="button"
                  onClick={() => navigateTo('donor')}
                  className="hidden items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-900 shadow-2xs sm:flex"
                >
                  <Utensils className="w-3.5 h-3.5 text-amber-600" />
                  <span>Donor Kitchen Portal</span>
                </button>
              )}
              {authUser.role === 'acceptor' && (
                <button
                  type="button"
                  onClick={() => navigateTo('acceptor')}
                  className="hidden items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-900 shadow-2xs sm:flex"
                >
                  <HeartHandshake className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Acceptor / NGO Feed</span>
                </button>
              )}
            </nav>
          )}
        </div>

        {/* Right Section: Profile */}
        <div className="flex items-center gap-2 shrink-0">

          {/* AUTH STATE BUTTON / PROFILE DROPDOWN */}
          {!authUser ? (
            <button
              onClick={() => navigateTo('landing')}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition-all shadow-sm"
            >
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>Login Portal</span>
            </button>
          ) : (
            <div className="relative">
              <button
                onClick={() => setShowSwitchDropdown(!showSwitchDropdown)}
                className={`flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-xl border transition-all ${
                  authUser.role === 'donor'
                    ? 'bg-amber-50/80 border-amber-300 hover:bg-amber-100/80'
                    : 'bg-emerald-50/80 border-emerald-300 hover:bg-emerald-100/80'
                }`}
              >
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-extrabold shadow-2xs ${
                  authUser.role === 'donor' ? 'bg-amber-600' : 'bg-emerald-600'
                }`}>
                  {authUser.full_name.charAt(0)}
                </div>
                <div className="text-left hidden sm:block">
                  <div className="text-xs font-bold text-slate-900 leading-tight truncate max-w-[110px]">
                    {authUser.organization_name}
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {authUser.role === 'donor' ? 'Donor Kitchen' : 'Acceptor NGO'}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {/* Profile & Role-Switching Dropdown */}
              {showSwitchDropdown && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-3xl shadow-xl border border-slate-200 py-2.5 z-50 animate-fadeIn">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                      Currently Authenticated As:
                    </p>
                    <p className="text-xs font-extrabold text-slate-900 truncate mt-0.5">
                      {authUser.organization_name}
                    </p>
                    <p className="text-[11px] text-slate-500 font-medium">
                      {authUser.full_name} ({authUser.phone})
                    </p>
                    <span className={`inline-block mt-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                      authUser.role === 'donor'
                        ? 'bg-amber-100 text-amber-900 border border-amber-200'
                        : 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                    }`}>
                      {authUser.role === 'donor' ? 'Donor Portal Active' : 'Acceptor Portal Active'}
                    </span>
                  </div>

                  <div className="px-3 py-2 border-b border-slate-100">
                    <div className="flex items-center justify-between mb-2">
                      <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        Demo clock
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {virtualTimeOffset > 0 ? `+${offsetHours}h` : formattedTime.slice(0, 5)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        onClick={() => fastForwardHours(1)}
                        className="flex items-center justify-center gap-1 rounded-lg bg-amber-50 px-2 py-1.5 text-[10px] font-bold text-amber-900 hover:bg-amber-100"
                      >
                        <FastForward className="w-3 h-3" />
                        +1 hour
                      </button>
                      <button
                        onClick={() => fastForwardHours(48)}
                        className="flex items-center justify-center gap-1 rounded-lg bg-emerald-50 px-2 py-1.5 text-[10px] font-bold text-emerald-900 hover:bg-emerald-100"
                      >
                        <FastForward className="w-3 h-3" />
                        +48 hours
                      </button>
                    </div>
                    {virtualTimeOffset > 0 && (
                      <button
                        onClick={resetFastForward}
                        className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-200"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Reset to live clock
                      </button>
                    )}
                  </div>

                  {sameRoleProfiles.length > 1 && (
                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                        Switch {authUser.role === 'donor' ? 'Donor' : 'NGO'} Account:
                      </p>
                      <div className="space-y-1">
                        {sameRoleProfiles
                          .filter(p => p.id !== authUser.id)
                          .map(profile => (
                            <button
                              key={profile.id}
                              onClick={() => {
                                switchProfile(profile);
                                setShowSwitchDropdown(false);
                              }}
                              className="w-full text-left px-2.5 py-1.5 rounded-xl text-xs hover:bg-slate-50 flex items-center justify-between group"
                            >
                              <span className="font-bold text-slate-800 group-hover:text-amber-800 truncate">
                                {profile.organization_name}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-600" />
                            </button>
                          ))}
                      </div>
                    </div>
                  )}

                  <div className="p-2 pt-1">
                    <button
                      onClick={() => {
                        setShowSwitchDropdown(false);
                        logout();
                      }}
                      className="w-full py-2.5 px-3 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-extrabold transition-colors flex items-center justify-center gap-2"
                    >
                      <LogOut className="w-4 h-4 text-rose-600" />
                      <span>Logout / Switch Portal</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

      </div>
    </header>
  );
}
