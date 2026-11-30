import React, { useState } from 'react';
import { 
  Utensils, HeartHandshake, ShieldCheck, MapPin, ArrowRight, 
  Sparkles, Flame, Users, CheckCircle2, Clock, Navigation, Check,
  LogOut, ArrowUpRight, Loader2, Zap, Shield, ChevronRight
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SEED_PROFILES } from '../../lib/initialData';
import { signInWithGoogleRole, isFirebaseConfigured } from '../../lib/firebase';
import { isSupabaseConfigured } from '../../lib/supabase';
import LiquidMetalButton from '../ui/liquid-metal-button';

/**
 * @param {{ role?: 'donor' | 'acceptor' | null }} props
 */
export default function TwoSplitAuth({ role = null } = {}) {
  const { authUser, logout, login, navigateTo, switchProfile, impactStats, showAuthAlert } = useApp();

  const [donorForm, setDonorForm] = useState({
    name: '',
    email: '',
    phone: '',
    orgName: '',
    orgType: 'restaurant'
  });

  const [acceptorForm, setAcceptorForm] = useState({
    name: '',
    email: '',
    phone: '',
    orgName: '',
    orgType: 'ngo'
  });

  const [showCustomDonor, setShowCustomDonor] = useState(false);
  const [showCustomAcceptor, setShowCustomAcceptor] = useState(false);
  const [isGoogleLoadingDonor, setIsGoogleLoadingDonor] = useState(false);
  const [isGoogleLoadingAcceptor, setIsGoogleLoadingAcceptor] = useState(false);

  const donorDemo1 = SEED_PROFILES.find(p => p.id === 'donor-1'); // Haveli Heritage
  const donorDemo2 = SEED_PROFILES.find(p => p.id === 'donor-2'); // LPU Mess BH-4
  const acceptorDemo1 = SEED_PROFILES.find(p => p.id === 'acceptor-1'); // Goonj Seva Mission NGO
  const acceptorDemo2 = SEED_PROFILES.find(p => p.id === 'acceptor-2'); // Robin Hood Army Phagwara

  // Google Login Handler
  const handleGoogleLogin = async (role) => {
    if (!isFirebaseConfigured) {
      showAuthAlert('Firebase credentials missing in .env. Please check VITE_FIREBASE_API_KEY.', 'warning');
      return;
    }

    if (role === 'donor') setIsGoogleLoadingDonor(true);
    else setIsGoogleLoadingAcceptor(true);

    try {
      const profile = await signInWithGoogleRole(role);
      await login(profile);
    } catch (err) {
      console.error('Google Sign-In Error:', err);
      if (err.code === 'auth/popup-closed-by-user') {
        showAuthAlert('Google Sign-In was cancelled.', 'info');
      } else if (err.code === 'auth/unauthorized-domain') {
        showAuthAlert(`Domain "${window.location.hostname}" is not authorized in Firebase. Add it in Firebase Console > Authentication > Settings > Authorized Domains.`, 'warning');
      } else if (err.code === 'auth/popup-blocked') {
        showAuthAlert('Popup was blocked by your browser. Please allow popups for this site.', 'warning');
      } else {
        showAuthAlert(`Google Sign-In Error: ${err.message || 'Authentication failed'}`, 'warning');
      }
    } finally {
      if (role === 'donor') setIsGoogleLoadingDonor(false);
      else setIsGoogleLoadingAcceptor(false);
    }
  };

  const handleCustomDonorLogin = (e) => {
    e.preventDefault();
    const customUser = {
      id: `custom-donor-${Date.now()}`,
      full_name: donorForm.name || 'Jaspreet Singh',
      email: donorForm.email || 'donor@rasoilink.in',
      phone: donorForm.phone || '+91 98140 22345',
      role: 'donor',
      organization_name: donorForm.orgName || 'Grand Banquet Kitchen',
      organization_type: donorForm.orgType,
      latitude: 31.2589,
      longitude: 75.7122,
      address: 'Phagwara, Punjab'
    };
    switchProfile(customUser);
  };

  const handleCustomAcceptorLogin = (e) => {
    e.preventDefault();
    const customUser = {
      id: `custom-acceptor-${Date.now()}`,
      full_name: acceptorForm.name || 'Sarabjeet Kaur',
      email: acceptorForm.email || 'ngo@rasoilink.in',
      phone: acceptorForm.phone || '+91 94172 88990',
      role: 'acceptor',
      organization_name: acceptorForm.orgName || 'Seva Mission Foundation',
      organization_type: acceptorForm.orgType,
      latitude: 31.2480,
      longitude: 75.7220,
      address: 'Model Town, Phagwara, Punjab'
    };
    switchProfile(customUser);
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-[#F8FAFC] py-6 px-4 sm:px-6 lg:px-8 flex flex-col justify-center">
      
      {/* ACTIVE LOGGED-IN SESSION BANNER */}
      {authUser && (
        <div className="max-w-5xl mx-auto w-full mb-5">
          <div className="bg-slate-900 text-white rounded-2xl p-3.5 sm:p-4 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-3 border border-slate-800">
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-white shrink-0 ${
                authUser.role === 'donor' ? 'bg-amber-600' : 'bg-emerald-600'
              }`}>
                {authUser.role === 'donor' ? <Utensils className="w-4 h-4" /> : <HeartHandshake className="w-4 h-4" />}
              </div>
              <div className="text-left">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Active Session:</span>
                  <span className={`text-[10px] font-bold px-2 py-0.2 rounded-full ${
                    authUser.role === 'donor' ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'
                  }`}>
                    {authUser.role === 'donor' ? 'Donor Kitchen' : 'Acceptor / NGO'}
                  </span>
                </div>
                <h4 className="text-xs sm:text-sm font-extrabold text-white">
                  {authUser.organization_name} <span className="font-normal text-slate-400">({authUser.full_name})</span>
                </h4>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => navigateTo(authUser.role)}
                className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
              >
                <span>Open Dashboard</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
              
              <button
                onClick={logout}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-950 text-rose-300 border border-slate-700 text-xs font-bold transition-colors flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOP HERO STRIP */}
      <div className="max-w-4xl mx-auto w-full text-center mb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-extrabold mb-2.5 shadow-2xs">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
          <span>MoFPI Problem Statement 06 • Real-Time Surplus Food Matching</span>
        </div>

        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
          Zero Food Waste. Zero Landfills. <br className="hidden sm:inline" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-500">
            Direct to Community Kitchens.
          </span>
        </h1>

        <p className="mt-2 text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
          Algorithmic 5-stage handshake connecting commercial kitchens with verified nearby NGOs before good food spoils.
        </p>

        {/* 3 Live Metric Badges */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200/90 shadow-2xs">
            <Flame className="w-4 h-4 text-amber-600" />
            <div className="text-left text-xs">
              <span className="font-extrabold text-slate-900 font-mono">{impactStats.wasteAvoidedKg.toFixed(1)}</span>
              <span className="text-slate-500 font-medium ml-1">kg rescued</span>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200/90 shadow-2xs">
            <Users className="w-4 h-4 text-emerald-600" />
            <div className="text-left text-xs">
              <span className="font-extrabold text-slate-900 font-mono">{impactStats.mealsServed}</span>
              <span className="text-slate-500 font-medium ml-1">meals served</span>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200/90 shadow-2xs">
            <CheckCircle2 className="w-4 h-4 text-teal-600" />
            <div className="text-left text-xs">
              <span className="font-extrabold text-slate-900 font-mono">{impactStats.verifiedDeliveries}</span>
              <span className="text-slate-500 font-medium ml-1">verified loops</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2-SPLIT PORTAL CARDS (Linear / Stripe Polish) */}
      <div className={`mx-auto w-full grid grid-cols-1 gap-5 items-stretch ${
        role ? 'max-w-xl' : 'max-w-5xl md:grid-cols-2'
      }`}>
        
        {/* LEFT CARD: DONOR PORTAL */}
        {(!role || role === 'donor') && (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-md p-5 sm:p-6 flex flex-col justify-between transition-all">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300">
                Food Providers
              </span>
              <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-amber-600" /> LPU / Phagwara Kitchens
              </span>
            </div>

            <div className="flex items-center gap-3 mb-2.5">
              <div className="w-11 h-11 rounded-2xl bg-amber-600 text-white flex items-center justify-center shadow-md shadow-amber-600/20 shrink-0">
                <Utensils className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Donor Kitchen Portal</h2>
                <p className="text-xs font-semibold text-amber-700">"Have Surplus Food? Post & Prevent Waste"</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              For restaurants, hostels, and caterers. Broadcast extra trays in 30s with FSSAI thermal storage advice and verified 48h distribution photos.
            </p>

            {/* GOOGLE SIGN-IN FOR DONOR */}
            <div className="mb-3">
              <button
                type="button"
                onClick={() => handleGoogleLogin('donor')}
                disabled={isGoogleLoadingDonor}
                className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 hover:border-slate-400 text-slate-800 text-xs font-bold shadow-2xs transition-all flex items-center justify-center gap-2.5 group"
              >
                {isGoogleLoadingDonor ? (
                  <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                ) : (
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                  </svg>
                )}
                <span>{isGoogleLoadingDonor ? 'Connecting to Google...' : 'Continue with Google (Donor)'}</span>
              </button>
            </div>

            <div className="relative flex py-1 items-center mb-3">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="flex-shrink mx-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">or instant demo</span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            {/* Instant Demo Donor Logins */}
            <div className="space-y-2 mb-3">
              <button
                type="button"
                onClick={() => switchProfile(donorDemo1)}
                className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-amber-50/60 border border-slate-200 hover:border-amber-300 transition-all flex items-center justify-between group"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 group-hover:text-amber-800 flex items-center gap-1.5">
                    Haveli Heritage Restaurant
                    <span className="text-[10px] font-mono text-slate-500 font-normal">({donorDemo1?.phone})</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Banquet surplus • GT Road, Phagwara
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => switchProfile(donorDemo2)}
                className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-amber-50/60 border border-slate-200 hover:border-amber-300 transition-all flex items-center justify-between group"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 group-hover:text-amber-800 flex items-center gap-1.5">
                    LPU Central Hostel Mess BH-4
                    <span className="text-[10px] font-mono text-slate-500 font-normal">({donorDemo2?.phone})</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Hostel dinner surplus • LPU Campus, Phagwara
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 transition-transform" />
              </button>
            </div>

            {/* Custom Donor Form Toggle */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowCustomDonor(!showCustomDonor)}
                className="text-xs font-bold text-slate-500 hover:text-amber-800 underline decoration-slate-300 transition-colors"
              >
                {showCustomDonor ? '− Hide Custom Kitchen Form' : '+ Or Custom Kitchen Sign-In'}
              </button>

              {showCustomDonor && (
                <form onSubmit={handleCustomDonorLogin} className="mt-2.5 space-y-2 animate-fadeIn">
                  <input
                    type="text"
                    placeholder="Restaurant or Kitchen Name"
                    value={donorForm.orgName}
                    onChange={e => setDonorForm({ ...donorForm, orgName: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <input
                    type="email"
                    required={isSupabaseConfigured}
                    placeholder="Contact Email (needed for shared listings)"
                    value={donorForm.email}
                    onChange={e => setDonorForm({ ...donorForm, email: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Contact Person"
                      value={donorForm.name}
                      onChange={e => setDonorForm({ ...donorForm, name: e.target.value })}
                      className="text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <select
                      value={donorForm.orgType}
                      onChange={e => setDonorForm({ ...donorForm, orgType: e.target.value })}
                      className="text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
                    >
                      <option value="restaurant">Restaurant / Dhaba</option>
                      <option value="hostel">Hostel / Mess</option>
                      <option value="caterer">Caterer / Palace</option>
                      <option value="household">Household</option>
                    </select>
                  </div>
                  <LiquidMetalButton
                    type="submit"
                    className="w-full"
                    ariaLabel="Enter Donor Dashboard"
                  >
                    <span className="flex items-center justify-center gap-1.5">
                      Enter Donor Dashboard <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </LiquidMetalButton>
                </form>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1 text-emerald-700 font-bold">
              <ShieldCheck className="w-3.5 h-3.5" /> 1-Hour Anti-Hoarding Lock
            </span>
            <span>MoFPI Zero Waste</span>
          </div>
        </div>
        )}

        {/* RIGHT CARD: ACCEPTOR / NGO PORTAL */}
        {(!role || role === 'acceptor') && (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-md p-5 sm:p-6 flex flex-col justify-between transition-all">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-emerald-100 text-emerald-900 border border-emerald-300">
                Redistributors & NGOs
              </span>
              <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Punjab Seva Network
              </span>
            </div>

            <div className="flex items-center gap-3 mb-2.5">
              <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20 shrink-0">
                <HeartHandshake className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Acceptor / NGO Portal</h2>
                <p className="text-xs font-semibold text-emerald-700">"Need Food? Locate & Redistribute Rapidly"</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              For verified NGOs, shelters, and youth volunteers. Find nearby surplus food sorted by live Haversine distance with free turn-by-turn OSRM routes.
            </p>

            {/* GOOGLE SIGN-IN FOR ACCEPTOR */}
            <div className="mb-3">
              <button
                type="button"
                onClick={() => handleGoogleLogin('acceptor')}
                disabled={isGoogleLoadingAcceptor}
                className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 hover:border-slate-400 text-slate-800 text-xs font-bold shadow-2xs transition-all flex items-center justify-center gap-2.5 group"
              >
                {isGoogleLoadingAcceptor ? (
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                ) : (
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                  </svg>
                )}
                <span>{isGoogleLoadingAcceptor ? 'Connecting to Google...' : 'Continue with Google (Acceptor / NGO)'}</span>
              </button>
            </div>

            <div className="relative flex py-1 items-center mb-3">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="flex-shrink mx-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">or instant demo</span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            {/* Instant Demo Acceptor Logins */}
            <div className="space-y-2 mb-3">
              <button
                type="button"
                onClick={() => switchProfile(acceptorDemo1)}
                className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50/60 border border-slate-200 hover:border-emerald-300 transition-all flex items-center justify-between group"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-800 flex items-center gap-1.5">
                    Goonj Seva Mission NGO
                    <span className="text-[10px] font-mono text-slate-500 font-normal">({acceptorDemo1?.phone})</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Verified NGO • Model Town, Phagwara (Cap: 250 meals/day)
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => switchProfile(acceptorDemo2)}
                className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50/60 border border-slate-200 hover:border-emerald-300 transition-all flex items-center justify-between group"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-800 flex items-center gap-1.5">
                    Robin Hood Army Phagwara Chapter
                    <span className="text-[10px] font-mono text-slate-500 font-normal">({acceptorDemo2?.phone})</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Youth volunteer network • Town Hall, Phagwara
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 transition-transform" />
              </button>
            </div>

            {/* Custom Acceptor Form Toggle */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowCustomAcceptor(!showCustomAcceptor)}
                className="text-xs font-bold text-slate-500 hover:text-emerald-800 underline decoration-slate-300 transition-colors"
              >
                {showCustomAcceptor ? '− Hide Custom NGO Form' : '+ Or Custom NGO / Shelter Sign-In'}
              </button>

              {showCustomAcceptor && (
                <form onSubmit={handleCustomAcceptorLogin} className="mt-2.5 space-y-2 animate-fadeIn">
                  <input
                    type="text"
                    placeholder="NGO or Organization Name"
                    value={acceptorForm.orgName}
                    onChange={e => setAcceptorForm({ ...acceptorForm, orgName: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <input
                    type="email"
                    required={isSupabaseConfigured}
                    placeholder="Organization Email (needed for shared pickups)"
                    value={acceptorForm.email}
                    onChange={e => setAcceptorForm({ ...acceptorForm, email: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Coordinator Name"
                      value={acceptorForm.name}
                      onChange={e => setAcceptorForm({ ...acceptorForm, name: e.target.value })}
                      className="text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <select
                      value={acceptorForm.orgType}
                      onChange={e => setAcceptorForm({ ...acceptorForm, orgType: e.target.value })}
                      className="text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                    >
                      <option value="ngo">Registered NGO</option>
                      <option value="shelter">Shelter / Rain Basera</option>
                      <option value="volunteer">Volunteer Network</option>
                    </select>
                  </div>
                  <LiquidMetalButton
                    type="submit"
                    className="w-full"
                    ariaLabel="Enter Acceptor Feed"
                  >
                    <span className="flex items-center justify-center gap-1.5">
                      Enter Acceptor Feed <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </LiquidMetalButton>
                </form>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1 text-emerald-700 font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" /> 48-Hour Distribution Proofs
            </span>
            <span>Zero Maps API Cost</span>
          </div>
        </div>
        )}

      </div>

    </div>
  );
}
