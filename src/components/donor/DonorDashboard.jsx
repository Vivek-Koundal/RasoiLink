import React, { useState } from 'react';
import { 
  PlusCircle, Utensils, Clock, CheckCircle2, PackageCheck, AlertTriangle, 
  MapPin, Flame, Users, Building2, ChevronDown, Phone
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import PostFoodForm from './PostFoodForm';
import IncomingRequestCard from './IncomingRequestCard';

export default function DonorDashboard() {
  const { authUser, donations, impactStats, isSharedDataEnabled } = useApp();
  const [showPostForm, setShowPostForm] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  const [showListings, setShowListings] = useState(true);

  // STRICT DATA ISOLATION: The Donor ONLY sees their own posted donations (donor_id === authUser.id)
  const myDonations = donations.filter(
    d => authUser && (
      d.donor_id === authUser.id ||
      d.donor_id === authUser.backend_id ||
      d.donor_email === authUser.email
    )
  );

  const pendingRequests = myDonations.filter(d => d.status === 'pending_donor_approval');
  const activeAvailable = myDonations.filter(d => d.status === 'available');
  const inTransit = myDonations.filter(d => d.status === 'reserved' || d.status === 'picked_up');
  const verifiedListings = myDonations.filter(d => d.status === 'verified');

  // Verified metrics for this specific kitchen
  const myVerifiedKg = verifiedListings.reduce((sum, d) => sum + (Number(d.quantity_kg) || 0), 0);
  const myVerifiedMeals = verifiedListings.reduce((sum, d) => sum + (d.proof_data?.beneficiary_count || d.quantity_servings || 0), 0);

  const getFilteredList = () => {
    switch (activeFilter) {
      case 'pending':
        return pendingRequests;
      case 'available':
        return activeAvailable;
      case 'transit':
        return inTransit;
      case 'verified':
        return verifiedListings;
      default:
        return myDonations;
    }
  };

  const filteredListings = getFilteredList();
  const openPostForm = () => {
    setShowPostForm(true);
    setShowListings(false);
  };
  const closePostForm = () => {
    setShowPostForm(false);
    setShowListings(true);
  };

  return (
    <div className="dashboard-page glassy-dashboard glassy-dashboard--donor min-h-screen bg-[#F8FAFC] py-5 px-4 sm:px-6 lg:px-8">
      <div className="glassy-dashboard__stage max-w-7xl mx-auto space-y-5">
        
        {/* SLEEK SINGLE-LINE KITCHEN SUB-HEADER BAR */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
              <Utensils className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold text-slate-900 leading-none">
                  {authUser?.organization_name}
                </h1>
                <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-amber-100 text-amber-900 border border-amber-300">
                  Donor Kitchen
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5 mt-0.5">
                <span>{authUser?.address || 'Phagwara, Punjab'}</span>
                <span>•</span>
                <span className="font-mono text-slate-600">{authUser?.phone}</span>
              </p>
            </div>
          </div>

          <button
            onClick={() => (showPostForm ? closePostForm() : openPostForm())}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shadow-sm shadow-amber-600/20 transition-all shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{showPostForm ? 'Close form' : 'Share surplus food'}</span>
          </button>
        </div>

        {!isSharedDataEnabled && (
          <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
            Shared listings are unavailable right now. New posts will stay on this device until Supabase is configured.
          </p>
        )}

        {/* ======================================================== */}
        {/* 4 MODERN HORIZONTAL KPI STAT CARDS (Compact Strip) */}
        {/* ======================================================== */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          
          {/* KPI 1: Pending Handshakes (Urgent Amber Glow if > 0) */}
          <div className={`p-3.5 rounded-2xl border transition-all flex items-center gap-3.5 ${
            pendingRequests.length > 0
              ? 'bg-amber-50/90 border-amber-400 ring-2 ring-amber-400/40 shadow-sm'
              : 'bg-white border-slate-200/90 shadow-2xs'
          }`}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              pendingRequests.length > 0 ? 'bg-amber-200 text-amber-950 animate-pulse' : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}>
              <Clock className="w-5 h-5" />
            </div>
            <div className="overflow-hidden">
              <div className="text-[11px] font-semibold tracking-normal text-slate-500 truncate">
                Pickup requests
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className={`text-xl sm:text-2xl font-semibold tabular-nums ${pendingRequests.length > 0 ? 'text-amber-950' : 'text-slate-900'}`}>
                  {pendingRequests.length}
                </span>
                <span className={`text-[10px] font-bold ${pendingRequests.length > 0 ? 'text-amber-800' : 'text-slate-400'}`}>
                  awaiting reply
                </span>
              </div>
            </div>
          </div>

          {/* KPI 2: Active Open Listings */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
              <Utensils className="w-5 h-5" />
            </div>
            <div className="overflow-hidden">
              <div className="text-[11px] font-semibold tracking-normal text-slate-500 truncate">
                Available listings
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl sm:text-2xl font-semibold text-slate-900 tabular-nums">
                  {activeAvailable.length}
                </span>
                <span className="text-[10px] font-bold text-emerald-700">
                  ready for pickup
                </span>
              </div>
            </div>
          </div>

          {/* KPI 3: Verified Food Rescued */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div className="overflow-hidden">
              <div className="text-[11px] font-semibold tracking-normal text-slate-500 truncate">
                Food redistributed
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-xl sm:text-2xl font-semibold text-slate-900 tabular-nums">
                  {myVerifiedKg.toFixed(1)}
                </span>
                <span className="text-xs font-bold text-slate-400">kg</span>
              </div>
            </div>
          </div>

          {/* KPI 4: Verified People Fed */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="overflow-hidden">
              <div className="text-[11px] font-semibold tracking-normal text-slate-500 truncate">
                Meals confirmed
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-xl sm:text-2xl font-semibold text-slate-900 tabular-nums">
                  {myVerifiedMeals}
                </span>
                <span className="text-xs font-bold text-slate-400">meals</span>
              </div>
            </div>
          </div>

        </div>

        {/* Post Food Form Drawer */}
        {showPostForm && (
          <div className="animate-fadeIn">
            <PostFoodForm 
              onDone={closePostForm}
              onCancel={closePostForm}
            />
          </div>
        )}

        {/* Urgent Action Banner if Incoming Requests Exist */}
        {pendingRequests.length > 0 && (
          <div className="bg-amber-700 text-white rounded-2xl p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white text-amber-700 flex items-center justify-center font-bold shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-extrabold text-white">
                  {pendingRequests.length} pickup request{pendingRequests.length === 1 ? '' : 's'} needs your review
                </h4>
                <p className="text-[11px] text-amber-100">
                  Please review the request before its response window closes.
                </p>
              </div>
            </div>
            <button
              onClick={() => setActiveFilter('pending')}
              className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-amber-50 text-amber-900 text-xs font-extrabold shrink-0 shadow-2xs transition-colors"
            >
              Review Now
            </button>
          </div>
        )}

        {/* Listings Section & Segmented Filter Bar */}
        <div className="space-y-3">
          <div className="glassy-dashboard__section-head flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-200/90 pb-2.5">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                Your food listings
              </h2>
              <p className="text-[12px] text-slate-500">Follow each listing from pickup request to delivery confirmation.</p>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <button
                onClick={() => setActiveFilter('all')}
                className={`px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeFilter === 'all'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                All ({myDonations.length})
              </button>

              <button
                onClick={() => setActiveFilter('pending')}
                className={`px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all ${
                  activeFilter === 'pending'
                    ? 'bg-amber-600 text-white shadow-2xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                Needs reply ({pendingRequests.length})
                {pendingRequests.length > 0 && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                )}
              </button>

              <button
                onClick={() => setActiveFilter('available')}
                className={`px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeFilter === 'available'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                Available ({activeAvailable.length})
              </button>

              <button
                onClick={() => setActiveFilter('transit')}
                className={`px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeFilter === 'transit'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                In progress ({inTransit.length})
              </button>

              <button
                onClick={() => setActiveFilter('verified')}
                className={`px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeFilter === 'verified'
                    ? 'bg-teal-600 text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                Completed ({verifiedListings.length})
              </button>

              <button
                type="button"
                aria-label={showListings ? 'Hide listings' : 'Show listings'}
                title={showListings ? 'Hide listings' : 'Show listings'}
                aria-expanded={showListings}
                onClick={() => setShowListings(visible => !visible)}
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100"
              >
                <ChevronDown className={`size-4 transition-transform duration-200 ${showListings ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>

          {/* Dense Cards Grid */}
          <AnimatePresence initial={false}>
            {showListings && !showPostForm && (
              <motion.div
                key="donor-listings"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                {filteredListings.length === 0 ? (
                  <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-8 text-center space-y-2">
                    <div className="w-10 h-10 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                      <Utensils className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-700">No listings here yet</h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      Share available food and nearby community partners can request a pickup.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {filteredListings.map(donation => (
                      <IncomingRequestCard key={donation.id} donation={donation} />
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

        </div>

      </div>
    </div>
  );
}
