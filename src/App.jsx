import React, { useEffect, useState } from 'react';
import { useApp } from './context/AppContext';
import RasoiLinkHero from './components/RasoiLinkHero';
import Navbar from './components/common/Navbar';
import AuthToast from './components/common/AuthToast';
import TwoSplitAuth from './components/auth/TwoSplitAuth';
import DonorDashboard from './components/donor/DonorDashboard';
import AcceptorDashboard from './components/acceptor/AcceptorDashboard';
import DonationDetailModal from './components/acceptor/DonationDetailModal';
import { ShieldCheck, Sparkles } from 'lucide-react';

function AppContent() {
  const { authUser, currentView, selectedDonationId, navigateTo } = useApp();

  useEffect(() => {
    const addRipple = (event) => {
      const button = event.target.closest('button');
      if (!button || button.disabled) return;

      const rect = button.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.className = 'app-button-ripple';
      ripple.style.left = `${event.clientX - rect.left}px`;
      ripple.style.top = `${event.clientY - rect.top}px`;
      button.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
    };

    document.addEventListener('pointerdown', addRipple);
    return () => document.removeEventListener('pointerdown', addRipple);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 antialiased selection:bg-emerald-100 selection:text-emerald-950">
      
      {/* 1. Global Auth Guard Toast Notification */}
      <AuthToast />

      {/* 2. Sleek Single-Row Navbar (Height: 64px, with docked Demo Clock & live metrics) */}
      <Navbar />

      {/* 3. Main Routed View with Strict Route Guarding */}
      <main className="flex-1 pb-12">
        {!authUser ? (
          <TwoSplitAuth />
        ) : (
          <>
            {currentView === 'landing' && <TwoSplitAuth />}
            
            {/* Donor Portal strictly scoped to donor role */}
            {currentView === 'donor' && authUser.role === 'donor' && <DonorDashboard />}
            
            {/* Acceptor Portal strictly scoped to acceptor role */}
            {currentView === 'acceptor' && authUser.role === 'acceptor' && <AcceptorDashboard />}
            
            {/* Acceptor Donation Detail Modal */}
            {currentView === 'donation-detail' && authUser.role === 'acceptor' && selectedDonationId && (
              <DonationDetailModal 
                donationId={selectedDonationId} 
                onBack={() => navigateTo('acceptor')} 
              />
            )}
          </>
        )}
      </main>

      {/* 4. Production Footer */}
      <footer className="bg-slate-900 text-slate-400 text-xs py-5 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-slate-200">RasoiLink</span>
            <span>—</span>
            <span>Ministry of Food Processing Industries (MoFPI) Problem Statement 06</span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1 text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" /> FSSAI Food Safety Standards
            </span>
            <span className="flex items-center gap-1 text-amber-400">
              <Sparkles className="w-3.5 h-3.5" /> Zero Google Maps API Fees (OSRM + OSM)
            </span>
          </div>
        </div>
      </footer>

    </div>
  );
}

export default function App() {
  const [hasEnteredApp, setHasEnteredApp] = useState(false);

  if (!hasEnteredApp) {
    return <RasoiLinkHero onEnterApp={() => setHasEnteredApp(true)} />;
  }

  return <AppContent />;
}
