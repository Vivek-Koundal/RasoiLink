import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { DEMO_DONATION_IDS, INITIAL_DONATIONS, REGISTERED_NGOS } from '../lib/initialData';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { signOutFirebase } from '../lib/firebase';
import { getUserLocation, reverseGeocodeLocation, DEFAULT_COORDINATES } from '../lib/geo';

const AppContext = createContext();
const DONATIONS_STORAGE_KEY = 'rasoilink_donations';

function withDemoDonations(donations) {
  const savedDonations = donations.filter(donation => !DEMO_DONATION_IDS.has(donation.id));
  const hasAvailableListing = savedDonations.some(donation =>
    donation.status === 'available' &&
    new Date(donation.pickup_window_deadline).getTime() > Date.now()
  );

  return hasAvailableListing ? savedDonations : [...savedDonations, ...INITIAL_DONATIONS];
}

function readLocalDonations() {
  const saved = localStorage.getItem(DONATIONS_STORAGE_KEY);
  if (!saved) return INITIAL_DONATIONS;

  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed)
      ? withDemoDonations(parsed)
      : INITIAL_DONATIONS;
  } catch (error) {
    console.error('Could not read saved RasoiLink donations:', error);
    return INITIAL_DONATIONS;
  }
}

async function createStableProfileId(email) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(email.trim().toLowerCase())
  );
  const bytes = Array.from(new Uint8Array(digest).slice(0, 16));
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.map(byte => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function mapSupabaseDonations(rows, proofs, profiles) {
  const proofByDonationId = new Map(
    proofs.map(proof => [proof.donation_id, {
      photo_url: proof.photo_url,
      beneficiary_count: proof.beneficiary_count,
      distribution_notes: proof.distribution_notes,
      verified_at: proof.created_at
    }])
  );
  const profileEmails = new Map(profiles.map(profile => [profile.id, profile.email]));

  return rows
    .filter(donation => !DEMO_DONATION_IDS.has(donation.id))
    .map(donation => {
      return {
        ...donation,
        donor_email: profileEmails.get(donation.donor_id) || '',
        requested_by_acceptor_email: profileEmails.get(donation.requested_by_acceptor_id) || '',
        proof_data: proofByDonationId.get(donation.id)
      };
    });
}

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
    return isSupabaseConfigured ? [] : readLocalDonations();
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
  const [isSyncingDonations, setIsSyncingDonations] = useState(false);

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
    if (!isSupabaseConfigured) {
      localStorage.setItem(DONATIONS_STORAGE_KEY, JSON.stringify(donations));
    }
  }, [donations]);

  const refreshDonations = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return true;

    setIsSyncingDonations(true);
    try {
      const [donationResult, proofResult, profileResult] = await Promise.all([
        supabase
          .from('donations')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase.from('impact_proofs').select('*'),
        supabase.from('profiles').select('id,email')
      ]);

      if (donationResult.error) throw donationResult.error;
      if (proofResult.error) throw proofResult.error;
      if (profileResult.error) throw profileResult.error;
      setDonations(mapSupabaseDonations(
        donationResult.data || [],
        proofResult.data || [],
        profileResult.data || []
      ));
      return true;
    } catch (error) {
      console.error('Could not refresh shared donation data:', error);
      showAuthAlert(`Shared donation data could not be refreshed: ${error.message || 'Please try again.'}`, 'warning');
      return false;
    } finally {
      setIsSyncingDonations(false);
    }
  }, [showAuthAlert]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;

    const channel = supabase
      .channel('rasoilink-donations')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'donations'
      }, refreshDonations)
      .subscribe(status => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          showAuthAlert('Live donation updates are unavailable. Check your Supabase Realtime setup.', 'warning');
        }
      });

    refreshDonations();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [refreshDonations, showAuthAlert]);

  useEffect(() => {
    if (isSupabaseConfigured) return undefined;

    const handleStorage = event => {
      if (event.key !== DONATIONS_STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue);
        if (Array.isArray(parsed)) {
          setDonations(withDemoDonations(parsed));
        }
      } catch (error) {
        console.error('Could not sync saved donations from another tab:', error);
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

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

  const syncBackendProfile = useCallback(async profile => {
    if (!isSupabaseConfigured || !supabase) return null;
    const email = profile.email?.trim().toLowerCase();
    if (!email) throw new Error('A valid email is required to sync this account.');

    const { data: existingProfile, error: lookupError } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', email)
      .maybeSingle();
    if (lookupError) throw lookupError;

    const id = existingProfile?.id || profile.backend_id || await createStableProfileId(email);
    const allowedOrganizationTypes = ['restaurant', 'hostel', 'caterer', 'household', 'ngo', 'shelter', 'volunteer'];
    const organizationType = allowedOrganizationTypes.includes(profile.organization_type)
      ? profile.organization_type
      : profile.role === 'donor' ? 'restaurant' : 'ngo';

    const { error: saveError } = await supabase.from('profiles').upsert({
      id,
      email,
      full_name: profile.full_name || profile.organization_name || 'RasoiLink Partner',
      phone: profile.phone || '',
      role: profile.role,
      organization_name: profile.organization_name || 'RasoiLink Partner',
      organization_type: organizationType,
      latitude: Number.isFinite(Number(profile.latitude)) ? Number(profile.latitude) : DEFAULT_COORDINATES.lat,
      longitude: Number.isFinite(Number(profile.longitude)) ? Number(profile.longitude) : DEFAULT_COORDINATES.lng,
      address: profile.address || DEFAULT_COORDINATES.address
    }, { onConflict: 'id' });
    if (saveError) throw saveError;

    return id;
  }, []);

  useEffect(() => {
    if (!authUser || !isSupabaseConfigured || authUser.backend_id) return undefined;
    let active = true;

    syncBackendProfile(authUser)
      .then(backendId => {
        if (active && backendId) {
          setAuthUser(current => current?.id === authUser.id
            ? { ...current, backend_id: backendId }
            : current);
        }
      })
      .catch(error => {
        console.error('Could not sync the signed-in profile:', error);
        if (active) showAuthAlert(`Account sync failed: ${error.message || 'Please try again.'}`, 'warning');
      });

    return () => {
      active = false;
    };
  }, [authUser, showAuthAlert, syncBackendProfile]);

  // Login handler
  const login = async profile => {
    let signedInProfile = profile;
    let syncFailed = false;
    if (isSupabaseConfigured) {
      try {
        signedInProfile = {
          ...profile,
          backend_id: await syncBackendProfile(profile)
        };
      } catch (error) {
        syncFailed = true;
        console.error('Could not sync the signed-in profile:', error);
      }
    }

    setAuthUser(signedInProfile);
    showAuthAlert(
      syncFailed
        ? 'Signed in, but account sync failed. Donation actions will retry and report any backend errors.'
        : `Signed in as ${profile.full_name} (${profile.organization_name})!`,
      syncFailed ? 'warning' : 'success'
    );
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
  const switchProfile = profile => {
    return login(profile);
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
      if (loc.accuracy !== undefined) {
        try {
          setUserLocation(await reverseGeocodeLocation(loc));
        } catch (error) {
          console.error('Could not look up a nearby place name:', error);
          setUserLocation(loc);
          showAuthAlert('Could not resolve a nearby place name. The map will still use your location.', 'warning');
        }
      } else {
        setUserLocation(loc);
      }
    } catch (e) {
      console.error('Error fetching location:', e);
      showAuthAlert('Your location could not be refreshed. Please try again.', 'warning');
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

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;

    const expireSharedDonations = async () => {
      try {
        const now = new Date(getEffectiveNow()).toISOString();
        const { error: handshakeError } = await supabase
          .from('donations')
          .update({
            status: 'available',
            requested_by_acceptor_id: null,
            requested_by_acceptor_name: null,
            requested_by_acceptor_phone: null,
            approval_deadline: null
          })
          .eq('status', 'pending_donor_approval')
          .lt('approval_deadline', now);
        if (handshakeError) throw handshakeError;

        const { error: shelfLifeError } = await supabase
          .from('donations')
          .update({ status: 'expired' })
          .eq('status', 'available')
          .lt('pickup_window_deadline', now);
        if (shelfLifeError) throw shelfLifeError;
      } catch (error) {
        console.error('Could not update expired shared donations:', error);
        showAuthAlert(`Expired donation data could not be updated: ${error.message || 'Please try again.'}`, 'warning');
      }
    };

    expireSharedDonations();
    const interval = setInterval(expireSharedDonations, 30000);
    return () => clearInterval(interval);
  }, [virtualTimeOffset, showAuthAlert]);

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

  const getBackendProfileId = async profile => {
    if (!isSupabaseConfigured || !supabase) return profile.id;
    const backendId = profile.backend_id || await syncBackendProfile(profile);
    if (profile.backend_id !== backendId) {
      setAuthUser(current => current?.id === profile.id
        ? { ...current, backend_id: backendId }
        : current);
    }
    return backendId;
  };

  const saveDonationUpdate = async (donationId, databaseChanges, localChanges, filters = {}) => {
    try {
      if (isSupabaseConfigured && supabase) {
        let query = supabase.from('donations').update(databaseChanges).eq('id', donationId);
        Object.entries(filters).forEach(([column, value]) => {
          if (column.endsWith('_gt')) {
            query = query.gt(column.slice(0, -3), value);
          } else {
            query = query.eq(column, value);
          }
        });
        const { data, error } = await query.select('id');
        if (error) throw error;
        if (!data?.length) {
          throw new Error('This listing changed or was claimed by another NGO. Refresh the feed and try again.');
        }
      }

      setDonations(previous => previous.map(donation =>
        donation.id === donationId ? { ...donation, ...localChanges } : donation
      ));
      return true;
    } catch (error) {
      console.error('Could not update donation:', error);
      showAuthAlert(error.message || 'The donation update failed. Please refresh and try again.', 'warning');
      await refreshDonations();
      return false;
    }
  };

  const reportOwnershipError = () => {
    showAuthAlert('This listing is not owned by the signed-in account.', 'warning');
    return false;
  };

  // STAGE 1: Post Surplus Food -> 'available'
  const postDonation = async donationData => {
    if (!authUser || authUser.role !== 'donor') {
      showAuthAlert('Only logged-in Donors can post surplus food.', 'warning');
      return null;
    }

    const quantityKg = Number(donationData.quantity_kg);
    const servings = Number.parseInt(donationData.quantity_servings, 10);
    const timeElapsedHours = Number(donationData.time_elapsed_hours);
    const prediction = donationData.shelf_life_prediction;
    const remainingShelfLifeHours = Number(prediction?.remaining_shelf_life_hours);
    const foodName = donationData.food_name?.trim();
    if (!foodName || !Number.isFinite(quantityKg) || quantityKg <= 0 ||
      !Number.isInteger(servings) || servings <= 0 ||
      ![0.5, 1, 2, 3, 4, 4.5].includes(timeElapsedHours) ||
      (timeElapsedHours === 4.5 && donationData.is_cold_stored !== true) ||
      prediction?.is_safe_to_list !== true ||
      !Number.isFinite(remainingShelfLifeHours) || remainingShelfLifeHours <= 0 ||
      typeof prediction.fssai_rule_applied !== 'string' || !prediction.fssai_rule_applied.trim() ||
      typeof prediction.storage_way !== 'string' || !prediction.storage_way.trim() ||
      typeof prediction.transportation_way !== 'string' || !prediction.transportation_way.trim()) {
      showAuthAlert('Complete a safe AI FSSAI prediction and enter valid food quantity and serving details before sharing.', 'warning');
      return null;
    }

    const now = getEffectiveNow();
    const deadlineMs = now + (remainingShelfLifeHours * 60 * 60 * 1000);

    const newDonation = {
      id: crypto.randomUUID(),
      donor_id: authUser.id,
      donor_email: authUser.email,
      donor_name: authUser.full_name,
      donor_phone: donationData.contact_phone?.trim() || authUser.phone || '',
      donor_org: authUser.organization_name,
      food_name: foodName,
      category: donationData.category,
      quantity_kg: quantityKg,
      quantity_servings: servings,
      prepared_time: new Date(now - (timeElapsedHours * 60 * 60 * 1000)).toISOString(),
      shelf_life_hours: timeElapsedHours + remainingShelfLifeHours,
      time_elapsed_hours: timeElapsedHours,
      remaining_shelf_life_hours: remainingShelfLifeHours,
      is_cold_stored: donationData.is_cold_stored === true,
      storage_way: prediction.storage_way.trim(),
      transportation_way: prediction.transportation_way.trim(),
      fssai_rule_applied: prediction.fssai_rule_applied.trim(),
      pickup_window_deadline: new Date(deadlineMs).toISOString(),
      notes: donationData.notes || '',
      latitude: Number.isFinite(Number(donationData.latitude)) ? Number(donationData.latitude) : userLocation.lat,
      longitude: Number.isFinite(Number(donationData.longitude)) ? Number(donationData.longitude) : userLocation.lng,
      address: donationData.address || userLocation.address,
      status: 'available',
      created_at: new Date(now).toISOString()
    };

    if (isSupabaseConfigured && supabase) {
      try {
        const backendId = await getBackendProfileId(authUser);
        const databaseDonation = { ...newDonation, donor_id: backendId };
        delete databaseDonation.donor_email;
        const { data: insertedDonation, error } = await supabase
          .from('donations')
          .insert([databaseDonation])
          .select('id')
          .single();
        if (error) throw error;
        if (!insertedDonation || insertedDonation.id !== newDonation.id) {
          throw new Error('Supabase did not confirm that the food listing is visible to other users.');
        }
      } catch (error) {
        console.error('Could not publish donation:', error);
        const predictorColumns = [
          'time_elapsed_hours',
          'remaining_shelf_life_hours',
          'is_cold_stored',
          'fssai_rule_applied',
          'storage_way',
          'transportation_way'
        ];
        const missingPredictorMigration = error?.code === 'PGRST204' &&
          predictorColumns.some(column => error.message?.includes(column));
        showAuthAlert(
          missingPredictorMigration
            ? 'The database is missing the shelf-life predictor columns. Apply supabase/migrations/20261201_ai_shelf_life_prediction.sql in the Supabase SQL Editor, then try again.'
            : `Food could not be shared with NGOs: ${error.message || 'Please try again.'}`,
          'warning'
        );
        return null;
      }
    }

    setDonations(previous => [newDonation, ...previous]);
    return newDonation;
  };

  // STAGE 2: Acceptor taps "Accepted / Request Pickup" -> 'pending_donor_approval'
  const requestPickup = async donationId => {
    if (!authUser || authUser.role !== 'acceptor') {
      showAuthAlert('Only verified Acceptors / NGOs can request pickup.', 'warning');
      return false;
    }

    const now = getEffectiveNow();
    const donation = donations.find(d => d.id === donationId);
    if (!donation || donation.status !== 'available') {
      showAuthAlert('This food listing is no longer available.', 'warning');
      await refreshDonations();
      return false;
    }

    const remainingShelfLifeMs = new Date(donation.pickup_window_deadline).getTime() - now;
    if (!Number.isFinite(remainingShelfLifeMs) || remainingShelfLifeMs <= 0) {
      showAuthAlert('This listing has passed its safe pickup window.', 'warning');
      await refreshDonations();
      return false;
    }
    const oneHourMs = 60 * 60 * 1000;
    const approvalWindowMs = Math.min(oneHourMs, remainingShelfLifeMs);
    const approvalDeadline = new Date(now + approvalWindowMs).toISOString();
    const request = {
      status: 'pending_donor_approval',
      requested_by_acceptor_id: authUser.id,
      requested_by_acceptor_email: authUser.email,
      requested_by_acceptor_name: `${authUser.organization_name} (${authUser.full_name})`,
      requested_by_acceptor_phone: authUser.phone,
      approval_deadline: approvalDeadline
    };

    let backendId = authUser.id;
    if (isSupabaseConfigured) {
      try {
        backendId = await getBackendProfileId(authUser);
      } catch (error) {
        console.error('Could not sync acceptor profile:', error);
        showAuthAlert(`Your NGO account could not be synced: ${error.message || 'Please try again.'}`, 'warning');
        return false;
      }
    }

    const databaseRequest = { ...request };
    delete databaseRequest.requested_by_acceptor_email;
    return saveDonationUpdate(
      donationId,
      { ...databaseRequest, requested_by_acceptor_id: backendId },
      request,
      { status: 'available', pickup_window_deadline_gt: new Date(now).toISOString() }
    );
  };

  // STAGE 3: Donor confirms request -> 'reserved' (Visibility Lock)
  const confirmPickupRequest = async donationId => {
    const donation = donations.find(item => item.id === donationId);
    if (!authUser || authUser.role !== 'donor' || !donation ||
      (donation.donor_id !== authUser.id && donation.donor_id !== authUser.backend_id &&
        donation.donor_email !== authUser.email)) {
      return reportOwnershipError();
    }
    if (donation.status !== 'pending_donor_approval') return false;

    const now = getEffectiveNow();
    let backendId = authUser.id;
    if (isSupabaseConfigured) {
      try {
        backendId = await getBackendProfileId(authUser);
      } catch (error) {
        showAuthAlert(`Your donor account could not be synced: ${error.message || 'Please try again.'}`, 'warning');
        return false;
      }
    }

    const reservedAt = new Date(now).toISOString();
    return saveDonationUpdate(
      donationId,
      { status: 'reserved', reserved_at: reservedAt },
      { status: 'reserved', reserved_at: reservedAt },
      { donor_id: backendId, status: 'pending_donor_approval' }
    );
  };

  // Donor declines request -> reverts to 'available'
  const declinePickupRequest = async donationId => {
    const donation = donations.find(item => item.id === donationId);
    if (!authUser || authUser.role !== 'donor' || !donation ||
      (donation.donor_id !== authUser.id && donation.donor_id !== authUser.backend_id &&
        donation.donor_email !== authUser.email)) {
      return reportOwnershipError();
    }
    if (donation.status !== 'pending_donor_approval') return false;

    let backendId = authUser.id;
    if (isSupabaseConfigured) {
      try {
        backendId = await getBackendProfileId(authUser);
      } catch (error) {
        showAuthAlert(`Your donor account could not be synced: ${error.message || 'Please try again.'}`, 'warning');
        return false;
      }
    }

    const changes = {
      status: 'available',
      requested_by_acceptor_id: null,
      requested_by_acceptor_email: null,
      requested_by_acceptor_name: null,
      requested_by_acceptor_phone: null,
      approval_deadline: null
    };
    const databaseChanges = { ...changes };
    delete databaseChanges.requested_by_acceptor_email;
    return saveDonationUpdate(
      donationId,
      databaseChanges,
      changes,
      { donor_id: backendId, status: 'pending_donor_approval' }
    );
  };

  // STAGE 4: Donor taps "Order Picked Up" at handover -> 'picked_up'
  const markPickedUp = async donationId => {
    const donation = donations.find(item => item.id === donationId);
    if (!authUser || authUser.role !== 'donor' || !donation ||
      (donation.donor_id !== authUser.id && donation.donor_id !== authUser.backend_id &&
        donation.donor_email !== authUser.email)) {
      return reportOwnershipError();
    }
    if (donation.status !== 'reserved') return false;

    const now = getEffectiveNow();
    const proofDeadlineMs = now + (48 * 60 * 60 * 1000);
    const proofDeadline = new Date(proofDeadlineMs).toISOString();
    let backendId = authUser.id;
    if (isSupabaseConfigured) {
      try {
        backendId = await getBackendProfileId(authUser);
      } catch (error) {
        showAuthAlert(`Your donor account could not be synced: ${error.message || 'Please try again.'}`, 'warning');
        return false;
      }
    }

    const changes = {
      status: 'picked_up',
      picked_up_at: new Date(now).toISOString(),
      proof_deadline: proofDeadline
    };
    return saveDonationUpdate(
      donationId,
      changes,
      changes,
      { donor_id: backendId, status: 'reserved' }
    );
  };

  // STAGE 5: Acceptor uploads distribution photo & beneficiary count -> 'verified'
  const verifyDonation = async (donationId, proofPayload) => {
    const donation = donations.find(item => item.id === donationId);
    if (!authUser || authUser.role !== 'acceptor' || !donation ||
      (donation.requested_by_acceptor_id !== authUser.id &&
        donation.requested_by_acceptor_id !== authUser.backend_id &&
        donation.requested_by_acceptor_email !== authUser.email)) {
      return reportOwnershipError();
    }
    if (donation.status !== 'picked_up') return false;

    const now = getEffectiveNow();
    const proofData = {
      photo_url: proofPayload.photoUrl || 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=800&q=80',
      beneficiary_count: parseInt(proofPayload.beneficiaryCount, 10) || 50,
      distribution_notes: proofPayload.notes || 'Successfully distributed with community volunteer team.',
      verified_at: new Date(now).toISOString()
    };

    let backendId = authUser.id;
    if (isSupabaseConfigured) {
      try {
        backendId = await getBackendProfileId(authUser);
      } catch (error) {
        showAuthAlert(`Your NGO account could not be synced: ${error.message || 'Please try again.'}`, 'warning');
        return false;
      }
    }

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('impact_proofs').upsert([{
        donation_id: donationId,
        acceptor_id: backendId,
        photo_url: proofData.photo_url,
        beneficiary_count: proofData.beneficiary_count,
        distribution_notes: proofData.distribution_notes
      }], { onConflict: 'donation_id' });
      if (error) {
        console.error('Could not save distribution proof:', error);
        showAuthAlert(`Distribution proof could not sync, so the donation remains picked up: ${error.message}`, 'warning');
        return false;
      }
    }

    const verifiedAt = new Date(now).toISOString();
    const saved = await saveDonationUpdate(
      donationId,
      { status: 'verified', verified_at: verifiedAt },
      { status: 'verified', verified_at: verifiedAt, proof_data: proofData },
      { requested_by_acceptor_id: backendId, status: 'picked_up' }
    );
    if (!saved) return false;

    if (isSupabaseConfigured) await refreshDonations();
    return true;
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
        isSharedDataEnabled: isSupabaseConfigured,
        isSyncingDonations,
        refreshDonations,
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
