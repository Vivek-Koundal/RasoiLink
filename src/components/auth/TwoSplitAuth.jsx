import React, { useState } from 'react';
import {
  Utensils, HeartHandshake, ArrowRight, LogOut, ArrowUpRight, Loader2, ChevronRight
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SEED_PROFILES } from '../../lib/initialData';
import { signInWithGoogleRole, isFirebaseConfigured } from '../../lib/firebase';
import { isSupabaseConfigured } from '../../lib/supabase';

function UnderlineField({ label, type = 'text', value, onChange, required = false, placeholder }) {
  return (
    <label className="auth-underline-field">
      <span>{label}</span>
      <input
        type={type}
        required={required}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
      />
    </label>
  );
}

/**
 * @param {{ role?: 'donor' | 'acceptor' | null }} props
 */
export default function TwoSplitAuth({ role = null } = {}) {
  const { authUser, logout, login, navigateTo, switchProfile, showAuthAlert, impactStats } = useApp();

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
    <div className="role-login-content">
      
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

      <div className="role-login-heading">
        <p className="role-login-heading__eyebrow">
          {role === 'donor' ? 'Donor kitchen access' : 'Acceptor / NGO access'}
        </p>
        <h1>{role === 'donor' ? 'Welcome, donor.' : 'Welcome, community partner.'}</h1>
        <p>Choose how you’d like to continue.</p>
      </div>

      <div className="role-login-metrics" aria-label="RasoiLink community impact">
        <div className="role-login-metric">
          <span className="role-login-metric__value tabular-nums">{impactStats.wasteAvoidedKg.toFixed(1)}</span>
          <span className="role-login-metric__label">kg rescued</span>
        </div>
        <div className="role-login-metric">
          <span className="role-login-metric__value tabular-nums">{impactStats.mealsServed.toLocaleString()}</span>
          <span className="role-login-metric__label">meals served</span>
        </div>
        <div className="role-login-metric">
          <span className="role-login-metric__value tabular-nums">{impactStats.verifiedDeliveries.toLocaleString()}</span>
          <span className="role-login-metric__label">
            verified {impactStats.verifiedDeliveries === 1 ? 'loop' : 'loops'}
          </span>
        </div>
      </div>

      <div className={`role-login-options ${role ? 'role-login-options--single' : ''}`}>
        
        {/* LEFT CARD: DONOR PORTAL */}
        {(!role || role === 'donor') && (
        <div className="role-login-card">
          <div>
            <div className="role-login-card__intro">
              <span className="role-login-card__icon role-login-card__icon--donor">
                <Utensils aria-hidden="true" size={18} />
              </span>
              <div>
                <h2>Donor kitchen</h2>
                <p>Share surplus food from your kitchen.</p>
              </div>
            </div>

            {/* GOOGLE SIGN-IN FOR DONOR */}
            <div className="role-login-primary-action">
              <button
                type="button"
                onClick={() => handleGoogleLogin('donor')}
                disabled={isGoogleLoadingDonor}
                className="role-login-google"
              >
                {isGoogleLoadingDonor ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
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

            <div className="role-login-divider">
              <span>Or instant demo</span>
            </div>

            <div className="role-login-demo-list">
              <button
                type="button"
                onClick={() => switchProfile(donorDemo1)}
                className="role-login-demo"
              >
                <div>
                  <div className="role-login-demo__name">
                    Haveli Heritage Restaurant
                  </div>
                  <div className="role-login-demo__description">Restaurant kitchen · Phagwara</div>
                </div>
                <ChevronRight aria-hidden="true" size={17} />
              </button>

              <button
                type="button"
                onClick={() => switchProfile(donorDemo2)}
                className="role-login-demo"
              >
                <div>
                  <div className="role-login-demo__name">
                    LPU Central Hostel Mess BH-4
                  </div>
                  <div className="role-login-demo__description">Hostel kitchen · LPU campus</div>
                </div>
                <ChevronRight aria-hidden="true" size={17} />
              </button>
            </div>

            {/* Custom Donor Form Toggle */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowCustomDonor(!showCustomDonor)}
                className="role-login-custom-toggle"
              >
                {showCustomDonor ? 'Hide kitchen details' : 'Use different kitchen details'}
              </button>

              {showCustomDonor && (
                <form onSubmit={handleCustomDonorLogin} className="role-login-custom-form">
                  <UnderlineField
                    label="Kitchen name"
                    placeholder="Restaurant or kitchen"
                    value={donorForm.orgName}
                    onChange={e => setDonorForm({ ...donorForm, orgName: e.target.value })}
                  />
                  <UnderlineField
                    label="Contact email"
                    type="email"
                    required={isSupabaseConfigured}
                    placeholder="you@restaurant.com"
                    value={donorForm.email}
                    onChange={e => setDonorForm({ ...donorForm, email: e.target.value })}
                  />
                  <UnderlineField
                    label="Contact person"
                    placeholder="Your name"
                    value={donorForm.name}
                    onChange={e => setDonorForm({ ...donorForm, name: e.target.value })}
                  />
                  <label className="auth-underline-field">
                    <span>Kitchen type</span>
                    <select
                      value={donorForm.orgType}
                      onChange={e => setDonorForm({ ...donorForm, orgType: e.target.value })}
                    >
                      <option value="restaurant">Restaurant / Dhaba</option>
                      <option value="hostel">Hostel / Mess</option>
                      <option value="caterer">Caterer / Banquet</option>
                      <option value="household">Household</option>
                    </select>
                  </label>
                  <button type="submit" className="role-login-submit">
                    Continue as donor <ArrowRight aria-hidden="true" size={16} />
                  </button>
                </form>
              )}
            </div>
          </div>

        </div>
        )}

        {/* RIGHT CARD: ACCEPTOR / NGO PORTAL */}
        {(!role || role === 'acceptor') && (
        <div className="role-login-card">
          <div>
            <div className="role-login-card__intro">
              <span className="role-login-card__icon role-login-card__icon--acceptor">
                <HeartHandshake aria-hidden="true" size={18} />
              </span>
              <div>
                <h2>Community partner</h2>
                <p>Find nearby food for your community.</p>
              </div>
            </div>

            {/* GOOGLE SIGN-IN FOR ACCEPTOR */}
            <div className="role-login-primary-action">
              <button
                type="button"
                onClick={() => handleGoogleLogin('acceptor')}
                disabled={isGoogleLoadingAcceptor}
                className="role-login-google"
              >
                {isGoogleLoadingAcceptor ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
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

            <div className="role-login-divider">
              <span>Or instant demo</span>
            </div>

            <div className="role-login-demo-list">
              <button
                type="button"
                onClick={() => switchProfile(acceptorDemo1)}
                className="role-login-demo"
              >
                <div>
                  <div className="role-login-demo__name">
                    Goonj Seva Mission NGO
                  </div>
                  <div className="role-login-demo__description">Community organization · Phagwara</div>
                </div>
                <ChevronRight aria-hidden="true" size={17} />
              </button>

              <button
                type="button"
                onClick={() => switchProfile(acceptorDemo2)}
                className="role-login-demo"
              >
                <div>
                  <div className="role-login-demo__name">
                    Robin Hood Army Phagwara Chapter
                  </div>
                  <div className="role-login-demo__description">Volunteer network · Phagwara</div>
                </div>
                <ChevronRight aria-hidden="true" size={17} />
              </button>
            </div>

            {/* Custom Acceptor Form Toggle */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowCustomAcceptor(!showCustomAcceptor)}
                className="role-login-custom-toggle"
              >
                {showCustomAcceptor ? 'Hide organization details' : 'Use different organization details'}
              </button>

              {showCustomAcceptor && (
                <form onSubmit={handleCustomAcceptorLogin} className="role-login-custom-form">
                  <UnderlineField
                    label="Organization name"
                    placeholder="NGO or shelter"
                    value={acceptorForm.orgName}
                    onChange={e => setAcceptorForm({ ...acceptorForm, orgName: e.target.value })}
                  />
                  <UnderlineField
                    label="Contact email"
                    type="email"
                    required={isSupabaseConfigured}
                    placeholder="you@organization.org"
                    value={acceptorForm.email}
                    onChange={e => setAcceptorForm({ ...acceptorForm, email: e.target.value })}
                  />
                  <UnderlineField
                    label="Coordinator name"
                    placeholder="Your name"
                    value={acceptorForm.name}
                    onChange={e => setAcceptorForm({ ...acceptorForm, name: e.target.value })}
                  />
                  <label className="auth-underline-field">
                    <span>Organization type</span>
                    <select
                      value={acceptorForm.orgType}
                      onChange={e => setAcceptorForm({ ...acceptorForm, orgType: e.target.value })}
                    >
                      <option value="ngo">Registered NGO</option>
                      <option value="shelter">Shelter / Rain Basera</option>
                      <option value="volunteer">Volunteer Network</option>
                    </select>
                  </label>
                  <button type="submit" className="role-login-submit">
                    Continue as community partner <ArrowRight aria-hidden="true" size={16} />
                  </button>
                </form>
              )}
            </div>
          </div>

        </div>
        )}

      </div>

    </div>
  );
}
