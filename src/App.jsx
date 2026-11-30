import React, { useEffect, useState } from 'react';
import { useApp } from './context/AppContext';
import RasoiLinkHero from './components/RasoiLinkHero';
import Navbar from './components/common/Navbar';
import AuthToast from './components/common/AuthToast';
import RoleLoginPage from './components/RoleLoginPage';
import RasoiLinkScrollIntro from './components/RasoiLinkScrollIntro';
import DonorDashboard from './components/donor/DonorDashboard';
import AcceptorDashboard from './components/acceptor/AcceptorDashboard';
import DonationDetailModal from './components/acceptor/DonationDetailModal';
import { MapPin, ShieldCheck } from 'lucide-react';

function AppContent() {
  const { authUser, currentView, selectedDonationId, navigateTo } = useApp();

  useEffect(() => {
    const addRipple = (event) => {
      const button = event.target.closest('button');
      if (!button || button.disabled || button.matches('[role="switch"]')) return;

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
        {authUser?.role === 'donor' && (currentView === 'donor' || currentView === 'landing') && (
          <DonorDashboard />
        )}

        {authUser?.role === 'acceptor' && (currentView === 'acceptor' || currentView === 'landing') && (
          <AcceptorDashboard />
        )}

        {currentView === 'donation-detail' && authUser?.role === 'acceptor' && selectedDonationId && (
          <DonationDetailModal
            donationId={selectedDonationId}
            onBack={() => navigateTo('acceptor')}
          />
        )}
      </main>

      {/* 4. Production Footer */}
      <footer className="bg-slate-900 text-slate-400 text-xs py-5 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-slate-200">RasoiLink</span>
            <span>—</span>
            <span>Built for MoFPI Problem Statement 06</span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1 text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" /> FSSAI Food Safety Standards
            </span>
            <span className="flex items-center gap-1 text-amber-400">
              <MapPin className="w-3.5 h-3.5" /> OpenStreetMap routes
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  const { authUser } = useApp();
  const [hasReachedPortalSelection, setHasReachedPortalSelection] = useState(false);
  const [selectedRole, setSelectedRole] = useState(() => {
    const route = window.location.hash.replace(/^#\/?/, '');
    if (route === 'login/donor') return 'donor';
    if (route === 'login/acceptor') return 'acceptor';
    return null;
  });

  useEffect(() => {
    const handleHashChange = () => {
      const route = window.location.hash.replace(/^#\/?/, '');
      setSelectedRole(
        route === 'login/donor' ? 'donor' :
          route === 'login/acceptor' ? 'acceptor' : null,
      );
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const selectRole = role => {
    setHasReachedPortalSelection(true);
    setSelectedRole(role);
    window.location.hash = `/login/${role}`;
  };

  const returnToRoleSelection = () => {
    setHasReachedPortalSelection(true);
    setSelectedRole(null);
    window.location.hash = '/';
  };

  if (authUser) return <AppContent />;

  if (selectedRole) {
    return <RoleLoginPage role={selectedRole} onBack={returnToRoleSelection} />;
  }

  return (
    <>
      {!hasReachedPortalSelection && <RasoiLinkScrollIntro />}
      <RasoiLinkHero onSelectRole={selectRole} />
    </>
  );
}
