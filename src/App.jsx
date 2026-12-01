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
import DoodleCrewFooter from './components/ui/doodle-crew-footer';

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

      <DoodleCrewFooter
        wordmark="RASOILINK"
        brand="RasoiLink"
        blurb="Connecting kitchens with nearby communities to share safe surplus food."
        tagline="Good food should feed people, not go to waste."
        columns={[
          {
            title: 'Food safety',
            links: [{ label: 'FSSAI standards', href: 'https://fssai.gov.in/' }],
          },
          {
            title: 'Our mission',
            links: [{ label: 'Ministry of Food Processing Industries', href: 'https://mofpi.gov.in/' }],
          },
        ]}
        actions={[{
          label: authUser?.role === 'donor' ? 'Open donor dashboard' : 'Browse available food',
          icon: authUser?.role === 'donor' ? 'sandwich' : 'heart',
          variant: 'solid',
          href: authUser?.role === 'donor' ? '#/donor' : '#/acceptor',
        }]}
        crew={[
          { kind: 'yeti', letter: 0, seat: 'front', offset: -0.32, name: 'Rasoi', says: "Let's rescue good food!" },
          { kind: 'bird', letter: 2, seat: 'top', offset: 0.02, name: 'Pip', says: 'Fresh food, shared fast!' },
          { kind: 'mushroom', letter: 4, seat: 'front', offset: 0.12, scale: 0.95, name: 'Morel', says: 'Every meal matters!' },
          { kind: 'kid', letter: 6, seat: 'top', offset: -0.05, name: 'Juno', says: 'Share a meal, spread care.' },
          { kind: 'cat', letter: 8, seat: 'front', offset: 0.42, flip: true, name: 'Link', says: 'Thanks for sharing!' },
        ]}
        copyright="© 2026 RasoiLink · Built for MoFPI Problem Statement 06"
        legal={[]}
        socials={[]}
        palette={{ background: '#F8FAFC', ink: '#0F172A', accent: '#059669' }}
        className="rasoilink-glass-footer"
      />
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
