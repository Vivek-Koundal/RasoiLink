import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { INITIAL_DONATIONS, SEED_PROFILES, REGISTERED_NGOS } from '../lib/initialData';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { signOutFirebase } from '../lib/firebase';
import { getUserLocation, DEFAULT_COORDINATES } from '../lib/geo';

const AppContext = createContext();

export function AppProvider({ children }) {
  // Strict Auth State: null when logged out, or user profile object
  const [authUser, setAuthUser] = useState(() => {
    const saved = localStorage.getItem('rasoilink_auth_user');
    return saved ? JSON.parse(saved) : null; // Defaults to null (Unauthenticated)
  });

  // Simulated virtual time offset in milliseconds (for Demo Fast-Forward testing)
  const [virtualTimeOffset, setVirtualTimeOffset] = useState(() => {
    const saved = localStorage.getItem('rasoilink_time_offset');
    return saved ? parseInt(saved, 10) : 0;
  });

  // Master Donations list
  const [donations, setDonations] = useState(() => {
    const saved = localStorage.getItem('rasoilink_donations');
    return saved ? JSON.parse(saved) : INITIAL_DONATIONS;
  });

  // Live GPS or custom coordinates of current user
  const [userLocation, setUserLocation] = useState(DEFAULT_COORDINATES);
  const [isLocating, setIsLocating] = useState(false);

  // Active navigation view: 'landing' | 'donor' | 'acceptor' | 'donation-detail'
  const [currentView, setCurrentView] = useState(() => {
    const hash = window.location.hash.replace('#', '') || 'landing';
    return hash;
  });

  const [selectedDonationId, setSelectedDonationId] = useState(null);

  // Global Auth Notification Alert / Toast
  const [authAlert, setAuthAlert] = useState(null);

  const showAuthAlert = useCallback((message, type = 'warning') => {
    setAuthAlert({ message, type });
  }, []);

  const clearAuthAlert = useCallback(() => {
    setAuthAlert(null);
  }, []);

  // Auto-dismiss authAlert after 4 seconds
  useEffect(() => {
    if (authAlert) {
      const timer = setTimeout(() => {
        setAuthAlert(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [authAlert]);

  // Sync authUser to localStorage
  useEffect(() => {
    if (authUser) {
      localStorage.setItem('rasoilink_auth_user', JSON.stringify(authUser));
    } else {
      localStorage.removeItem('rasoilink_auth_user');
    }
  }, [authUser]);

  useEffect(() => {
    localStorage.setItem('rasoilink_donations', JSON.stringify(donations));
  }, [donations]);

  useEffect(() => {
    localStorage.setItem('rasoilink_time_offset', virtualTimeOffset.toString());
  }, [virtualTimeOffset]);

  // STRICT RBAC ROUTE GUARD IMPLEMENTATION
  const applyRouteGuard = useCallback((targetHash, currentUser) => {
    let cleanHash = targetHash.replace(/^#\/?/, '').trim();
    if (!cleanHash) cleanHash = 'landing';

    // 1. Unauthenticated: only landing ('/' or 'landing') is accessible
    if (!currentUser) {
      if (cleanHash === 'donor' || cleanHash === 'acceptor' || cleanHash.startsWith('acceptor/donation')) {
        showAuthAlert('Please log in as a Donor or Acceptor first to access portals.', 'warning');
        window.location.hash = '/';
        return { view: 'landing', param: null };
      }
      return { view: 'landing', param: null };
    }

    // 2. Authenticated as Donor: ONLY donor view is permitted
    if (currentUser.role === 'donor') {
      if (cleanHash === 'acceptor' || cleanHash.startsWith('acceptor/donation')) {
        showAuthAlert('Access Restricted: You are logged in as a Donor. Switch role to access the NGO Acceptor Portal.', 'warning');
        window.location.hash = '/donor';
        return { view: 'donor', param: null };
      }
      if (cleanHash === 'landing') {
        return { view: 'landing', param: null };
      }
      return { view: 'donor', param: null };
    }

    // 3. Authenticated as Acceptor / NGO: ONLY acceptor views are permitted
    if (currentUser.role === 'acceptor') {
      if (cleanHash === 'donor') {
        showAuthAlert('Access Restricted: You are logged in as an Acceptor. Switch role to access the Donor Portal.', 'warning');
        window.location.hash = '/acceptor';
        return { view: 'acceptor', param: null };
      }
      if (cleanHash.startsWith('acceptor/donation/')) {
        const id = cleanHash.replace('acceptor/donation/', '');
        return { view: 'donation-detail', param: id };
      }
      if (cleanHash === 'landing') {
        return { view: 'landing', param: null };
      }
      return { view: 'acceptor', param: null };
    }

    return { view: 'landing', param: null };
  }, [showAuthAlert]);

  // Sync route hash with current view and enforce guards
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      const guardResult = applyRouteGuard(hash, authUser);
      setCurrentView(guardResult.view);
      setSelectedDonationId(guardResult.param);
    };

    window.addEventListener('hashchange', handleHashChange);
    handleHashChange();
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [authUser, applyRouteGuard]);

  // Navigate with RBAC validation
  const navigateTo = (view, param = null) => {
    if (view === 'donation-detail' && param) {
      if (!authUser || authUser.role !== 'acceptor') {
        showAuthAlert('Please log in as an Acceptor / NGO to view donation routes.', 'warning');
        window.location.hash = '/';
        return;
      }
      window.location.hash = `/acceptor/donation/${param}`;
      setSelectedDonationId(param);
      setCurrentView('donation-detail');
    } else if (view === 'donor') {
      if (!authUser) {
        showAuthAlert('Please log in as a Donor first.', 'warning');
        window.location.hash = '/';
        return;
      }
      if (authUser.role !== 'donor') {
        showAuthAlert('Access Restricted: You are logged in as an Acceptor. Please switch portal to Donor.', 'warning');
        return;
      }
      window.location.hash = '/donor';
      setCurrentView('donor');
    } else if (view === 'acceptor') {
      if (!authUser) {
        showAuthAlert('Please log in as an Acceptor / NGO first.', 'warning');
        window.location.hash = '/';
        return;
      }
      if (authUser.role !== 'acceptor') {
        showAuthAlert('Access Restricted: You are logged in as a Donor. Please switch portal to Acceptor.', 'warning');
        return;
      }
      window.location.hash = '/acceptor';
      setCurrentView('acceptor');
    } else {
      window.location.hash = '/';
      setCurrentView('landing');
    }
  };

  // Login handler
  const login = (profile) => {
    setAuthUser(profile);
    showAuthAlert(`Signed in as ${profile.full_name} (${profile.organization_name})!`, 'success');
    if (profile.role === 'donor') {
      window.location.hash = '/donor';
      setCurrentView('donor');
    } else {
      window.location.hash = '/acceptor';
      setCurrentView('acceptor');
    }
  };

  // Logout handler: clears authUser, signs out of Firebase, and returns cleanly to landing page
  const logout = async () => {
    try {
      await signOutFirebase();
    } catch (err) {
      console.warn('Firebase logout notice:', err);
    }
    setAuthUser(null);
    setSelectedDonationId(null);
    window.location.hash = '/';
    setCurrentView('landing');
    showAuthAlert('Logged out successfully. You can now select a different portal.', 'info');
  };

  // Switch persona (for demo logins)
  const switchProfile = (profile) => {
    login(profile);
  };

  // Get current effective time (actual time + fast-forward offset)
  const getEffectiveNow = () => {
    return Date.now() + virtualTimeOffset;
  };

  // Demo fast forward action
  const fastForwardHours = (hours) => {
    const msToAdd = hours * 60 * 60 * 1000;
    setVirtualTimeOffset(prev => prev + msToAdd);
  };

  const resetFastForward = () => {
    setVirtualTimeOffset(0);
  };

  // Fetch real browser geolocation
  const refreshUserLocation = async () => {
    setIsLocating(true);
    try {
      const loc = await getUserLocation();
      setUserLocation(loc);
    } catch (e) {
      console.error('Error fetching location:', e);
    } finally {
      setIsLocating(false);
    }
  };

  useEffect(() => {
    refreshUserLocation();
  }, []);

  // Periodic automatic check of the 1-hour handshake timer & shelf-life expiration
  useEffect(() => {
    const interval = setInterval(() => {
      const now = getEffectiveNow();
      setDonations(prevList => {
        let hasChanges = false;
        const updated = prevList.map(item => {
          // If status is pending_donor_approval and approval_deadline passed without confirmation -> reset to available!
          if (item.status === 'pending_donor_approval' && item.approval_deadline) {
            const deadlineTime = new Date(item.approval_deadline).getTime();
            if (now > deadlineTime) {
              hasChanges = true;
              return {
                ...item,
                status: 'available',
                requested_by_acceptor_id: null,
                requested_by_acceptor_name: null,
                requested_by_acceptor_phone: null,
                approval_deadline: null
              };
            }
          }

          // If pickup window deadline passed and still available -> mark expired
          if (item.status === 'available') {
            const shelfDeadline = new Date(item.pickup_window_deadline).getTime();
            if (now > shelfDeadline) {
              hasChanges = true;
              return {
                ...item,
                status: 'expired'
              };
            }
          }

          return item;
        });

        return hasChanges ? updated : prevList;
      });
    }, 10000);

    return () => clearInterval(interval);
  }, [virtualTimeOffset]);

  // Compute global live impact statistics
  const impactStats = donations.reduce(
    (acc, d) => {
      if (d.status === 'verified') {
        acc.wasteAvoidedKg += Number(d.quantity_kg) || 0;
        acc.mealsServed += Number(d.proof_data?.beneficiary_count || d.quantity_servings || 0);
        acc.verifiedDeliveries += 1;
      }
      return acc;
    },
    { wasteAvoidedKg: 0, mealsServed: 0, verifiedDeliveries: 0 }
  );

  // -------------------------------------------------------------
  // 5-STAGE HANDSHAKE STATE MACHINE ACTIONS
  // -------------------------------------------------------------

  // STAGE 1: Post Surplus Food -> 'available'
  const postDonation = async (donationData) => {
    if (!authUser || authUser.role !== 'donor') {
      showAuthAlert('Only logged-in Donors can post surplus food.', 'warning');
      return null;
    }

    const now = getEffectiveNow();
    const shelfHours = parseFloat(donationData.shelf_life_hours) || 4;
    const deadlineMs = now + (shelfHours * 60 * 60 * 1000);

    const newDonation = {
      id: `don-${Date.now()}`,
      donor_id: authUser.id,
      donor_name: authUser.full_name,
      donor_phone: authUser.phone || '+91 98140 22345',
      donor_org: authUser.organization_name,
      food_name: donationData.food_name,
      category: donationData.category,
      quantity_kg: parseFloat(donationData.quantity_kg),
      quantity_servings: parseInt(donationData.quantity_servings, 10),
      prepared_time: new Date(now).toISOString(),
      shelf_life_hours: shelfHours,
      pickup_window_deadline: new Date(deadlineMs).toISOString(),
      notes: donationData.notes || '',
      latitude: donationData.latitude || userLocation.lat,
      longitude: donationData.longitude || userLocation.lng,
      address: donationData.address || userLocation.address,
      status: 'available',
      created_at: new Date(now).toISOString()
    };

    setDonations(prev => [newDonation, ...prev]);

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('donations').insert([newDonation]);
      } catch (err) {
        console.warn('Supabase insert warning:', err);
      }
    }

    return newDonation;
  };

  // STAGE 2: Acceptor taps "Accepted / Request Pickup" -> 'pending_donor_approval'
  const requestPickup = async (donationId) => {
    if (!authUser || authUser.role !== 'acceptor') {
      showAuthAlert('Only verified Acceptors / NGOs can request pickup.', 'warning');
      return;
    }

    const now = getEffectiveNow();
    const donation = donations.find(d => d.id === donationId);
    if (!donation) return;

    const remainingShelfLifeMs = new Date(donation.pickup_window_deadline).getTime() - now;
    const oneHourMs = 60 * 60 * 1000;
    const approvalWindowMs = Math.max(5 * 60 * 1000, Math.min(oneHourMs, remainingShelfLifeMs));
    const approvalDeadline = new Date(now + approvalWindowMs).toISOString();

    setDonations(prev =>
      prev.map(d =>
        d.id === donationId
          ? {
              ...d,
              status: 'pending_donor_approval',
              requested_by_acceptor_id: authUser.id,
              requested_by_acceptor_name: `${authUser.organization_name} (${authUser.full_name})`,
              requested_by_acceptor_phone: authUser.phone,
              approval_deadline: approvalDeadline
            }
          : d
      )
    );

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('donations').update({
          status: 'pending_donor_approval',
          requested_by_acceptor_id: authUser.id,
          requested_by_acceptor_name: `${authUser.organization_name} (${authUser.full_name})`,
          requested_by_acceptor_phone: authUser.phone,
          approval_deadline: approvalDeadline
        }).eq('id', donationId);
      } catch (err) {
        console.warn('Supabase update warning:', err);
      }
    }
  };

  // STAGE 3: Donor confirms request -> 'reserved' (Visibility Lock)
  const confirmPickupRequest = async (donationId) => {
    const now = getEffectiveNow();
    setDonations(prev =>
      prev.map(d =>
        d.id === donationId
          ? {
              ...d,
              status: 'reserved',
              reserved_at: new Date(now).toISOString()
            }
          : d
      )
    );

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('donations').update({
          status: 'reserved',
          reserved_at: new Date(now).toISOString()
        }).eq('id', donationId);
      } catch (err) {
        console.warn('Supabase update warning:', err);
      }
    }
  };

  // Donor declines request -> reverts to 'available'
  const declinePickupRequest = async (donationId) => {
    setDonations(prev =>
      prev.map(d =>
        d.id === donationId
          ? {
              ...d,
              status: 'available',
              requested_by_acceptor_id: null,
              requested_by_acceptor_name: null,
              requested_by_acceptor_phone: null,
              approval_deadline: null
            }
          : d
      )
    );

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('donations').update({
          status: 'available',
          requested_by_acceptor_id: null,
          requested_by_acceptor_name: null,
          requested_by_acceptor_phone: null,
          approval_deadline: null
        }).eq('id', donationId);
      } catch (err) {
        console.warn('Supabase update warning:', err);
      }
    }
  };

  // STAGE 4: Donor taps "Order Picked Up" at handover -> 'picked_up'
  const markPickedUp = async (donationId) => {
    const now = getEffectiveNow();
    const proofDeadlineMs = now + (48 * 60 * 60 * 1000);
    const proofDeadline = new Date(proofDeadlineMs).toISOString();

    setDonations(prev =>
      prev.map(d =>
        d.id === donationId
          ? {
              ...d,
              status: 'picked_up',
              picked_up_at: new Date(now).toISOString(),
              proof_deadline: proofDeadline
            }
          : d
      )
    );

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('donations').update({
          status: 'picked_up',
          picked_up_at: new Date(now).toISOString(),
          proof_deadline: proofDeadline
        }).eq('id', donationId);
      } catch (err) {
        console.warn('Supabase update warning:', err);
      }
    }
  };

  // STAGE 5: Acceptor uploads distribution photo & beneficiary count -> 'verified'
  const verifyDonation = async (donationId, proofPayload) => {
    const now = getEffectiveNow();
    const proofData = {
      photo_url: proofPayload.photoUrl || 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=800&q=80',
      beneficiary_count: parseInt(proofPayload.beneficiaryCount, 10) || 50,
      distribution_notes: proofPayload.notes || 'Successfully distributed with community volunteer team.',
      verified_at: new Date(now).toISOString()
    };

    setDonations(prev =>
      prev.map(d =>
        d.id === donationId
          ? {
              ...d,
              status: 'verified',
              verified_at: new Date(now).toISOString(),
              proof_data: proofData
            }
          : d
      )
    );

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('donations').update({
          status: 'verified',
          verified_at: new Date(now).toISOString()
        }).eq('id', donationId);

        await supabase.from('impact_proofs').insert([{
          donation_id: donationId,
          acceptor_id: authUser?.id || 'acceptor-1',
          photo_url: proofData.photo_url,
          beneficiary_count: proofData.beneficiary_count,
          distribution_notes: proofData.distribution_notes
        }]);
      } catch (err) {
        console.warn('Supabase verification warning:', err);
      }
    }
  };

  return (
    <AppContext.Provider
      value={{
        authUser,
        currentUser: authUser, // Alias for backward compatibility
        login,
        logout,
        switchProfile,
        authAlert,
        showAuthAlert,
        clearAuthAlert,
        donations,
        userLocation,
        setUserLocation,
        isLocating,
        refreshUserLocation,
        currentView,
        navigateTo,
        selectedDonationId,
        setSelectedDonationId,
        impactStats,
        virtualTimeOffset,
        fastForwardHours,
        resetFastForward,
        getEffectiveNow,
        registeredNgos: REGISTERED_NGOS,
        // Handshake state machine
        postDonation,
        requestPickup,
        confirmPickupRequest,
        declinePickupRequest,
        markPickedUp,
        verifyDonation
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
