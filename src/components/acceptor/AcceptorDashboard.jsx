import React, { useState, useMemo } from 'react';
import { 
  HeartHandshake, MapPin, Search, ArrowUpDown, 
  Map as MapIcon, LayoutGrid, Sparkles, Clock, CheckCircle2, 
  PackageCheck, RefreshCw, Phone, Flame, Scale, AlertTriangle, ShieldCheck
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import SurplusFoodMap from './SurplusFoodMap';
import SurplusFoodCard from './SurplusFoodCard';
import DonationDetailModal from './DonationDetailModal';
import ProofUploadModal from './ProofUploadModal';
import TimerBadge from '../common/TimerBadge';
import { getHaversineDistance, calculateSmartMatchScore } from '../../lib/geo';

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
    selectedDonationId, 
    navigateTo 
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('distance'); // 'distance' | 'urgency' | 'quantity' | 'smart'
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'map' | 'cards'
  const [activeTab, setActiveTab] = useState('available'); // 'available' | 'active_pickups' | 'completed'

  const [proofDonationToUpload, setProofDonationToUpload] = useState(null);

  // STRICT DATA ISOLATION:
  // 1. Available surplus donations open to all NGOs
  const availableDonations = useMemo(() => {
    const now = Date.now() + virtualTimeOffset;
    return donations.filter(d =>
      d.status === 'available' &&
      new Date(d.pickup_window_deadline).getTime() > now
    );
  }, [donations, virtualTimeOffset]);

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
                <span>{userLocation.address || 'Phagwara, Punjab'}</span>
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
                  <select
                    value={selectedCategory}
                    onChange={e => setSelectedCategory(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-semibold"
                  >
                    <option value="All">All Categories</option>
                    <option value="Cooked Meal">Cooked Meals</option>
                    <option value="Raw Ingredients">Raw Ingredients / Veg</option>
                    <option value="Bakery">Bakery & Breads</option>
                    <option value="Packaged">Packaged Goods</option>
                  </select>
                </div>

                {/* Live GPS Status Pill */}
                <div className="md:col-span-3 flex items-center justify-end">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-[11px] font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse"></span>
                    <span>GPS Active • Phagwara</span>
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
                    <div className="bg-white p-8 rounded-2xl border border-dashed border-slate-300 text-center">
                      <p className="text-xs font-bold text-slate-600">No surplus food listings match your filters</p>
                    </div>
                  ) : (
                    processedAvailable.map(donation => (
                      <SurplusFoodCard
                        key={donation.id}
                        donation={donation}
                        onSelectDonation={(id) => navigateTo('donation-detail', id)}
                      />
                    ))
                  )}
                </div>

                {/* Right Interactive Leaflet Map (7 Cols) */}
                <div className="lg:col-span-7 h-[700px] sticky top-20">
                  <SurplusFoodMap
                    donations={processedAvailable}
                    onSelectDonation={(id) => navigateTo('donation-detail', id)}
                  />
                </div>

              </div>
            )}

            {viewMode === 'cards' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {processedAvailable.map(donation => (
                  <SurplusFoodCard
                    key={donation.id}
                    donation={donation}
                    onSelectDonation={(id) => navigateTo('donation-detail', id)}
                  />
                ))}
              </div>
            )}

            {viewMode === 'map' && (
              <div className="h-[720px]">
                <SurplusFoodMap
                  donations={processedAvailable}
                  onSelectDonation={(id) => navigateTo('donation-detail', id)}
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
