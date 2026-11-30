import React, { useEffect, useMemo, useRef, useState } from 'react';
import { 
  HeartHandshake, MapPin, Search, ArrowUpDown, 
  Map as MapIcon, LayoutGrid, Sparkles, Clock, CheckCircle2, 
  PackageCheck, RefreshCw, Phone, Flame, Scale, AlertTriangle, ShieldCheck,
  Users, Bell, LocateFixed
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import SurplusFoodMap from './SurplusFoodMap';
import SurplusFoodCard from './SurplusFoodCard';
import DonationDetailModal from './DonationDetailModal';
import ProofUploadModal from './ProofUploadModal';
import TimerBadge from '../common/TimerBadge';
import { Dropdown } from '../ui/dropdown';
import { fetchOSRMDirections, getHaversineDistance, getPlaceName, calculateSmartMatchScore } from '../../lib/geo';
import { INITIAL_DONATIONS } from '../../lib/initialData';

function EmptyAvailableState({ hasFilters, hasNearbyListings, onClearFilters, notificationsEnabled, onToggleNotifications }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center shadow-2xs sm:p-8">
      <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
        <svg aria-hidden viewBox="0 0 64 64" className="size-12">
          <path d="M12 43h40l-5-21H17l-5 21Z" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M18 22c1-8 7-13 14-13s13 5 14 13M21 34h22M25 42V31m14 11V31" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="48" cy="16" r="7" fill="#fef3c7" stroke="#d97706" strokeWidth="2" />
          <path d="M48 13v4m0 3h.01" stroke="#92400e" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      <h3 className="text-sm font-extrabold text-slate-900">
        {hasNearbyListings ? 'No listings match these filters' : 'No surplus nearby right now.'}
      </h3>
      <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
        {hasNearbyListings
          ? 'Clear your filters to see all available food nearby.'
          : "We'll alert you when a kitchen posts food."}
      </p>

      <button
        type="button"
        onClick={onClearFilters}
        disabled={!hasFilters}
        className="mt-4 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Clear filters
      </button>

      <div className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5 text-left">
        <div className="flex items-center gap-2">
          <Bell className={`size-4 ${notificationsEnabled ? 'text-emerald-600' : 'text-slate-400'}`} />
          <div>
            <p className="text-xs font-bold text-slate-800">Notify me</p>
            <p className="text-[10px] text-slate-500">Browser alerts for new listings</p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={notificationsEnabled}
          aria-label="Notify me about new food listings"
          onClick={onToggleNotifications}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
            notificationsEnabled ? 'bg-emerald-600' : 'bg-slate-300'
          }`}
        >
          <span className={`absolute left-0.5 top-0.5 z-10 size-5 rounded-full bg-white shadow transition-transform duration-200 ${
            notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
          }`} />
        </button>
      </div>
      {notificationsEnabled && (
        <p className="mt-2 text-[10px] font-medium text-emerald-700">Alerts are enabled in this browser.</p>
      )}
    </div>
  );
}

export default function AcceptorDashboard() {
  const { 
    authUser, 
    donations, 
    userLocation, 
    isLocating, 
    refreshUserLocation, 
    refreshDonations,
    isSyncingDonations,
    isSharedDataEnabled,
    virtualTimeOffset,
    impactStats,
    showAuthAlert,
    selectedDonationId, 
    navigateTo 
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('distance'); // 'distance' | 'urgency' | 'quantity' | 'smart'
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'map' | 'cards'
  const [activeTab, setActiveTab] = useState('available'); // 'available' | 'active_pickups' | 'completed'
  const [notifyOnNewListings, setNotifyOnNewListings] = useState(
    () => localStorage.getItem('rasoilink_notify_new_listings') === 'true'
  );
  const [highlightedDonationId, setHighlightedDonationId] = useState(null);
  const [selectedMapDonationId, setSelectedMapDonationId] = useState(null);
  const [mapRoute, setMapRoute] = useState(null);
  const previousAvailableIds = useRef(new Set());
  const hasObservedAvailableFeed = useRef(false);

  const [proofDonationToUpload, setProofDonationToUpload] = useState(null);

  // STRICT DATA ISOLATION:
  // 1. Available surplus donations open to all NGOs
  const availableDonations = useMemo(() => {
    const now = Date.now() + virtualTimeOffset;
    const liveListings = donations.filter(d =>
      d.status === 'available' &&
      new Date(d.pickup_window_deadline).getTime() > now
    );
    return liveListings.length > 0
      ? liveListings
      : INITIAL_DONATIONS.filter(donation =>
        donation.status === 'available' &&
        new Date(donation.pickup_window_deadline).getTime() > now
      );
  }, [donations, virtualTimeOffset]);

  useEffect(() => {
    const currentIds = new Set(availableDonations.map(donation => donation.id));
    if (
      hasObservedAvailableFeed.current &&
      notifyOnNewListings &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    ) {
      const newListings = availableDonations.filter(donation => !previousAvailableIds.current.has(donation.id));
      if (newListings.length > 0) {
        try {
          new Notification('New surplus food nearby', {
            body: newListings.length === 1
              ? `${newListings[0].food_name} is available for pickup.`
              : `${newListings.length} new food listings are available for pickup.`
          });
        } catch (error) {
          console.error('Could not show a new-listing notification:', error);
          showAuthAlert('A new listing arrived, but the browser notification could not be shown.', 'warning');
        }
      }
    }

    previousAvailableIds.current = currentIds;
    hasObservedAvailableFeed.current = true;
  }, [availableDonations, notifyOnNewListings, showAuthAlert]);

  const handleNotificationToggle = async () => {
    if (notifyOnNewListings) {
      localStorage.setItem('rasoilink_notify_new_listings', 'false');
      setNotifyOnNewListings(false);
      return;
    }

    if (!('Notification' in window)) {
      showAuthAlert('This browser does not support desktop notifications.', 'warning');
      return;
    }

    try {
      const permission = Notification.permission === 'default'
        ? await Notification.requestPermission()
        : Notification.permission;
      if (permission !== 'granted') {
        showAuthAlert('Allow notifications in your browser to receive new-listing alerts.', 'warning');
        return;
      }

      localStorage.setItem('rasoilink_notify_new_listings', 'true');
      setNotifyOnNewListings(true);
    } catch (error) {
      console.error('Could not enable new-listing notifications:', error);
      showAuthAlert('Notifications could not be enabled. Check your browser permissions and try again.', 'warning');
    }
  };

  // 2. My Active Pickups (Stage 2, 3, 4) - Strictly scoped to this logged-in NGO
  const myActivePickups = useMemo(() => {
    return donations.filter(d => 
      authUser &&
      (d.status === 'pending_donor_approval' || d.status === 'reserved' || d.status === 'picked_up') &&
      (
        d.requested_by_acceptor_id === authUser.id ||
        d.requested_by_acceptor_id === authUser.backend_id ||
        d.requested_by_acceptor_email === authUser.email
      )
    );
  }, [donations, authUser]);

  // 3. My Completed Distributions (Stage 5) - Strictly scoped to this logged-in NGO
  const myCompletedDistributions = useMemo(() => {
    return donations.filter(d => 
      authUser &&
      d.status === 'verified' &&
      (
        d.requested_by_acceptor_id === authUser.id ||
        d.requested_by_acceptor_id === authUser.backend_id ||
        d.requested_by_acceptor_email === authUser.email
      )
    );
  }, [donations, authUser]);

  // Processed and sorted available listings
  const processedAvailable = useMemo(() => {
    let list = [...availableDonations];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(d => 
        d.food_name.toLowerCase().includes(q) ||
        d.donor_org.toLowerCase().includes(q) ||
        d.address.toLowerCase().includes(q)
      );
    }

    if (selectedCategory !== 'All') {
      list = list.filter(d => d.category === selectedCategory);
    }

    list.sort((a, b) => {
      const distA = getHaversineDistance(userLocation.lat, userLocation.lng, a.latitude, a.longitude);
      const distB = getHaversineDistance(userLocation.lat, userLocation.lng, b.latitude, b.longitude);

      if (sortBy === 'distance') {
        return distA - distB;
      }
      if (sortBy === 'urgency') {
        return new Date(a.pickup_window_deadline) - new Date(b.pickup_window_deadline);
      }
      if (sortBy === 'quantity') {
        return b.quantity_kg - a.quantity_kg;
      }
      if (sortBy === 'smart') {
        const scoreA = calculateSmartMatchScore(a, userLocation);
        const scoreB = calculateSmartMatchScore(b, userLocation);
        return scoreB - scoreA;
      }
      return 0;
    });

    return list;
  }, [availableDonations, searchQuery, selectedCategory, sortBy, userLocation]);

  const selectedMapDonation = processedAvailable.find(donation => donation.id === selectedMapDonationId);
  const hasFilters = Boolean(searchQuery.trim()) || selectedCategory !== 'All';
  const locationName = getPlaceName(userLocation);
  const locationCoordinates = `${userLocation.lat.toFixed(5)}, ${userLocation.lng.toFixed(5)}`;

  useEffect(() => {
    if (!selectedMapDonation) {
      setMapRoute(null);
      return undefined;
    }

    let isMounted = true;
    setMapRoute(null);
    fetchOSRMDirections(
      { lat: userLocation.lat, lng: userLocation.lng },
      { lat: selectedMapDonation.latitude, lng: selectedMapDonation.longitude }
    ).then(route => {
      if (isMounted) setMapRoute(route);
    }).catch(error => {
      console.error('Could not calculate the selected listing route:', error);
      if (isMounted) {
        showAuthAlert('The route could not be calculated. Please try selecting the listing again.', 'warning');
      }
    });

    return () => { isMounted = false; };
  }, [selectedMapDonation, userLocation.lat, userLocation.lng, showAuthAlert]);

  const handleMapDonationSelect = donationId => {
    setSelectedMapDonationId(donationId);
    setHighlightedDonationId(donationId);
    document.getElementById(`donation-card-${donationId}`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'center'
    });
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSortBy('distance');
    setSelectedMapDonationId(null);
    setHighlightedDonationId(null);
  };

  if (selectedDonationId) {
    return (
      <DonationDetailModal
        donationId={selectedDonationId}
        onBack={() => navigateTo('acceptor')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-5 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-4">
        
        {/* SLEEK SINGLE-LINE NGO SUB-HEADER BAR */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
              <HeartHandshake className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold text-slate-900 leading-none">
                  {authUser?.organization_name}
                </h1>
                <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-900 border border-emerald-300">
                  Verified NGO Partner
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5 mt-0.5">
                <span title={`Coordinates: ${locationCoordinates}`}>{locationName}</span>
                <span>•</span>
                <span className="font-mono text-slate-600">{authUser?.phone}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                refreshUserLocation();
                refreshDonations();
              }}
              disabled={isLocating || isSyncingDonations}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-blue-600 ${isLocating || isSyncingDonations ? 'animate-spin' : ''}`} />
              <span>{isSyncingDonations ? 'Refreshing...' : 'Refresh Feed & Location'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-2xl border border-amber-100 bg-white px-4 py-3 shadow-2xs">
            <span className="flex size-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Flame className="size-4" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Waste diverted</p>
              <p className="text-lg font-extrabold leading-tight text-slate-900">{impactStats.wasteAvoidedKg.toFixed(1)} <span className="text-xs font-semibold text-slate-500">kg</span></p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white px-4 py-3 shadow-2xs">
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Users className="size-4" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Meals served</p>
              <p className="text-lg font-extrabold leading-tight text-slate-900">{impactStats.mealsServed.toLocaleString()}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-teal-100 bg-white px-4 py-3 shadow-2xs">
            <span className="flex size-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <CheckCircle2 className="size-4" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Verified deliveries</p>
              <p className="text-lg font-extrabold leading-tight text-slate-900">{impactStats.verifiedDeliveries}</p>
            </div>
          </div>
        </div>

        {!isSharedDataEnabled && (
          <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
            Demo mode: listings are saved in this browser only. Configure Supabase to share updates across devices.
          </p>
        )}

        {/* Tabs Bar */}
        <div className="flex items-center justify-between border-b border-slate-200/90 pb-2">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setActiveTab('available')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'available'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              Available Surplus ({availableDonations.length})
            </button>

            <button
              onClick={() => setActiveTab('active_pickups')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'active_pickups'
                  ? 'bg-amber-600 text-white shadow-2xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              Active Pickups ({myActivePickups.length})
              {myActivePickups.length > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('completed')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'completed'
                  ? 'bg-teal-700 text-white shadow-2xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              My Completed ({myCompletedDistributions.length})
            </button>
          </div>

          {/* View Mode Toggle for Available tab */}
          {activeTab === 'available' && (
            <div className="hidden sm:flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setViewMode('split')}
                title="Split Map and Cards View"
                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                  viewMode === 'split' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Split
              </button>
              <button
                onClick={() => setViewMode('cards')}
                title="Cards Grid Only"
                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                  viewMode === 'cards' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Cards
              </button>
              <button
                onClick={() => setViewMode('map')}
                title="Full Screen Map"
                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                  viewMode === 'map' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Map
              </button>
            </div>
          )}
        </div>

        {/* ======================================================== */}
        {/* TAB 1: AVAILABLE SURPLUS FOOD */}
        {/* ======================================================== */}
        {activeTab === 'available' && (
          <div className="space-y-4">
            
            {/* Filter, Sort & Search Toolbar */}
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-2.5">
              
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                {/* Search */}
                <div className="md:col-span-6 relative">
                  <input
                    type="text"
                    placeholder="Search food item, kitchen, or location..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  />
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                </div>

                {/* Category Dropdown */}
                <div className="md:col-span-3">
                  <Dropdown
                    label="Filter by category"
                    value={selectedCategory}
                    onChange={setSelectedCategory}
                    className="w-full"
                    items={[
                      { value: 'All', label: 'All Categories' },
                      { value: 'Cooked Meal', label: 'Cooked Meals' },
                      { value: 'Raw Ingredients', label: 'Raw Ingredients / Veg' },
                      { value: 'Bakery', label: 'Bakery & Breads' },
                      { value: 'Packaged', label: 'Packaged Goods' }
                    ]}
                  />
                </div>

                {/* Live GPS Status Pill */}
                <div className="md:col-span-3 flex items-center justify-end">
                  <div
                    title={`Place names use OpenStreetMap reverse lookup. Coordinates are shared with its public service. Coordinates: ${locationCoordinates}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-[11px] font-semibold"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse"></span>
                    <LocateFixed className="size-3.5 text-blue-600" />
                    <span>{isLocating ? 'Locating...' : locationName}</span>
                  </div>
                </div>
              </div>

              {/* Bottom Row: Clear Segmented Sort Buttons */}
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Sort Surplus By:
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => setSortBy('distance')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all ${
                      sortBy === 'distance'
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <MapPin className="w-3 h-3 text-blue-400" />
                    Nearest Distance
                  </button>

                  <button
                    onClick={() => setSortBy('urgency')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all ${
                      sortBy === 'urgency'
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Clock className="w-3 h-3 text-rose-400" />
                    Most Urgent
                  </button>

                  <button
                    onClick={() => setSortBy('quantity')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all ${
                      sortBy === 'quantity'
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Scale className="w-3 h-3 text-amber-400" />
                    Largest Quantity
                  </button>

                  <button
                    onClick={() => setSortBy('smart')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all ${
                      sortBy === 'smart'
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 text-yellow-400" />
                    Smart Match
                  </button>
                </div>
              </div>

            </div>

            {/* Content Layout (Split, Map, or Cards) */}
            {viewMode === 'split' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                
                {/* Left Cards List (5 Cols) */}
                <div className="lg:col-span-5 space-y-3 max-h-[700px] overflow-y-auto pr-1">
                  {processedAvailable.length === 0 ? (
                    <EmptyAvailableState
                      hasFilters={hasFilters}
                      hasNearbyListings={availableDonations.length > 0}
                      onClearFilters={clearFilters}
                      notificationsEnabled={notifyOnNewListings}
                      onToggleNotifications={handleNotificationToggle}
                    />
                  ) : (
                    processedAvailable.map(donation => (
                      <SurplusFoodCard
                        key={donation.id}
                        donation={donation}
                        onSelectDonation={(id) => navigateTo('donation-detail', id)}
                        onSelectOnMap={handleMapDonationSelect}
                        onMouseEnter={() => setHighlightedDonationId(donation.id)}
                        onMouseLeave={() => setHighlightedDonationId(current => current === donation.id ? null : current)}
                        isHighlighted={highlightedDonationId === donation.id || selectedMapDonationId === donation.id}
                      />
                    ))
                  )}
                </div>

                {/* Right Interactive Leaflet Map (7 Cols) */}
                <div className="lg:col-span-7 h-[700px] sticky top-20">
                  <SurplusFoodMap
                    donations={processedAvailable}
                    onSelectDonation={(id) => navigateTo('donation-detail', id)}
                    onSelectOnMap={handleMapDonationSelect}
                    activeRoute={mapRoute}
                    selectedDonationId={selectedMapDonationId}
                    highlightedDonationId={highlightedDonationId}
                  />
                </div>

              </div>
            )}

            {viewMode === 'cards' && (
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                {processedAvailable.length === 0 ? (
                  <div className="md:col-span-2 lg:col-span-3">
                    <EmptyAvailableState
                      hasFilters={hasFilters}
                      hasNearbyListings={availableDonations.length > 0}
                      onClearFilters={clearFilters}
                      notificationsEnabled={notifyOnNewListings}
                      onToggleNotifications={handleNotificationToggle}
                    />
                  </div>
                ) : processedAvailable.map(donation => (
                  <SurplusFoodCard
                    key={donation.id}
                    donation={donation}
                    onSelectDonation={(id) => navigateTo('donation-detail', id)}
                    onSelectOnMap={handleMapDonationSelect}
                    showMapAction={false}
                    onMouseEnter={() => setHighlightedDonationId(donation.id)}
                    onMouseLeave={() => setHighlightedDonationId(current => current === donation.id ? null : current)}
                    isHighlighted={highlightedDonationId === donation.id || selectedMapDonationId === donation.id}
                  />
                ))}
              </div>
            )}

            {viewMode === 'map' && (
              <div className="h-[720px]">
                <SurplusFoodMap
                  donations={processedAvailable}
                  onSelectDonation={(id) => navigateTo('donation-detail', id)}
                  onSelectOnMap={handleMapDonationSelect}
                  activeRoute={mapRoute}
                  selectedDonationId={selectedMapDonationId}
                  highlightedDonationId={highlightedDonationId}
                />
              </div>
            )}

          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: MY ACTIVE PICKUPS */}
        {/* ======================================================== */}
        {activeTab === 'active_pickups' && (
          <div className="space-y-3">
            <div className="bg-amber-500/10 border border-amber-300 rounded-2xl p-3 flex items-center justify-between">
              <div>
                <h3 className="text-xs sm:text-sm font-extrabold text-amber-950">Active Pickup State Machine & Handover</h3>
                <p className="text-[11px] text-amber-900">
                  Follow the 5-stage lifecycle. Once handed over, your NGO has <strong>48 hours</strong> to submit proof of community distribution.
                </p>
              </div>
            </div>

            {myActivePickups.length === 0 ? (
              <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-8 text-center space-y-2">
                <PackageCheck className="w-8 h-8 text-slate-300 mx-auto" />
                <h4 className="text-xs font-bold text-slate-700">No active pickups for your NGO</h4>
                <p className="text-[11px] text-slate-500">
                  Browse the Available Feed to request food from nearby donors!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {myActivePickups.map(donation => (
                  <div key={donation.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full uppercase bg-slate-100 text-slate-700">
                        Stage: {donation.status.replace(/_/g, ' ')}
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-400">
                        #{donation.id.slice(-6)}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900">{donation.food_name}</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">Donor: {donation.donor_org}</p>
                      <p className="text-[11px] font-mono text-slate-600 mt-0.5 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-emerald-600" />
                        {donation.donor_phone}
                      </p>
                    </div>

                    {donation.status === 'pending_donor_approval' && (
                      <div className="bg-amber-50 p-2.5 rounded-xl border border-amber-200 space-y-1.5">
                        <div className="text-[11px] font-bold text-amber-900">
                          Awaiting Donor Confirmation (1-Hour Mutual Window)
                        </div>
                        {donation.approval_deadline && (
                          <TimerBadge targetDate={donation.approval_deadline} label="Time Left" variant="compact" />
                        )}
                        <p className="text-[10px] text-amber-800">
                          Please call the donor to confirm pickup vehicle arrival.
                        </p>
                      </div>
                    )}

                    {donation.status === 'reserved' && (
                      <div className="bg-blue-50 p-2.5 rounded-xl border border-blue-200 space-y-1.5">
                        <div className="text-[11px] font-bold text-blue-900">
                          Listing Reserved! En route to kitchen.
                        </div>
                        <p className="text-[10px] text-blue-800">
                          Listing is locked. Head to the pickup location and ask the donor to click "Order Picked Up".
                        </p>
                      </div>
                    )}

                    {donation.status === 'picked_up' && (
                      <div className="bg-purple-50 p-3 rounded-xl border border-purple-200 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-purple-900">
                            Food Received • 48-Hour Proof Countdown
                          </span>
                        </div>
                        {donation.proof_deadline && (
                          <TimerBadge targetDate={donation.proof_deadline} label="Proof Deadline" variant="compact" />
                        )}
                        
                        <button
                          onClick={() => setProofDonationToUpload(donation)}
                          className="w-full py-2 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-2xs transition-all flex items-center justify-center gap-2"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Upload Distribution Proof (Stage 5)
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 3: COMPLETED DISTRIBUTIONS */}
        {/* ======================================================== */}
        {activeTab === 'completed' && (
          <div className="space-y-3">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
              My NGO's Verified Impact Proofs
            </h3>

            {myCompletedDistributions.length === 0 ? (
              <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-8 text-center">
                <p className="text-xs text-slate-500">No verified distributions yet for your organization.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {myCompletedDistributions.map(donation => (
                  <div key={donation.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                    {donation.proof_data?.photo_url && (
                      <img
                        src={donation.proof_data.photo_url}
                        alt="Distribution Proof"
                        className="h-36 w-full object-cover"
                      />
                    )}
                    <div className="p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-teal-100 text-teal-800">
                          Verified Closed Loop
                        </span>
                        <span className="text-xs font-bold font-mono text-emerald-700">
                          +{donation.proof_data?.beneficiary_count || donation.quantity_servings} fed
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900">{donation.food_name}</h4>
                      <p className="text-[10px] text-slate-500">Donor: {donation.donor_org}</p>
                      <p className="text-[10px] text-slate-600 italic">
                        "{donation.proof_data?.distribution_notes}"
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Proof Upload Modal */}
        {proofDonationToUpload && (
          <ProofUploadModal
            donation={proofDonationToUpload}
            onClose={() => setProofDonationToUpload(null)}
          />
        )}

      </div>
    </div>
  );
}
