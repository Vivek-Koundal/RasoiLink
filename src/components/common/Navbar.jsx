import React, { useState } from 'react';
import { 
  Utensils, HeartHandshake, MapPin, 
  Flame, Users, CheckCircle2, RefreshCw, ChevronDown, LogOut, ArrowRight, 
  Lock, Clock, FastForward, RotateCcw, X, Sparkles
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SEED_PROFILES } from '../../lib/initialData';

export default function Navbar() {
  const {
    authUser,
    logout,
    switchProfile,
    currentView,
    navigateTo,
    userLocation,
    isLocating,
    refreshUserLocation,
    impactStats,
    virtualTimeOffset,
    fastForwardHours,
    resetFastForward,
    getEffectiveNow
  } = useApp();

  const [showSwitchDropdown, setShowSwitchDropdown] = useState(false);
  const [showClockModal, setShowClockModal] = useState(false);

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
            <div className="hidden md:flex items-center ml-2">
              {authUser.role === 'donor' && (
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 text-xs font-extrabold shadow-2xs">
                  <Utensils className="w-3.5 h-3.5 text-amber-600" />
                  <span>Donor Kitchen Portal</span>
                </div>
              )}
              {authUser.role === 'acceptor' && (
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-extrabold shadow-2xs">
                  <HeartHandshake className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Acceptor / NGO Feed</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Center: Live Unified Impact Metrics (Compact SaaS Ticker) */}
        <div className="hidden lg:flex items-center gap-3.5 bg-slate-50 border border-slate-200/80 px-3.5 py-1.5 rounded-full shadow-2xs">
          <div className="flex items-center gap-1.5 border-r border-slate-200 pr-3">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Live Impact</span>
          </div>

          <div className="flex items-center gap-1.5" title="Total verified food waste diverted">
            <Flame className="w-3.5 h-3.5 text-amber-600" />
            <div className="text-xs">
              <span className="font-extrabold text-slate-900 font-mono">{impactStats.wasteAvoidedKg.toFixed(1)}</span>
              <span className="text-[10px] font-medium text-slate-500 ml-0.5">kg rescued</span>
            </div>
          </div>

          <span className="text-slate-300">•</span>

          <div className="flex items-center gap-1.5" title="Total community meals served">
            <Users className="w-3.5 h-3.5 text-emerald-600" />
            <div className="text-xs">
              <span className="font-extrabold text-slate-900 font-mono">{impactStats.mealsServed}</span>
              <span className="text-[10px] font-medium text-slate-500 ml-0.5">meals</span>
            </div>
          </div>

          <span className="text-slate-300">•</span>

          <div className="flex items-center gap-1.5" title="Closed-loop verified deliveries">
            <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
            <div className="text-xs">
              <span className="font-extrabold text-slate-900 font-mono">{impactStats.verifiedDeliveries}</span>
              <span className="text-[10px] font-medium text-slate-500 ml-0.5">closed loops</span>
            </div>
          </div>
        </div>

        {/* Right Section: Docked Demo Clock + GPS + User Profile */}
        <div className="flex items-center gap-2 shrink-0">
          
          {/* DOCKED DEMO CLOCK TRIGGER IN TOP NAVBAR */}
          <div className="relative">
            <button
              onClick={() => setShowClockModal(!showClockModal)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all border shadow-2xs ${
                virtualTimeOffset > 0
                  ? 'bg-amber-600 text-white border-amber-500'
                  : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
              }`}
              title="Hackathon Demo Time Machine: Fast-forward virtual time"
            >
              <Clock className={`w-3.5 h-3.5 ${virtualTimeOffset > 0 ? 'text-white' : 'text-amber-600'}`} />
              <span className="hidden sm:inline">Demo Clock</span>
              {virtualTimeOffset > 0 ? (
                <span className="text-[10px] font-mono font-extrabold bg-white text-amber-800 px-1.5 py-0.2 rounded">
                  +{offsetHours}h
                </span>
              ) : (
                <span className="text-[10px] font-mono text-slate-500 hidden md:inline">
                  {formattedTime.slice(0, 5)}
                </span>
              )}
            </button>

            {/* Demo Clock Dropdown Popover */}
            {showClockModal && (
              <div className="absolute right-0 mt-2 w-72 bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700/90 p-4 z-50 animate-fadeIn">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="p-1 rounded-lg bg-amber-500/20 text-amber-400">
                      <FastForward className="w-4 h-4" />
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-100">Hackathon Time Machine</h4>
                      <p className="text-[10px] font-mono text-slate-400">Simulated: {formattedTime}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowClockModal(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed mb-3">
                  Fast-forward time to test 1-hour handshake expiration and 48h proof upload timers:
                </p>

                <div className="grid grid-cols-2 gap-2 mb-2.5">
                  <button
                    onClick={() => fastForwardHours(1)}
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    <FastForward className="w-3.5 h-3.5" />
                    +1 Hr (1h Window)
                  </button>

                  <button
                    onClick={() => fastForwardHours(48)}
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    <FastForward className="w-3.5 h-3.5" />
                    +48 Hr (Proof Expire)
                  </button>
                </div>

                {virtualTimeOffset > 0 && (
                  <button
                    onClick={resetFastForward}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium transition-colors"
                  >
                    <RotateCcw className="w-3 h-3 text-slate-400" />
                    Reset to Live Clock
                  </button>
                )}
              </div>
            )}
          </div>

          {/* GPS Pill */}
          {authUser && (
            <button
              onClick={refreshUserLocation}
              title="Click to refresh browser GPS coordinates"
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <MapPin className={`w-3.5 h-3.5 text-blue-600 ${isLocating ? 'animate-spin' : ''}`} />
              <span className="font-mono text-[11px] font-semibold">
                {userLocation.lat.toFixed(3)}, {userLocation.lng.toFixed(3)}
              </span>
              <RefreshCw className={`w-3 h-3 text-slate-400 ${isLocating ? 'animate-spin' : ''}`} />
            </button>
          )}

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
